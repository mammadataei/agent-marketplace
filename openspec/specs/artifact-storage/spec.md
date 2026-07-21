## ADDED Requirements

### Requirement: Storage adapter interface
The system SHALL define a `StorageAdapter` interface with methods: `put(key, data)`, `get(key)`, `delete(key)`, and `getSignedUrl(key)`. All artifact operations SHALL go through this interface.

#### Scenario: Interface is defined
- **WHEN** the storage module is imported
- **THEN** it exports a `StorageAdapter` type with `put`, `get`, `delete`, and `getSignedUrl` methods

### Requirement: Local filesystem storage backend
The system SHALL implement a `LocalStorageAdapter` that stores files on the local filesystem under a configurable base directory. The adapter SHALL create intermediate directories as needed.

#### Scenario: File is stored
- **WHEN** `put("agents/abc/v1.0.0/package.zip", buffer)` is called
- **THEN** a file is written to `{baseDir}/agents/abc/v1.0.0/package.zip`
- **AND** the method returns `{ url: "/uploads/artifacts/agents/abc/v1.0.0/package.zip" }`

#### Scenario: File is retrieved
- **WHEN** `get("agents/abc/v1.0.0/package.zip")` is called
- **THEN** the method returns the file contents as a Buffer
- **AND** returns null if the file does not exist

#### Scenario: File is deleted
- **WHEN** `delete("agents/abc/v1.0.0/package.zip")` is called
- **THEN** the file is removed from disk
- **AND** no error is thrown if the file does not exist

### Requirement: Artifact storage path convention
Artifacts SHALL be stored under `public/uploads/artifacts/{agentId}/v{version}/` with filenames `package.zip` for the uploaded artifact and `manifest.json` for the extracted manifest.

#### Scenario: Package artifact path
- **WHEN** a package artifact is stored for agent "abc" version "1.0.0"
- **THEN** the storage key is `agents/abc/v1.0.0/package.zip`

#### Scenario: Manifest artifact path
- **WHEN** a manifest is stored for agent "abc" version "1.0.0"
- **THEN** the storage key is `agents/abc/v1.0.0/manifest.json`

### Requirement: Artifact integrity hash
The system SHALL compute a SHA-256 hash of every uploaded artifact file and store it in the database alongside the artifact metadata.

#### Scenario: Hash is computed on upload
- **WHEN** a 100MB ZIP file is uploaded
- **THEN** the system computes its SHA-256 hash
- **AND** stores the hash in `agent_versions.artifact_hash`
