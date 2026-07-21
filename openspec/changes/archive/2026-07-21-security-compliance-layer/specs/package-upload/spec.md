## MODIFIED Requirements

### Requirement: ZIP upload with manifest extraction
The system SHALL accept ZIP file uploads via multipart form data. Upon receiving a ZIP, the system SHALL extract the manifest file (looking for `manifest.json`, `agent.yaml`, or `agent.yml` at the root of the ZIP), parse it, and validate it against the agent manifest JSON Schema. After successful version creation, the system SHALL automatically trigger the security scan pipeline.

#### Scenario: Valid ZIP with manifest.json
- **WHEN** a developer uploads a ZIP containing `manifest.json` at the root
- **THEN** the system extracts `manifest.json`
- **AND** parses it as JSON
- **AND** validates it against the manifest JSON Schema
- **AND** stores the parsed manifest in `agent_versions.manifest_json`
- **AND** triggers the security scan pipeline for the new version

#### Scenario: Valid ZIP with agent.yaml
- **WHEN** a developer uploads a ZIP containing `agent.yaml` at the root
- **THEN** the system extracts `agent.yaml`
- **AND** converts it to JSON using YAML-to-JSON conversion
- **AND** validates the resulting JSON against the manifest JSON Schema
- **AND** stores the JSON in `agent_versions.manifest_json`
- **AND** triggers the security scan pipeline for the new version

#### Scenario: ZIP without manifest
- **WHEN** a developer uploads a ZIP that does not contain `manifest.json`, `agent.yaml`, or `agent.yml`
- **THEN** the system rejects the upload with error: "ZIP must contain manifest.json or agent.yaml at the root"

### Requirement: Version number from manifest
The system SHALL use the `agent.version` field from the extracted manifest as the version number for the version record. The version number SHALL follow strict semantic versioning format: `X.Y.Z` where X, Y, Z are non-negative integers. After version creation, the system SHALL trigger the security scan pipeline automatically.

#### Scenario: Valid semver from manifest
- **WHEN** the manifest contains `agent.version: "2.1.0"`
- **THEN** the version record is created with `version: "2.1.0"`
- **AND** the security scan pipeline is triggered for version "2.1.0"

#### Scenario: Invalid version format
- **WHEN** the manifest contains `agent.version: "1.2"` (missing patch)
- **THEN** the system rejects the upload with error: "Invalid version format in manifest. Expected X.Y.Z"
