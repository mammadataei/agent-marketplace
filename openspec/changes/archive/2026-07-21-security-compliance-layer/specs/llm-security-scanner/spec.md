## ADDED Requirements

### Requirement: LLM scanner uses structured output
The system SHALL use the Vercel AI SDK `generateObject` function to produce a typed scan result. The output schema SHALL be a Zod object containing `status` (enum: pass/warn/fail), `summary` (string), and `findings` (array of objects with severity, message, optional file, optional rule).

#### Scenario: LLM returns structured findings
- **WHEN** the LLM scanner analyzes a package
- **THEN** the response is validated against the Zod schema
- **AND** findings include severity levels and messages

### Requirement: Provider switching for local vs production
The system SHALL use Ollama (OpenAI-compatible endpoint at `localhost:11434/v1`) when `NODE_ENV` is `development`, and OpenAI when `NODE_ENV` is `production` or unspecified. The provider SHALL be selectable via a factory function.

#### Scenario: Local development uses Ollama
- **WHEN** the scanner runs with `NODE_ENV=development`
- **THEN** LLM requests are sent to `http://localhost:11434/v1`

#### Scenario: Production uses OpenAI
- **WHEN** the scanner runs with `NODE_ENV=production`
- **THEN** LLM requests are sent to OpenAI API using `OPENAI_API_KEY`

### Requirement: Relevant file selection
The system SHALL select security-relevant files from the ZIP to send to the LLM. The selection SHALL include: the entry point file (from `manifest.runtime.entrypoint`), files containing dangerous patterns (eval, exec, subprocess, os.system, requests, fetch, urllib), and dependency manifests (requirements.txt, package.json). The selection SHALL NOT include binary files or files exceeding 50KB.

#### Scenario: Entry point is always included
- **WHEN** the manifest declares `runtime.entrypoint: "main.py"`
- **THEN** `main.py` is included in the files sent to the LLM

#### Scenario: Large binary files excluded
- **WHEN** the ZIP contains a 5MB `.png` file
- **THEN** the file is not included in the LLM context

### Requirement: Security analysis prompt
The system SHALL send a prompt to the LLM that includes: the full manifest (capabilities, permissions, runtime type), the selected source code files, and a request to evaluate manifest compliance, dangerous patterns, undeclared network/filesystem calls, and interface consistency. The prompt SHALL instruct the LLM to respond with findings mapped to the output schema.

#### Scenario: Prompt includes manifest permissions
- **WHEN** the manifest declares `permissions: ["network:outbound"]`
- **THEN** the LLM prompt includes the declared permissions for compliance checking

### Requirement: LLM scanner is Phase 2
The LLM scanner SHALL be registered as a Phase 2 scanner. It SHALL NOT execute if any Phase 1 scanner fails.

#### Scenario: Phase 1 failure blocks LLM scan
- **WHEN** a Phase 1 scanner returns `fail`
- **THEN** the LLM scanner does not execute
