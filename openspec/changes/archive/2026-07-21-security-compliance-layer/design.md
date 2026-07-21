## Context

The agent marketplace has a working version lifecycle: `uploaded → scanning → approved/rejected → published`. Manifest schema validation exists via AJV. The `scanning` state is defined but no code performs actual analysis. Packages are stored as ZIPs on disk with SHA-256 hashes. The system uses Next.js App Router, SQLite via Drizzle ORM, and TypeScript throughout.

This change adds the security scanning layer that gives the `scanning` state real meaning.

## Goals / Non-Goals

**Goals:**
- Pluggable pipeline architecture that composes multiple scanners
- Phased execution: fast checks (Phase 1) gate expensive checks (Phase 2)
- One real LLM-based scanner using Vercel AI SDK with OpenAI/Ollama switching
- Three shell scanners (manifest compliance, static patterns, dependency audit) as extension points
- Structured scan reports stored in the database
- Automatic scan trigger on upload and re-upload
- API endpoint to retrieve scan reports

**Non-Goals:**
- Implementing the shell scanners (they remain stubs)
- Real malware detection (ClamAV, YARA)
- Sandbox/dynamic analysis execution
- UI for displaying scan reports (follow-up)
- Authentication or authorization (out of scope for this change)

## Decisions

### 1. Phased pipeline over flat execution

**Choice:** Two-phase pipeline where Phase 1 scanners (fast, deterministic) must all pass before Phase 2 scanners (slow, LLM-based) run.

**Alternatives considered:**
- Flat parallel execution of all scanners — rejected because LLM calls are expensive and slow; no point running them on packages that fail basic compliance
- Sequential execution — rejected because Phase 1 scanners are independent and benefit from parallelism

**Rationale:** Fails fast on obviously bad packages, saves LLM API costs, and matches the natural priority order (syntactic checks before semantic analysis).

### 2. Vercel AI SDK with provider factory

**Choice:** Use `ai` + `@ai-sdk/openai` with a provider factory that returns OpenAI in production and Ollama locally.

**Alternatives considered:**
- Direct OpenAI SDK — rejected because AI SDK provides `generateObject` with Zod schema validation, which gives us typed responses without manual JSON parsing
- LangChain — rejected as heavyweight for a single LLM call
- Raw HTTP to Ollama — rejected because it fragments the codepath between providers

**Rationale:** AI SDK's `generateObject` produces typed output matching our `ScanResult` schema. The OpenAI-compatible interface works with both OpenAI and Ollama. Single codepath, typed results.

### 3. Scan reports as a separate table

**Choice:** New `scan_reports` table linked to `agent_versions` by `versionId`.

**Alternatives considered:**
- Adding a `scanReportJson` column to `agent_versions` — rejected because it denormalizes and makes querying/reporting harder
- Storing reports as files on disk — rejected because it fragments persistence and makes API retrieval awkward

**Rationale:** Clean relational model, easy to query for dashboards, independent lifecycle (reports can be updated without touching version records).

### 4. Fire-and-forget scan trigger

**Choice:** Scan runs asynchronously after the upload API returns the version record. The version starts in `uploaded` status, transitions to `scanning` when the scan job starts, then to `approved`/`rejected` when complete.

**Alternatives considered:**
- Synchronous scanning within the upload request — rejected because LLM calls can take 10-30s, and HTTP requests shouldn't block that long
- External job queue (BullMQ, etc.) — rejected as overkill for a prototype; a simple async function suffices

**Rationale:** Keeps upload response fast. The status machine already supports the transition. For a single-server prototype, top-level async execution is sufficient.

### 5. File selection strategy for LLM scanner

**Choice:** `selectRelevantFiles` picks the entry point, files with dangerous patterns (eval, exec, subprocess, network calls), and dependency manifests. Not the entire ZIP.

**Alternatives considered:**
- Sending all files — rejected because large packages hit LLM context limits and waste tokens on boilerplate
- Sending only the entry point — rejected because malicious code often lives in helper modules

**Rationale:** Targets the security-relevant subset of code. Stays within token limits. Produces focused, actionable LLM analysis.

## Risks / Trade-offs

- **[LLM hallucination]** → The LLM scanner may produce false positives/negatives. Mitigation: structured output schema forces specific findings with severity levels; shell scanners provide deterministic baseline checks.
- **[Ollama model quality]** → Local Ollama models may be less capable than GPT-4o-mini for code analysis. Mitigation: the provider factory makes it trivial to switch; document that production should use OpenAI.
- **[Fire-and-forget reliability]** → If the server crashes mid-scan, the version stays in `scanning` status forever. Mitigation: acceptable for prototype; a production system would need a recovery mechanism (e.g., re-scan stuck versions).
- **[Token costs]** → Each LLM scan costs money on OpenAI. Mitigation: Phase 1 filtering reduces the number of LLM calls; the scanner only sends relevant files, not the full ZIP.
- **[No auth on scan trigger]** → The scan trigger endpoint is currently unprotected. Mitigation: consistent with the rest of the API (no auth system exists yet).
