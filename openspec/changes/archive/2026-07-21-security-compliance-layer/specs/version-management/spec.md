## MODIFIED Requirements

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
