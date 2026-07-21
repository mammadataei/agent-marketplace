## 1. Dependencies & Setup

- [x] 1.1 Install `@zip.js/zip.js` package for ZIP extraction
- [x] 1.2 Generate database migration for `agent_versions` schema changes (7 new columns)

## 2. Database Schema

- [x] 2.1 Add `status` column (TEXT NOT NULL DEFAULT 'uploaded') to `agent_versions` table
- [x] 2.2 Add `artifact_url`, `artifact_size`, `artifact_hash` columns to `agent_versions` table
- [x] 2.3 Add `distribution_type` column (TEXT NOT NULL DEFAULT 'package') to `agent_versions` table
- [x] 2.4 Add `base_url` column to `agent_versions` table
- [x] 2.5 Add `published_at` column to `agent_versions` table

## 3. Storage Layer

- [x] 3.1 Create `StorageAdapter` interface in `server/lib/storage.ts` with `put`, `get`, `delete`, `getSignedUrl` methods
- [x] 3.2 Implement `LocalStorageAdapter` class using `node:fs` under `public/uploads/artifacts/`
- [x] 3.3 Export singleton `artifactStorage` instance configured with local filesystem backend
- [x] 3.4 Add SHA-256 hash computation utility function

## 4. Version Repository & Service

- [x] 4.1 Update `server/repositories/agents.ts`: add `getAgentVersion`, `updateAgentVersion`, `updateVersionStatus`, `getLatestPublishedVersion` functions
- [x] 4.2 Update `server/services/agents.ts`: add `createVersion`, `getVersion`, `listVersions`, `reuploadVersion`, `archiveVersion`, `updateChangelog` functions with validation
- [x] 4.3 Implement semver comparison utility in `server/lib/semver.ts` (parse, compare, sort)
- [x] 4.4 Add version status validation logic (only valid transitions allowed)

## 5. Package Upload & Manifest Extraction

- [x] 5.1 Create `server/lib/manifest-extractor.ts`: extract `manifest.json` or `agent.yaml` from ZIP buffer using `@zip.js/zip.js` (`ZipReader`, `Uint8ArrayReader`, `TextWriter`)
- [x] 5.2 Integrate YAML-to-JSON conversion (existing `yaml-converter.ts`) for YAML manifests
- [x] 5.3 Add JSON Schema validation against manifest schema using `ajv` (already in package.json)
- [x] 5.4 Add manifest version mismatch detection (compare manifest `agent.version` vs requested version)
- [x] 5.5 Add ZIP file size validation (100MB limit)

## 6. API Endpoint Registration

- [x] 6.1 Create `server/lib/url-validator.ts`: validate URL format and block private/localhost IPs (SSRF protection)
- [x] 6.2 Integrate URL validation into API endpoint registration service function

## 7. API Proxy

- [x] 7.1 Create `app/api/proxy/[agentId]/route.ts`: proxy to latest published version
- [x] 7.2 Create `app/api/proxy/[agentId]/[version]/route.ts`: proxy to specific version
- [x] 7.3 Implement request forwarding logic (path, method, headers, body)
- [x] 7.4 Implement 30-second timeout and error handling (502, 504 responses)
- [x] 7.5 Implement header filtering (strip Authorization, Cookie, Host, Connection)
- [x] 7.6 Add 10MB response size limit
- [x] 7.7 Create `GET /api/proxy/[agentId]/schema` endpoint to return capabilities from manifest

## 8. Version Management API Routes

- [x] 8.1 Create `POST /api/agents/[id]/versions` route: single-action version creation (multipart for package, JSON for API)
- [x] 8.2 Create `GET /api/agents/[id]/versions` route: list versions sorted by semver
- [x] 8.3 Create `GET /api/agents/[id]/versions/[version]` route: get version detail
- [x] 8.4 Create `POST /api/agents/[id]/versions/[version]/reupload` route: re-upload artifact (multipart)
- [x] 8.5 Create `DELETE /api/agents/[id]/versions/[version]` route: archive version
- [x] 8.6 Create `PUT /api/agents/[id]/versions/[version]/endpoint` route: register/update API endpoint
- [x] 8.7 Create `GET /api/agents/[id]/versions/[version]/endpoint` route: get endpoint info
- [x] 8.8 Create `GET /api/agents/[id]/versions/[version]/download` route: download ZIP artifact

## 9. Dashboard UI — Version List

- [x] 9.1 Create `app/dashboard/agents/[id]/versions/page.tsx`: version list table (version, status, type, date, changelog preview, actions)
- [x] 9.2 Add "Versions" link to agent detail page or agent list actions

## 10. Dashboard UI — Create Version

- [x] 10.1 Create `app/dashboard/agents/[id]/versions/new/page.tsx`: version creation form
- [x] 10.2 Implement distribution type toggle (Package / API)
- [x] 10.3 Implement ZIP file dropzone with 100MB size validation and upload progress
- [x] 10.4 Implement base URL input field with validation
- [x] 10.5 Implement markdown changelog textarea
- [x] 10.6 Wire form submission to `POST /api/agents/:id/versions` route (multipart for package, JSON for API)

## 11. Dashboard UI — Version Detail

- [x] 11.1 Create `app/dashboard/agents/[id]/versions/[version]/page.tsx`: version detail view
- [x] 11.2 Display artifact info (size, hash, download link) for package-type versions
- [x] 11.3 Display endpoint info (base_url) for API-type versions
- [x] 11.4 Display changelog (rendered markdown)
- [x] 11.5 Display status badge with scan results placeholder (Module C integration point)
- [x] 11.6 Implement re-upload button (visible only for `uploaded`/`rejected` status)
- [x] 11.7 Implement archive button

## 12. Agent List Integration

- [x] 12.1 Update agent list table to show latest published version (semver sort from `agent_versions`)
- [x] 12.2 Update `listAgents` service to join with `agent_versions` for latest version resolution
