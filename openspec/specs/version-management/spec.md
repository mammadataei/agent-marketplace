## ADDED Requirements

### Requirement: Create version (single action)
The system SHALL create a new version record in a single API call. For package-type agents, the request SHALL be multipart with a ZIP file and changelog. For API-type agents, the request SHALL be JSON with base_url and changelog. The version number SHALL be derived from the manifest (package) or request body (API).

#### Scenario: Package version created from ZIP
- **WHEN** a developer uploads a ZIP file containing a manifest with `agent.version: "1.2.0"` and changelog "Fixed login bug"
- **THEN** a new `agent_versions` record is created with `version: "1.2.0"`, `status: "uploaded"`, `distribution_type: "package"`, `changelog: "Fixed login bug"`, and `manifest_json` populated from the extracted manifest

#### Scenario: API version created from base_url
- **WHEN** a developer submits `base_url: "https://api.example.com/agent"` with version "1.0.0" and changelog "Initial release"
- **THEN** a new `agent_versions` record is created with `version: "1.0.0"`, `status: "uploaded"`, `distribution_type: "api"`, `base_url: "https://api.example.com/agent"`, and `changelog: "Initial release"`

### Requirement: List versions sorted by semver
The system SHALL return all versions for an agent sorted by semantic version in descending order (newest first). The sort SHALL parse version strings as `major.minor.patch` integers and compare numerically.

#### Scenario: Versions are sorted correctly
- **WHEN** an agent has versions "1.0.0", "2.1.0", "1.5.0", "2.0.0"
- **THEN** the list returns them in order: "2.1.0", "2.0.0", "1.5.0", "1.0.0"

#### Scenario: Single version returned
- **WHEN** an agent has only version "1.0.0"
- **THEN** the list returns a single entry with version "1.0.0"

### Requirement: Version status lifecycle
The system SHALL manage version status through these states: `uploaded` → `scanning` → `approved` or `rejected` → `published`. Status transitions SHALL follow the defined paths only. The `scanning` status SHALL be set automatically when the security scan pipeline begins execution. The transition to `approved` or `rejected` SHALL occur automatically when the scan pipeline completes.

#### Scenario: New version starts as uploaded
- **WHEN** a version is created
- **THEN** its status is `uploaded`

#### Scenario: Version moves to scanning
- **WHEN** the security scan pipeline begins executing for a version with status `uploaded`
- **THEN** its status transitions to `scanning`

#### Scenario: Version is approved after scan
- **WHEN** the scan pipeline completes with status `pass` or `warn`
- **THEN** the version status transitions from `scanning` to `approved`

#### Scenario: Version is rejected after scan
- **WHEN** the scan pipeline completes with status `fail`
- **THEN** the version status transitions from `scanning` to `rejected`

#### Scenario: Version is published
- **WHEN** a version with status `approved` is published
- **THEN** its status transitions to `published`
- **AND** `published_at` is set to the current ISO timestamp

### Requirement: Re-upload before approval
The system SHALL allow re-uploading artifacts for versions with status `uploaded` or `rejected`. Re-upload SHALL replace the existing artifact, re-extract and re-validate the manifest, reset status to `uploaded`, and trigger a new security scan.

#### Scenario: Re-upload replaces artifact
- **WHEN** a version with status `uploaded` has a new ZIP uploaded
- **THEN** the old artifact is replaced
- **AND** the manifest is re-extracted and re-validated
- **AND** status remains `uploaded`
- **AND** the security scan pipeline is triggered

#### Scenario: Re-upload after rejection
- **WHEN** a version with status `rejected` has a new ZIP uploaded
- **THEN** the old artifact is replaced
- **AND** the manifest is re-extracted and re-validated
- **AND** status resets to `uploaded`
- **AND** the security scan pipeline is triggered

#### Scenario: Cannot re-upload approved version
- **WHEN** a developer attempts to re-upload for a version with status `approved`
- **THEN** the system returns an error: "Cannot re-upload an approved version. Create a new version with a higher version number."

#### Scenario: Cannot re-upload published version
- **WHEN** a developer attempts to re-upload for a version with status `published`
- **THEN** the system returns an error: "Cannot re-upload a published version. Create a new version with a higher version number."

### Requirement: Archive version
The system SHALL allow archiving a version. Archived versions SHALL NOT appear in buyer-facing lists but SHALL remain in the database for audit purposes.

#### Scenario: Version is archived
- **WHEN** a developer archives version "1.0.0"
- **THEN** the version status is set to `archived`
- **AND** the version does not appear in buyer-facing version lists

### Requirement: Changelog storage
The system SHALL store a markdown-formatted changelog string for each version. The changelog SHALL be provided by the developer at version creation time and SHALL be updateable.

#### Scenario: Changelog is stored
- **WHEN** a version is created with changelog "## Changes\n- Fixed bug X"
- **THEN** the `changelog` column stores the exact markdown string

#### Scenario: Changelog is updated
- **WHEN** a developer updates the changelog for version "1.0.0"
- **THEN** the `changelog` column is updated with the new markdown string
