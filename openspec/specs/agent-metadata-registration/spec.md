## ADDED Requirements

### Requirement: Agent creation API
The system SHALL provide a `POST /api/agents` endpoint that accepts agent metadata and creates a new agent record. The request body SHALL include at minimum: `name`, `display_name`, `author`, and `pricing_model`. The system SHALL generate a UUID for the agent ID, set the initial status to `draft`, and return the created agent object.

#### Scenario: Create agent with required fields
- **WHEN** a POST request is sent to `/api/agents` with valid required fields
- **THEN** the system creates an agent record with status `draft` and returns HTTP 201 with the agent object

#### Scenario: Create agent with missing required fields
- **WHEN** a POST request is sent to `/api/agents` without `name`, `display_name`, or `author`
- **THEN** the system returns HTTP 400 with validation errors

#### Scenario: Create agent with duplicate name
- **WHEN** a POST request is sent with a `name` that already exists
- **THEN** the system returns HTTP 409 with a conflict error

### Requirement: Agent listing API
The system SHALL provide a `GET /api/agents` endpoint that returns a paginated list of agents. The response SHALL include agent metadata but exclude large fields like `manifest_json` and `guide_md`. The endpoint SHALL support query parameters for filtering by `status` and `pricing_model`.

#### Scenario: List all agents
- **WHEN** a GET request is sent to `/api/agents`
- **THEN** the system returns an array of agent objects with metadata fields

#### Scenario: Filter agents by status
- **WHEN** a GET request is sent to `/api/agents?status=published`
- **THEN** the system returns only agents with `status` equal to `published`

### Requirement: Agent retrieval API
The system SHALL provide a `GET /api/agents/[id]` endpoint that returns the full agent object including `manifest_json` and `guide_md` fields.

#### Scenario: Get existing agent
- **WHEN** a GET request is sent to `/api/agents/{id}` with a valid agent ID
- **THEN** the system returns the complete agent object

#### Scenario: Get non-existent agent
- **WHEN** a GET request is sent to `/api/agents/{id}` with an invalid ID
- **THEN** the system returns HTTP 404

### Requirement: Agent update API
The system SHALL provide a `PUT /api/agents/[id]` endpoint that updates agent metadata. The system SHALL update the `updated_at` timestamp on every write.

#### Scenario: Update agent metadata
- **WHEN** a PUT request is sent to `/api/agents/{id}` with valid fields
- **THEN** the system updates the specified fields and returns the updated agent object

#### Scenario: Update agent updated_at timestamp
- **WHEN** any field is updated on an agent
- **THEN** the `updated_at` field reflects the current datetime

### Requirement: Agent deletion API
The system SHALL provide a `DELETE /api/agents/[id]` endpoint that soft-deletes an agent by setting its status to `archived`.

#### Scenario: Archive an agent
- **WHEN** a DELETE request is sent to `/api/agents/{id}`
- **THEN** the system sets the agent's status to `archived` and returns HTTP 200

### Requirement: Database schema
The system SHALL maintain a SQLite database with an `agents` table containing columns: `id` (TEXT PK), `name` (TEXT UNIQUE), `display_name` (TEXT), `description` (TEXT), `icon_url` (TEXT), `tags` (TEXT, JSON array), `author` (TEXT), `license` (TEXT), `homepage` (TEXT), `pricing_model` (TEXT), `price` (REAL), `guide_md` (TEXT), `manifest_json` (TEXT), `status` (TEXT), `created_at` (TEXT), `updated_at` (TEXT). The system SHALL also maintain an `agent_versions` table with columns: `id` (TEXT PK), `agent_id` (TEXT FK), `version` (TEXT), `changelog` (TEXT), `manifest_json` (TEXT), `created_at` (TEXT), with a unique constraint on `(agent_id, version)`.

#### Scenario: Database initializes on first access
- **WHEN** the application starts and the database file does not exist
- **THEN** the system creates the SQLite file and runs the schema migration to create the required tables

### Requirement: Icon file upload
The system SHALL provide a `POST /api/upload` endpoint that accepts image files (JPEG, PNG, SVG) with a maximum size of 2MB. The system SHALL store files in `public/uploads/agents/{agent_id}/` with a generated filename and return the public URL path.

#### Scenario: Upload icon file
- **WHEN** a multipart form request is sent to `/api/upload` with an image file under 2MB
- **THEN** the system stores the file and returns `{ "url": "/uploads/agents/{id}/{filename}" }`

#### Scenario: Upload exceeds size limit
- **WHEN** a file larger than 2MB is uploaded
- **THEN** the system returns HTTP 413 with a size limit error

#### Scenario: Upload invalid file type
- **WHEN** a non-image file is uploaded
- **THEN** the system returns HTTP 400 with a type error

### Requirement: Agent list shows latest version
The system SHALL display the latest published version number for each agent in the agent list. The latest version SHALL be determined by semver sorting all published versions and selecting the highest.

#### Scenario: Agent with published versions
- **WHEN** the agent list is loaded
- **AND** agent "my-agent" has published versions "1.0.0", "1.1.0", "2.0.0"
- **THEN** the agent list entry for "my-agent" shows version "2.0.0" as the latest version

#### Scenario: Agent with no published versions
- **WHEN** the agent list is loaded
- **AND** agent "new-agent" has only an "uploaded" version "1.0.0"
- **THEN** the agent list entry for "new-agent" shows no version (or "draft")
