## ADDED Requirements

### Requirement: Scan report stored in database
The system SHALL store each scan execution as a record in a `scan_reports` table. The record SHALL contain: id (UUID), versionId (foreign key to agent_versions), status (pass/warn/fail), phase1Status, phase2Status, findingsJson (JSON string of Finding array), summary, scannedAt (ISO timestamp), and duration (integer, milliseconds).

#### Scenario: Report created after scan completes
- **WHEN** the scan pipeline finishes executing
- **THEN** a new row is inserted into `scan_reports` with the merged status, findings, and duration

### Requirement: Scan report linked to version
The system SHALL link each scan report to a version via `versionId`. A version MAY have multiple scan reports (from initial scan and re-scans after re-upload). The system SHALL support querying the latest scan report for a version.

#### Scenario: Multiple scans for same version
- **WHEN** a version is uploaded, rejected, re-uploaded, and scanned again
- **THEN** two scan report records exist for that version
- **AND** querying the latest report returns the second scan

### Requirement: Version status updated after scan
The system SHALL update the version status from `scanning` to `approved` if the merged scan status is `pass` or `warn`, and to `rejected` if the merged scan status is `fail`.

#### Scenario: Scan passes → approved
- **WHEN** the scan pipeline returns status `pass`
- **THEN** the version status transitions from `scanning` to `approved`

#### Scenario: Scan warns → approved
- **WHEN** the scan pipeline returns status `warn`
- **THEN** the version status transitions from `scanning` to `approved`

#### Scenario: Scan fails → rejected
- **WHEN** the scan pipeline returns status `fail`
- **THEN** the version status transitions from `scanning` to `rejected`

### Requirement: Scan report retrieval API
The system SHALL expose a `GET /api/agents/[id]/versions/[version]/scan` endpoint that returns the latest scan report for the specified version. If no scan exists, the endpoint SHALL return 404.

#### Scenario: Retrieve existing scan report
- **WHEN** a client requests the scan report for a version that has been scanned
- **THEN** the response contains the full scan report with findings

#### Scenario: No scan report exists
- **WHEN** a client requests the scan report for a version that has not been scanned
- **THEN** the response returns 404 with error "No scan report found"
