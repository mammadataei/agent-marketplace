# Agent Marketplace

A decentralized AI Agent Marketplace built with Next.js 16. Developers register agent metadata, upload agent packages (ZIP files) or register API endpoints, and distribute agents through a marketplace with automated security scanning.

The marketplace acts as an intermediary — it does not host agent code centrally but rather standardizes, validates, secures, and brokers access.

## Features

### Module A — Agent Manifest & Packaging

- **Agent Manifest Schema** (`public/schemas/agent-manifest/v1.json`) defining inputs/outputs, runtime requirements, permissions, and platform compatibility
- **YAML/JSON manifest support** with automatic conversion via `js-yaml`
- **Metadata registration** — name, icon, description, tags, author, license, pricing model
- **Dashboard forms** built with TanStack Form + Zod validation

### Module B — Versioning & Artifact Management

- **Semantic versioning** with semver parsing, sorting, and validation
- **ZIP package upload** with manifest extraction (`@zip.js/zip.js`)
- **API endpoint registration** for self-hosted agents with SSRF protection
- **API proxy** — routes buyer requests to the developer's hosted endpoint
- **Download/re-upload** artifacts with SHA-256 integrity verification
- **Version status lifecycle** — `uploaded → scanning → approved/rejected → published`

### Module C — Security & Compliance Layer

- **Two-phase scan pipeline** — fast deterministic scanners (Phase 1) before expensive LLM analysis (Phase 2)
- **LLM-based security scanning** using Vercel AI SDK (Ollama in dev, OpenAI in production)
- **Manifest compliance** — verifies code matches manifest claims
- **Fire-and-forget scanning** — version transitions to `scanning` status, scan runs asynchronously
- **Scan reports** stored per version with findings, summary, and duration

### Planned

- **Module D** — License management, monetization, Stripe/PayPal payouts
- **Module E** — Auth, API keys, rate limiting, OAuth

## Architecture & Design Decisions

### Decoupled Server Layer

All business logic lives in `server/` — independent of Next.js. The API route handlers in `app/api/` are thin HTTP adapters that delegate to `server/services/agents.ts`.

```
app/api/*          →  HTTP adapters (thin wrappers)
server/services/*  →  Business logic + validation
server/repositories/*  →  Data access layer
server/db/*        →  Drizzle ORM schema + migrations
server/lib/*       →  Shared utilities (storage, scanning, validation)
```

**This means the server layer can be extracted and replaced with NestJS, FastAPI, or any other framework** by only rewriting the route handlers. The `server/` directory has zero Next.js imports.

### StorageAdapter Interface

The `StorageAdapter` interface (`server/lib/storage.ts`) abstracts file storage behind four methods:

```typescript
interface StorageAdapter {
  put(key: string, data: Buffer): Promise<{ url: string }>;
  get(key: string): Promise<Buffer | null>;
  delete(key: string): Promise<void>;
  getSignedUrl(key: string): Promise<string>;
}
```

The current implementation (`LocalStorageAdapter`) stores artifacts on the local filesystem under `public/uploads/artifacts/`. Swapping to S3, GCS, or Azure Blob requires implementing this interface — no business logic changes needed.

### Two-Phase Scan Pipeline

Security scanning uses a pipeline pattern with fail-fast semantics:

- **Phase 1** (fast, deterministic) — manifest compliance, static pattern analysis, dependency audit. These run in parallel and are expected to complete in milliseconds.
- **Phase 2** (slow, LLM-based) — sends code to an LLM for deep analysis of manifest compliance, dangerous patterns, and undeclared behaviors. Only runs if Phase 1 passes.

Each scanner implements the `SecurityScanner` interface and reports findings with severity levels (`info | low | medium | high | critical`). Results are merged into a `MergedScanReport` with pass/warn/fail status.

### Fire-and-Forget Scanning

When a developer uploads a ZIP package or re-uploads a new artifact, the scan runs asynchronously:

1. Upload API returns immediately with `status: "uploaded"`
2. Version status transitions to `scanning`
3. Pipeline extracts files from ZIP, runs Phase 1 → Phase 2
4. On completion: status becomes `approved` (pass) or `rejected` (fail)
5. Scan report is stored in the `scan_reports` table

### Manifest as Source of Truth

The `agent.version` field inside the uploaded manifest is the authoritative version number. This prevents mismatches between what the developer uploads and what the system stores. The marketplace does not assign versions — the manifest defines them.

### OpenSpec-Driven Development

The project uses a custom OpenSpec system (`openspec/`) for specification-driven development:

- **Living specifications** (`openspec/specs/`) — 8 specs with `ADDED Requirements`, `Requirement:`, and `Scenario:` blocks using WHEN/THEN semantics
- **Change proposals** (`openspec/changes/archive/`) — proposal → design → tasks → specs workflow
- Each change has a `.openspec.yaml` metadata file tracking its lifecycle

## Prerequisites

- [Bun](https://bun.sh/) (v1.0+)
- [Ollama](https://ollama.com/) (optional, for local LLM scanning in development)

## Setup & Installation

### 1. Clone the repository

```bash
git clone <repository-url>
cd agent-marketplace
```

### 2. Install dependencies

```bash
bun install
```

### 3. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env` with your configuration:

```env
# OpenAI API key (required for production LLM scanning)
OPENAI_API_KEY=

# Ollama base URL (used in development for local LLM scanning)
OLLAMA_BASE_URL=http://localhost:11434/v1
```

- **Development**: Use Ollama (no API key needed). Install Ollama, pull a model: `ollama pull llama3.2`
- **Production**: Set `OPENAI_API_KEY` to use OpenAI's `gpt-4o-mini`

### 4. Initialize the database

```bash
bun run db:push
```

This creates the SQLite database at `data/marketplace.db` and pushes the schema.

### 5. Start the development server

```bash
bun run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Running the Project

| Command          | Description                              |
| ---------------- | ---------------------------------------- |
| `bun run dev`    | Start development server with hot reload |
| `bun run build`  | Build for production                     |
| `bun run start`  | Start production server                  |
| `bun run lint`   | Run Biome linter                         |
| `bun run format` | Format code with Biome                   |

### Database Commands

| Command               | Description                        |
| --------------------- | ---------------------------------- |
| `bun run db:push`     | Push schema changes to database    |
| `bun run db:generate` | Generate migration files           |
| `bun run db:migrate`  | Run pending migrations             |
| `bun run db:studio`   | Open Drizzle Studio (database GUI) |
| `bun run db:drop`     | Drop database                      |

## Project Structure

```
agent-marketplace/
├── app/                          # Next.js App Router
│   ├── api/                      # API route handlers (thin HTTP adapters)
│   │   ├── agents/               # Agent CRUD endpoints
│   │   ├── proxy/                # API proxy for self-hosted agents
│   │   └── upload/               # Icon file upload
│   ├── components/               # Shared React components
│   ├── dashboard/                # Dashboard pages (UI)
│   └── globals.css               # Tailwind v4 + shadcn theme
├── components/ui/                # shadcn/ui components
├── data/                         # SQLite database
├── docs/                         # Project documentation
├── lib/                          # Frontend utilities (cn())
├── openspec/                     # OpenSpec specification system
│   ├── config.yaml               # Spec-driven schema config
│   ├── specs/                    # 8 living specifications
│   └── changes/archive/          # Completed change proposals
├── public/
│   └── schemas/agent-manifest/   # JSON Schema for agent manifests
├── server/                       # Decoupled backend logic
│   ├── db/                       # Drizzle ORM schema + migrations
│   ├── repositories/             # Data access layer
│   ├── services/                 # Business logic + validation
│   └── lib/                      # Shared utilities
│       ├── validation.ts         # Zod schemas (shared API + forms)
│       ├── storage.ts            # StorageAdapter interface
│       ├── semver.ts             # Semantic versioning
│       ├── url-validator.ts      # SSRF protection
│       ├── manifest-extractor.ts # ZIP manifest extraction
│       ├── manifest-validator.ts # JSON Schema validation
│       ├── yaml-converter.ts     # YAML ↔ JSON
│       └── security/             # Security scanning pipeline
│           ├── pipeline.ts       # ScanPipeline (phased execution)
│           ├── types.ts          # Finding, ScanResult, ScanContext
│           ├── index.ts          # runSecurityScan orchestrator
│           └── scanners/         # Individual scanners
├── .env.example                  # Environment variables template
├── biome.json                    # Biome linter/formatter config
├── components.json               # shadcn/ui config
├── drizzle.config.ts             # Drizzle Kit config (SQLite)
├── next.config.ts                # Next.js config
└── package.json                  # Dependencies + scripts
```

## API Reference

### Agents

| Method   | Endpoint           | Description        |
| -------- | ------------------ | ------------------ |
| `GET`    | `/api/agents`      | List all agents    |
| `POST`   | `/api/agents`      | Create a new agent |
| `GET`    | `/api/agents/[id]` | Get agent by ID    |
| `PUT`    | `/api/agents/[id]` | Update agent       |
| `DELETE` | `/api/agents/[id]` | Archive agent      |

### Versions

| Method   | Endpoint                              | Description                                 |
| -------- | ------------------------------------- | ------------------------------------------- |
| `GET`    | `/api/agents/[id]/versions`           | List versions for an agent                  |
| `POST`   | `/api/agents/[id]/versions`           | Create version (upload ZIP or register API) |
| `GET`    | `/api/agents/[id]/versions/[version]` | Get version details                         |
| `PUT`    | `/api/agents/[id]/versions/[version]` | Update changelog                            |
| `DELETE` | `/api/agents/[id]/versions/[version]` | Archive version                             |

### Version Actions

| Method | Endpoint                                       | Description                          |
| ------ | ---------------------------------------------- | ------------------------------------ |
| `GET`  | `/api/agents/[id]/versions/[version]/endpoint` | Get API endpoint URL                 |
| `PUT`  | `/api/agents/[id]/versions/[version]/endpoint` | Register/update API endpoint         |
| `GET`  | `/api/agents/[id]/versions/[version]/download` | Download ZIP artifact                |
| `POST` | `/api/agents/[id]/versions/[version]/reupload` | Re-upload artifact (triggers rescan) |
| `GET`  | `/api/agents/[id]/versions/[version]/scan`     | Get scan report                      |

### Proxy

| Method | Endpoint                         | Description                       |
| ------ | -------------------------------- | --------------------------------- |
| `POST` | `/api/proxy/[agentId]`           | Proxy request to latest version   |
| `GET`  | `/api/proxy/[agentId]`           | Get API schema for latest version |
| `POST` | `/api/proxy/[agentId]/[version]` | Proxy request to specific version |

### Upload

| Method | Endpoint      | Description      |
| ------ | ------------- | ---------------- |
| `POST` | `/api/upload` | Upload icon file |

## Agent Manifest Schema

Agents must include a `manifest.json` or `agent.yaml` in their ZIP package conforming to the [Agent Manifest v1 Schema](public/schemas/agent-manifest/v1.json):

```json
{
  "manifest_version": "1.0",
  "agent": {
    "name": "my-agent",
    "version": "1.0.0",
    "description": "An AI agent that does things",
    "author": "developer-name"
  },
  "runtime": {
    "type": "python",
    "entrypoint": "main.py",
    "dependencies_file": "requirements.txt"
  },
  "distribution": {
    "type": "package"
  },
  "capabilities": {
    "inputs": [{ "name": "query", "type": "string", "required": true }],
    "outputs": [{ "name": "result", "type": "string" }]
  },
  "permissions": ["network:outbound"],
  "platforms": ["linux", "macos", "windows"]
}
```

## Security Scanning Pipeline

### Architecture

```
ZIP Upload
    │
    ▼
runSecurityScan()
    │
    ├─── Phase 1 (fast, parallel) ──── manifest-compliance
    │                                  static-patterns
    │                                  dependency-audit
    │
    ├─── Phase 1 passed? ──no──→ rejected
    │
    └─── Phase 2 (LLM-based) ──── llm-scanner (Ollama/OpenAI)
                                    │
                                    ├── pass → approved
                                    └── fail → rejected
```

### Scanner Interface

```typescript
interface SecurityScanner {
  id: string;
  name: string;
  phase: 1 | 2;
  scan(ctx: ScanContext): Promise<ScanResult>;
}
```

### Phase 1 Scanners (Deterministic)

- **Manifest Compliance** — Verifies uploaded code matches manifest claims (stub, Phase 1)
- **Static Patterns** — Detects dangerous code patterns (stub, Phase 1)
- **Dependency Audit** — Cross-references CVEs via OSV.dev (stub, Phase 1)

### Phase 2 Scanner (LLM-Based)

- **LLM Scanner** — Full implementation using Vercel AI SDK:
  - Selects relevant files (entry point, dependencies, files with dangerous patterns)
  - Sends structured prompt to LLM for analysis
  - Returns typed `ScanResult` via Zod schema validation
  - Provider factory: Ollama (llama3.2) in dev, OpenAI (gpt-4o-mini) in production

### Version Status Lifecycle

```
uploaded ──→ scanning ──→ approved ──→ published
                    └──→ rejected ──→ (re-upload resets to uploaded)
```

## Database Schema

Three tables using Drizzle ORM with SQLite (WAL mode):

**`agents`** — Agent metadata

- `id` (TEXT PK), `name` (UNIQUE slug), `display_name`, `description`, `icon_url`, `tags` (JSON array), `author`, `license`, `homepage`, `pricing_model`, `price`, `guide_md`, `manifest_json`, `status`

**`agent_versions`** — Version management

- `id` (TEXT PK), `agent_id` (FK), `version`, `status`, `changelog`, `manifest_json`, `artifact_url`, `artifact_size`, `artifact_hash`, `distribution_type`, `base_url`, `published_at`
- Unique constraint on `(agent_id, version)`

**`scan_reports`** — Security scan results

- `id` (TEXT PK), `version_id` (FK), `status`, `phase1_status`, `phase2_status`, `findings_json`, `summary`, `duration`

## Tech Stack

| Layer              | Technology                               |
| ------------------ | ---------------------------------------- |
| **Framework**      | Next.js 16, React 19                     |
| **Language**       | TypeScript                               |
| **Database**       | SQLite (better-sqlite3)                  |
| **ORM**            | Drizzle ORM                              |
| **Forms**          | TanStack Form + Zod                      |
| **UI**             | shadcn/ui, Tailwind CSS v4, Lucide icons |
| **Linting**        | Biome 2.2                                |
| **Validation**     | Zod, Ajv (JSON Schema)                   |
| **ZIP Processing** | @zip.js/zip.js                           |
| **AI/LLM**         | Vercel AI SDK + OpenAI                   |
| **YAML**           | js-yaml                                  |
| **Fonts**          | Geist                                    |

## Module Status

| Module                        | Status                               |
| ----------------------------- | ------------------------------------ |
| **A: Manifest & Packaging**   | Complete                             |
| **B: Versioning & Artifacts** | Complete                             |
| **C: Security & Compliance**  | Complete (3 of 4 scanners are stubs) |
| **D: License & Monetization** | Not started                          |
| **E: Auth & API Monitoring**  | Not started                          |

## Development

### Linting & Formatting

```bash
bun run lint       # Check for lint errors
bun run format     # Auto-format code
```

This project uses [Biome](https://biomejs.dev/) for linting and formatting (not ESLint).

### Adding shadcn Components

```bash
bunx shadcn add <component-name>
```

### Database Studio

```bash
bun run db:studio
```

Opens the Drizzle Studio GUI to browse and edit database records.
