## 1. Dependencies & Setup

- [x] 1.1 Install `better-sqlite3`, `drizzle-orm`, `drizzle-kit` and add dev dependency `@types/better-sqlite3`
- [x] 1.2 Install `zod`, `ajv`, `js-yaml` and their types `@types/js-yaml`
- [x] 1.3 Install `@tanstack/react-form`, `@tanstack/zod-form-adapter`
- [x] 1.4 Configure `drizzle.config.ts` for SQLite with `server/db/migrations` output
- [x] 1.5 Create `server/db/index.ts` with better-sqlite3 connection and drizzle wrapper
- [x] 1.6 Create `server/db/schema.ts` with drizzle table definitions for `agents` and `agent_versions`
- [x] 1.7 Create `server/repositories/agents.ts` with all database query functions
- [x] 1.8 Create `server/services/agents.ts` with business logic and validation
- [x] 1.9 Create `server/lib/validation.ts` with shared Zod schemas

## 2. Manifest Schema

- [x] 2.1 Create `public/schemas/agent-manifest/v1.json` JSON Schema file
- [x] 2.2 Create `server/lib/validation.ts` manifest Zod schema matching the JSON Schema
- [x] 2.3 Create `server/lib/yaml-converter.ts` utility to convert YAML to JSON using `js-yaml`

## 3. API Routes

- [x] 3.1 Create `app/api/agents/route.ts` with POST (create) and GET (list) handlers
- [x] 3.2 Create `app/api/agents/[id]/route.ts` with GET (single), PUT (update), DELETE (archive) handlers
- [x] 3.3 Create `app/api/upload/route.ts` with POST handler for icon file uploads
- [x] 3.4 Add Zod validation middleware for API request bodies
- [x] 3.5 Add error handling and consistent response format across all routes

## 4. Dashboard Layout & Navigation

- [x] 4.1 Create `app/dashboard/layout.tsx` with sidebar navigation
- [x] 4.2 Create `app/dashboard/agents/page.tsx` with agent list table
- [x] 4.3 Add empty state UI for when no agents exist

## 5. Agent Forms

- [x] 5.1 Create `app/components/tag-input.tsx` — creatable multi-select tag component
- [x] 5.2 Create `app/components/agent-form.tsx` — shared TanStack Form component with all fields
- [x] 5.3 Create `app/dashboard/agents/new/page.tsx` — create agent page
- [x] 5.4 Create `app/dashboard/agents/[id]/page.tsx` — edit agent page (fetch + pre-fill)
- [x] 5.5 Add client-side validation with inline error messages
- [x] 5.6 Implement icon upload with file input and preview

## 6. Integration & Polish

- [x] 6.1 Wire form submission to API routes (POST for create, PUT for edit)
- [x] 6.2 Add redirect to agent list after successful create/edit
- [x] 6.3 Add success/error toast notifications on form actions
- [x] 6.4 Run `biome check` and fix any lint errors
