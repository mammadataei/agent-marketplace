## MODIFIED Requirements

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
