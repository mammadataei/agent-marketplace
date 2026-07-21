## ADDED Requirements

### Requirement: Proxy to latest version
The system SHALL proxy API calls to the latest published version of an agent. The proxy endpoint SHALL accept a request body specifying the path, method, headers, and body to forward to the developer's API.

#### Scenario: Proxy call to latest version
- **WHEN** a buyer sends `POST /api/proxy/my-agent` with body `{ "path": "/predict", "method": "POST", "body": { "input": "hello" } }`
- **THEN** the system resolves the latest published version of "my-agent"
- **AND** forwards the request to `{base_url}/predict` with the specified body
- **AND** returns the developer's API response to the buyer

#### Scenario: No published version exists
- **WHEN** a buyer sends a proxy call for an agent with no published versions
- **THEN** the system returns a 404 error: "No published version found for this agent"

### Requirement: Proxy to specific version
The system SHALL proxy API calls to a specific version when the version number is provided in the URL path.

#### Scenario: Proxy call to specific version
- **WHEN** a buyer sends `POST /api/proxy/my-agent/1.2.0` with body `{ "path": "/predict", "method": "POST", "body": { "input": "hello" } }`
- **THEN** the system forwards the request to the base_url registered for version "1.2.0"
- **AND** returns the developer's API response to the buyer

#### Scenario: Specific version not found
- **WHEN** a buyer sends a proxy call for version "9.9.9" which does not exist
- **THEN** the system returns a 404 error: "Version 9.9.9 not found"

### Requirement: Proxy timeout
The system SHALL enforce a 30-second timeout on proxied requests. If the developer's API does not respond within 30 seconds, the system SHALL return a 504 Gateway Timeout error.

#### Scenario: Developer API times out
- **WHEN** the developer's API does not respond within 30 seconds
- **THEN** the system returns `{ "error": "Gateway timeout. Developer API did not respond within 30 seconds." }` with status 504

### Requirement: Proxy error handling
The system SHALL return appropriate errors when the developer's API is unreachable or returns an error. The response SHALL include the HTTP status code from the developer's API when available.

#### Scenario: Developer API returns 500
- **WHEN** the developer's API returns a 500 Internal Server Error
- **THEN** the system returns the 500 status to the buyer with the developer's error response

#### Scenario: Developer API is unreachable
- **WHEN** the developer's API cannot be reached (connection refused, DNS failure)
- **THEN** the system returns a 502 Bad Gateway error: "Could not reach developer API"

### Requirement: Proxy header forwarding
The system SHALL forward specified headers from the buyer's request to the developer's API. The system SHALL NOT forward system headers including `Authorization`, `Cookie`, `Host`, and `Connection`.

#### Scenario: Custom headers forwarded
- **WHEN** the buyer sends headers `{ "X-Custom-Id": "123", "Authorization": "Bearer buyer-token" }`
- **THEN** the developer's API receives `X-Custom-Id: 123`
- **AND** the developer's API does NOT receive the `Authorization` header

### Requirement: Proxy response buffering
The system SHALL buffer the entire response from the developer's API before returning it to the buyer. Responses exceeding 10MB SHALL be rejected with an error.

#### Scenario: Large response rejected
- **WHEN** the developer's API returns a response body exceeding 10MB
- **THEN** the system returns an error: "Response from developer API exceeds maximum allowed size (10MB)"

### Requirement: Get agent API schema
The system SHALL provide an endpoint to retrieve the API schema (capabilities/inputs/outputs) for a published version of an agent. The schema SHALL be derived from the manifest's `capabilities` section.

#### Scenario: Get schema for latest version
- **WHEN** a buyer sends `GET /api/proxy/my-agent/schema`
- **THEN** the system returns the `capabilities` object from the latest published version's manifest

#### Scenario: No schema available
- **WHEN** the latest published version has no `capabilities` in its manifest
- **THEN** the system returns `{ "capabilities": null }`
