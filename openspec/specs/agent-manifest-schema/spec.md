## ADDED Requirements

### Requirement: Manifest schema definition
The system SHALL publish a JSON Schema file at `public/schemas/agent-manifest/v1.json` that defines the structure of agent manifest files. The schema SHALL include sections for agent identity (name, version, author, license, homepage), runtime configuration (type, entrypoint, dependencies), distribution settings (package or API), capability definitions (inputs/outputs with JSON Schema types), permissions (enum list), and platform compatibility.

#### Scenario: Schema file is accessible
- **WHEN** a developer requests `/schemas/agent-manifest/v1.json`
- **THEN** the system returns a valid JSON Schema document

#### Scenario: Schema defines all required sections
- **WHEN** the schema is loaded
- **THEN** it contains properties for `manifest_version`, `agent`, `runtime`, `distribution`, `capabilities`, `permissions`, and `platforms`

### Requirement: YAML to JSON conversion
The system SHALL accept YAML-formatted manifest files and convert them to JSON before storage. The conversion SHALL preserve all fields and nested structures without data loss.

#### Scenario: YAML manifest is uploaded
- **WHEN** a developer provides a YAML manifest file
- **THEN** the system converts it to an equivalent JSON object

#### Scenario: YAML conversion preserves nested structures
- **WHEN** a YAML manifest contains nested arrays and objects
- **THEN** the converted JSON maintains the same hierarchy and data types

### Requirement: Manifest stored as JSON
The system SHALL store manifest data as a JSON text string in the database. The stored JSON SHALL be the result of parsing the original file (JSON or YAML) and re-serializing it.

#### Scenario: Manifest is stored after upload
- **WHEN** a manifest file is processed
- **THEN** the system stores the re-serialized JSON in the `manifest_json` column of the `agent_versions` table
