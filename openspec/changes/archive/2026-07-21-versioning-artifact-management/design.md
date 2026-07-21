## Context

Module A (Agent Manifest & Packaging) is complete: agent metadata CRUD, manifest JSON Schema v1, dashboard forms, and SQLite database with a skeletal `agent_versions` table. Module B builds the distribution layer on top — the system that turns metadata entries into actual distributable agents.

The `agent_versions` table currently has: `id, agent_id, version, changelog, manifest_json, created_at`. It needs 7 additional columns. Repository and service functions exist (`createAgentVersion`, `listAgentVersions`, `listVersions`) but have no API routes and are never called.

Two distribution paths exist in the manifest schema: `package` (ZIP upload) and `api` (endpoint registration). These are fundamentally different workflows sharing a versioning concept.

## Goals / Non-Goals

**Goals:**
- Storage adapter interface with local filesystem backend (S3-swappable)
- ZIP upload with automatic manifest extraction and JSON Schema validation
- Semantic versioning with semver validation and sort-on-read ordering
- Version lifecycle: uploaded → scanning → approved/rejected → published
- API endpoint registration for self-hosted agents
- Marketplace proxy for all API-type agent calls
- Changelog management in markdown format
- Single-action version creation (upload/register creates version atomically)
- Re-upload allowed before approval, version mismatch rejection

**Non-Goals:**
- Actual S3 integration (interface only, local backend for v1)
- Security scanning implementation (Module C consumes `scanning` status)
- API key management and rate limiting (Module E)
- Billing and usage tracking (Module D)
- Health checking developer endpoints (Module E)
- Streaming proxy responses (buffer all responses in v1)
- Authentication/authorization on API routes

## Decisions

### 1. Storage Adapter Pattern

**Choice:** Define a `StorageAdapter` interface with `put(key, data)`, `get(key)`, `delete(key)`, `getSignedUrl(key)`. Implement `LocalStorageAdapter` using `node:fs` writing to `public/uploads/artifacts/`.

**Rationale:** The interface is the valuable part — it defines the seam where S3 drops in later. No external library needed for v1. The local implementation is ~30 lines wrapping `node:fs`. Swapping to S3 means adding `@aws-sdk/client-s3` and implementing one class.

**Alternatives considered:**
- `@aws-sdk/client-s3` with local MinIO: Adds dependency and complexity for no v1 benefit
- `uploadthing` / `@vercel/blob`: Vendor lock-in, unnecessary for local-first prototype
- Raw `node:fs` without interface: No swap path to S3 later

### 2. Single-Action Version Creation

**Choice:** POST to `/api/agents/:id/versions` accepts either a ZIP file upload (multipart) or a base_url (JSON body) and creates the version atomically. The version number comes from the extracted manifest (package) or request body (API).

**Rationale:** Two-step flows (create empty version → upload later) add friction and create orphaned records. Single action means the version either exists with an artifact or doesn't exist at all.

**Alternatives considered:**
- Two-step (create then upload): Simpler API, but creates incomplete records and requires status tracking for "version exists but has no artifact"
- Separate endpoints for package vs API: Cleaner separation, but duplicates version creation logic

### 3. Manifest as Source of Truth for Version Number

**Choice:** The `agent.version` field inside the extracted manifest is the authoritative version number. If it doesn't match the requested version, reject with a clear error.

**Rationale:** Prevents accidental mismatches. The manifest is what buyers see and what the scanner validates. If the developer says "this is v1.2.0" in the manifest, the system must not store it as v1.0.0.

**Alternatives considered:**
- Override manifest version with request body: Faster for developers, but creates dangerous inconsistencies
- Accept both, prefer manifest: Ambiguous, leads to confusion

### 4. Re-upload Before Approval

**Choice:** Versions with status `uploaded` or `rejected` can be re-uploaded. The old artifact is replaced, manifest re-validated, and status resets to `uploaded`. Versions with status `approved` or `published` cannot be re-uploaded — the developer must create a new version with a higher number.

**Rationale:** Developers need to fix issues found during scanning or correct upload mistakes. Once approved or published, the artifact is immutable to maintain integrity for buyers.

### 5. Semver Sort on Read

**Choice:** Parse version strings to `[major, minor, patch]` integers and sort numerically. No library needed. Applied when listing versions or resolving "latest stable."

**Rationale:** The manifest schema already enforces strict `X.Y.Z` format via regex. Sorting is O(n log n) with a trivial comparator. Pre-computed sort keys add complexity without benefit at this scale.

### 6. Free-Form Markdown Changelog

**Choice:** Changelog is a free-form markdown text field. The UI provides a template/suggestion but doesn't enforce structure.

**Rationale:** Most open-source projects use markdown changelogs (Keep a Changelog, GitHub Releases). Structured formats (JSON with added/changed/fixed arrays) add friction for v1. The marketplace can render markdown directly.

### 7. API Proxy Architecture

**Choice:** The marketplace proxies all calls to API-type agents. The buyer sends a request to `/api/proxy/:agentId` with path, method, headers, and body. The marketplace prepends the developer's `base_url` and forwards.

```
Buyer → POST /api/proxy/:agentId
        Body: { "path": "/predict", "method": "POST", "body": {...} }
        → Marketplace validates API key (Module E)
        → Marketplace forwards: POST {base_url}/predict
        → Marketplace returns response to buyer
```

**Rationale:** Proxy gives the marketplace full control over authentication, rate limiting, logging, and billing. Without proxy, the marketplace can't enforce policies or track usage.

**Alternatives considered:**
- Direct connection (marketplace shares developer URL): No control over auth, rate limiting, or usage tracking
- WebSocket proxy: Overkill for v1, adds complexity

### 8. SSRF Protection for API Endpoints

**Choice:** Validate `base_url` against a blocklist of internal/private IP ranges: `localhost`, `127.0.0.1`, `10.*`, `172.16-31.*`, `192.168.*`, `::1`, `0.0.0.0`. Reject URLs matching these patterns.

**Rationale:** Prevents developers from registering internal network addresses as API endpoints, which could be used to scan or attack internal services through the proxy.

### 9. ZIP Extraction with @zip.js/zip.js

**Choice:** Use `@zip.js/zip.js` for extracting manifest files from uploaded ZIPs. Uses `ZipReader` with `Uint8ArrayReader` for in-memory extraction and `TextWriter` for manifest content.

**Rationale:** Modern async/await API, memory-efficient generator support for large archives, Zip64 support for files >4GB, active maintenance, high benchmark score (78.91), and 300 code snippets. The generator API (`getEntriesGenerator()`) avoids loading all entry metadata into memory — relevant given the 100MB limit.

**Alternatives considered:**
- `adm-zip`: Older, callback-based patterns, no streaming, lower benchmark score (74.78)
- `unzipper`: Streaming-focused but less ergonomic API, fewer features
- `yauzl`: Lower-level, requires more boilerplate
- Built-in `node:zlib`: Only handles gzip, not ZIP format

### 10. Version Status on agent_versions Table

**Choice:** Add `status` column to `agent_versions` rather than a separate table. Status values: `uploaded`, `scanning`, `approved`, `rejected`, `published`.

**Rationale:** Version status is intrinsically tied to the version record. A separate table adds a join for every query. The status lifecycle is simple (linear with one branch) and doesn't need its own audit trail.

## Risks / Trade-offs

- **100MB ZIP in memory** → `@zip.js/zip.js` supports streaming via `getEntriesGenerator()` for memory efficiency. At 100MB with generator-based extraction, memory usage is acceptable. Mitigation: Use generator API for large files instead of loading all entries at once.
- **Local filesystem doesn't scale** → No CDN, no replication, no cleanup on delete. Mitigation: Acceptable for v1. StorageAdapter interface makes S3 swap straightforward.
- **Proxy buffers all responses** → Large responses consume server memory. Mitigation: Add response size limit (e.g., 10MB) in proxy route.
- **No auth on API routes** → All version management endpoints are unprotected. Mitigation: Explicitly out of scope for v1. Auth layer adds before production.
- **SQLite write contention** → Multiple concurrent uploads could conflict. Mitigation: WAL mode already enabled. SQLite handles thousands of concurrent reads and moderate writes fine.
- **SSRF blocklist incomplete** → New private IP ranges or IPv6 could bypass. Mitigation: Use a well-maintained SSRF blocklist library when moving to production.
