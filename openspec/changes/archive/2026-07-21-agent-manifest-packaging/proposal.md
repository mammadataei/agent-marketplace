## Why

The marketplace needs a standardized way for developers to register agent metadata (name, icon, description, tags, pricing) before uploading packages. Without this, there's no structured data for the marketplace UI, search, or commerce layers. Module A provides the foundational data model and developer-facing forms that all other modules depend on.

## What Changes

- Add a JSON manifest schema (`agent-manifest/v1.json`) that defines the contract between developers and the marketplace
- Add SQLite database with `agents` and `agent_versions` tables to persist metadata
- Add Next.js API routes for CRUD operations on agent metadata
- Add developer dashboard pages with forms for creating/editing agents
- Add local file upload capability for agent icons
- Add shadcn-based tag input component for agent categorization

## Capabilities

### New Capabilities
- `agent-manifest-schema`: JSON manifest specification defining agent identity, runtime, distribution, capabilities, permissions, and platform compatibility
- `agent-metadata-registration`: API routes and database layer for persisting agent metadata
- `agent-dashboard-forms`: Developer-facing UI for creating and editing agent metadata

### Modified Capabilities

## Impact

- **Database**: New SQLite database file and schema migration
- **API**: New routes under `/api/agents/`
- **UI**: New dashboard layout and form pages
- **Dependencies**: `better-sqlite3`, `drizzle-orm`, `drizzle-kit`, `zod`, `ajv`, `@tanstack/react-form`, `@tanstack/zod-form-adapter`
- **Files**: New `server/` directory (`server/db/`, `server/repositories/`, `server/services/`, `server/lib/`), new files across `app/api/`, `app/dashboard/`, `app/components/`, `public/schemas/`
