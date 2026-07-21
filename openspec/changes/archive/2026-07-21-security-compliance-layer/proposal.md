## Why

The marketplace currently accepts uploaded agent packages and stores them, but performs no automated security review. The `scanning` status exists in the version lifecycle state machine but no code triggers or executes any analysis. This means malicious, obfuscated, or non-compliant packages can reach `published` status with only schema-level manifest validation as a gate. For a decentralized marketplace where untrusted code runs on buyers' systems, this is a critical gap.

## What Changes

- Introduce a pluggable **scan pipeline** that runs automatically on package upload and re-upload
- Implement a **phased architecture**: fast checks (Phase 1) must pass before expensive checks (Phase 2) run
- Add three **shell scanners** (manifest compliance, static patterns, dependency audit) as stubs with the correct interface, ready for future implementation
- Add one **real scanner**: an LLM-based security analyzer using Vercel AI SDK with OpenAI (production) and Ollama (local dev) provider switching
- Store structured **scan reports** in a new database table
- Wire scanning into the upload and re-upload API routes, transitioning versions through `uploaded → scanning → approved/rejected`
- Add an API endpoint to retrieve scan reports for display in the version detail page

## Capabilities

### New Capabilities

- `scan-pipeline`: Pipeline orchestrator that composes multiple security scanners, runs them in phases (fail-fast), and merges results into a unified report
- `llm-security-scanner`: LLM-based code analysis that evaluates manifest compliance, dangerous patterns, and undeclared behaviors using a structured prompt and typed response schema
- `scan-report-storage`: Database persistence for scan reports with findings, status, and timing metadata; API endpoint for retrieval

### Modified Capabilities

- `package-upload`: Trigger automatic security scan after version creation on both upload and re-upload routes
- `version-management`: Scan report data surfaces in version detail responses

## Impact

- **New files**: `server/lib/security/` directory with types, pipeline, scanners, and index; new migration for `scan_reports` table
- **Modified files**: `server/db/schema.ts` (new table), `app/api/agents/[id]/versions/route.ts` (trigger scan), `app/api/agents/[id]/versions/[version]/reupload/route.ts` (trigger scan), `server/repositories/agents.ts` (scan report CRUD)
- **New dependencies**: `ai`, `@ai-sdk/openai` (Vercel AI SDK)
- **Environment variables**: `OPENAI_API_KEY` for production; Ollama at `localhost:11434` for local dev
- **Database**: New `scan_reports` table; requires migration
