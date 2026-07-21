## ADDED Requirements

### Requirement: Register API endpoint
The system SHALL allow developers to register a base URL for API-type agent versions. The base URL SHALL be a valid HTTP or HTTPS URI. The system SHALL validate the URL format and reject invalid URLs.

#### Scenario: Valid HTTPS endpoint
- **WHEN** a developer registers `base_url: "https://api.example.com/agent/v1"`
- **THEN** the URL is stored in `agent_versions.base_url`
- **AND** the version record is created with `distribution_type: "api"`

#### Scenario: Invalid URL format
- **WHEN** a developer registers `base_url: "not-a-url"`
- **THEN** the system returns an error: "Invalid URL format. Must be a valid HTTP or HTTPS URL."

#### Scenario: Localhost blocked
- **WHEN** a developer registers `base_url: "http://localhost:8080/agent"`
- **THEN** the system returns an error: "Local and private network URLs are not allowed."

### Requirement: Update API endpoint
The system SHALL allow developers to update the base_url for an API-type version that has status `uploaded` or `rejected`. The new URL SHALL be validated against the same rules as initial registration.

#### Scenario: Update endpoint on uploaded version
- **WHEN** a developer updates the base_url for a version with status `uploaded"
- **THEN** the new URL is validated and stored
- **AND** the version record is updated

#### Scenario: Cannot update endpoint on published version
- **WHEN** a developer attempts to update the base_url for a version with status `published`
- **THEN** the system returns an error: "Cannot update endpoint of a published version."

### Requirement: SSRF protection
The system SHALL reject base URLs that point to private or internal network addresses. The blocklist SHALL include: `localhost`, `127.0.0.1`, `10.*.*.*`, `172.16.*.*` through `172.31.*.*`, `192.168.*.*`, `::1`, `0.0.0.0`.

#### Scenario: Private IP blocked
- **WHEN** a developer registers `base_url: "http://192.168.1.100/api"`
- **THEN** the system returns an error: "Private network URLs are not allowed."

#### Scenario: Public URL accepted
- **WHEN** a developer registers `base_url: "https://api.production.example.com/agent"`
- **THEN** the URL is accepted and stored
