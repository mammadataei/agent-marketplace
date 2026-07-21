## ADDED Requirements

### Requirement: Pluggable scanner interface
The system SHALL define a `SecurityScanner` interface with fields `id`, `name`, `phase` (1 or 2), and a `scan(ctx: ScanContext): Promise<ScanResult>` method. All scanners SHALL implement this interface.

#### Scenario: Scanner implements interface
- **WHEN** a scanner module is registered with the pipeline
- **THEN** it exposes `id`, `name`, `phase`, and `scan` method matching the `SecurityScanner` type

### Requirement: Phased pipeline execution
The system SHALL execute scanners in two phases. Phase 1 scanners SHALL run in parallel. If any Phase 1 scanner returns status `fail`, the pipeline SHALL stop and not execute Phase 2 scanners. Phase 2 scanners SHALL run in parallel only if all Phase 1 scanners pass.

#### Scenario: All Phase 1 scanners pass
- **WHEN** the pipeline runs and all Phase 1 scanners return `pass` or `warn`
- **THEN** Phase 2 scanners execute

#### Scenario: Phase 1 scanner fails
- **WHEN** the pipeline runs and one Phase 1 scanner returns `fail`
- **THEN** Phase 2 scanners do not execute
- **AND** the overall pipeline status is `fail`

#### Scenario: No Phase 2 scanners registered
- **WHEN** the pipeline runs with only Phase 1 scanners and all pass
- **THEN** the pipeline completes with status `pass`

### Requirement: Scan context assembly
The system SHALL assemble a `ScanContext` containing the version ID, agent ID, parsed manifest, extracted text files (as a `Map<string, string>`), raw file buffers (as a `Map<string, Buffer>`), and distribution type. Text files SHALL be extracted from the uploaded ZIP.

#### Scenario: Context includes all file types
- **WHEN** a ZIP contains Python source files, a requirements.txt, and a binary image
- **THEN** the context `files` map contains the text files with their content as strings
- **AND** the context `rawFiles` map contains all files including the binary image as buffers

### Requirement: Merged scan report
The system SHALL merge results from all executed scanners into a single report. The merged report SHALL contain the overall status (highest severity across all scanners: `fail` > `warn` > `pass`), all findings from all scanners, and a summary of total checks, passes, warnings, and failures.

#### Scenario: Merging mixed results
- **WHEN** Phase 1 returns two `pass` results and Phase 2 returns one `warn` result
- **THEN** the merged report status is `warn`
- **AND** the summary shows 3 total checks, 2 passed, 1 warning, 0 failures

### Requirement: Pipeline composed of registered scanners
The system SHALL create a default pipeline instance composed of all registered scanners. The pipeline SHALL be instantiable with a custom scanner list for testing or extension.

#### Scenario: Default pipeline includes all scanners
- **WHEN** the default pipeline factory is called
- **THEN** the pipeline contains the manifest-compliance, static-patterns, dependency-audit, and llm-security scanners
