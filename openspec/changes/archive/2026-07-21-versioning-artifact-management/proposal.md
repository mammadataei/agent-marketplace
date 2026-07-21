## Why

Module A established agent metadata registration and the manifest schema. However, developers cannot yet upload actual agent packages (ZIP files) or register API endpoints. There is no version management — the `agent_versions` table exists but has no API routes, no UI, and no artifact storage. Without this module, agents are metadata-only entries with no distributable code or connectable services.

## What Changes

- Add artifact storage layer with S3-compatible interface (local filesystem backend)
- Add ZIP upload endpoint with manifest extraction and JSON Schema validation
- Add semantic versioning management with semver validation and sort-on-read ordering
- Add version lifecycle: `uploaded → scanning → approved/rejected → published`
- Add API endpoint registration for self-hosted agents (base_url storage)
- Add API proxy route for marketplace-mediated calls to developer-hosted agents
- Add version management UI: list, create (single-action), detail pages
- Add changelog management (markdown format)
- Extend `agent_versions` table with status, artifact, and distribution columns

## Capabilities

### New Capabilities

- `artifact-storage`: Storage adapter interface with local filesystem implementation, artifact upload/download/delete, SHA-256 integrity hashing
- `version-management`: Version CRUD, semver validation, version lifecycle status machine, changelog storage, re-upload before approval
- `package-upload`: ZIP file upload, manifest extraction from ZIP, YAML/JSON parsing, JSON Schema validation, manifest version mismatch rejection
- `api-endpoint-registration`: Base URL registration for API-type agents, URL validation, endpoint metadata storage
- `api-proxy`: Marketplace proxy for API-type agent calls, request forwarding, response buffering, SSRF protection

### Modified Capabilities

- `agent-metadata-registration`: Add `latest_version` resolution for published agents (proxy and buyer-facing)

## Impact

- **Database**: `agent_versions` table schema changes (7 new columns), new migration required
- **API routes**: 9 new endpoints under `/api/agents/:id/versions/` and `/api/proxy/`
- **Storage**: New `public/uploads/artifacts/` directory tree
- **Dependencies**: Add `@zip.js/zip.js` for ZIP extraction
- **Dashboard**: 3 new pages under `/dashboard/agents/:id/versions/`
- **Existing code**: `server/repositories/agents.ts` and `server/services/agents.ts` need version CRUD expansion
