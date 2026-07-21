## 1. Dependencies & Database

- [x] 1.1 Install `ai` and `@ai-sdk/openai` packages
- [x] 1.2 Add `scanReports` table to `server/db/schema.ts`
- [x] 1.3 Generate and run database migration

## 2. Security Types & Interface

- [x] 2.1 Create `server/lib/security/types.ts` with `Finding`, `ScanResult`, `ScanContext`, and `SecurityScanner` types
- [x] 2.2 Create `server/lib/security/pipeline.ts` with `ScanPipeline` class (phased execution, result merging)

## 3. Shell Scanners (Stubs)

- [x] 3.1 Create `server/lib/security/scanners/manifest-compliance.ts` — stub returning pass with TODO comments
- [x] 3.2 Create `server/lib/security/scanners/static-patterns.ts` — stub returning pass with TODO comments
- [x] 3.3 Create `server/lib/security/scanners/dependency-audit.ts` — stub returning pass with TODO comments

## 4. LLM Scanner (Real Implementation)

- [x] 4.1 Create `server/lib/security/scanners/llm-scanner.ts` with provider factory (Ollama for dev, OpenAI for prod)
- [x] 4.2 Implement `selectRelevantFiles` helper to pick security-relevant files from ZIP
- [x] 4.3 Implement security analysis prompt builder with manifest context
- [x] 4.4 Wire up `generateObject` with Zod output schema for typed scan results

## 5. Pipeline Factory & Exports

- [x] 5.1 Create `server/lib/security/index.ts` with default pipeline factory and `runSecurityScan` orchestrator
- [x] 5.2 Implement scan context assembly (extract text files from ZIP, build `ScanContext`)
- [x] 5.3 Implement scan report persistence (insert into `scan_reports` table)
- [x] 5.4 Implement version status transition logic (scanning → approved/rejected based on scan result)

## 6. Repository Layer

- [x] 6.1 Add scan report CRUD functions to `server/repositories/agents.ts` (create, getLatestByVersion)

## 7. Integration with Upload Flow

- [x] 7.1 Modify `app/api/agents/[id]/versions/route.ts` — trigger scan after `createVersion` in `handlePackageUpload`
- [x] 7.2 Modify `app/api/agents/[id]/versions/[version]/reupload/route.ts` — trigger scan after re-upload

## 8. Scan Report API

- [x] 8.1 Create `app/api/agents/[id]/versions/[version]/scan/route.ts` — GET endpoint returning latest scan report
