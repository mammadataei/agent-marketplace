## ADDED Requirements

### Requirement: Dashboard layout
The system SHALL provide a dashboard layout at `/dashboard` with a sidebar navigation containing links to the agents list. The layout SHALL be distinct from the marketing homepage.

#### Scenario: Access dashboard
- **WHEN** a user navigates to `/dashboard`
- **THEN** the system renders the dashboard layout with sidebar navigation

### Requirement: Agent list page
The system SHALL provide an agent list page at `/dashboard/agents` that displays all agents in a table with columns for name, status, pricing model, and creation date. The page SHALL include a "Create Agent" button linking to the creation form.

#### Scenario: View empty agent list
- **WHEN** a user navigates to `/dashboard/agents` with no agents
- **THEN** the system displays an empty state with a prompt to create the first agent

#### Scenario: View populated agent list
- **WHEN** a user navigates to `/dashboard/agents` with existing agents
- **THEN** the system displays a table with agent metadata rows

### Requirement: Agent creation form
The system SHALL provide a form at `/dashboard/agents/new` with fields for: Agent Name (text, required, slug format), Display Name (text, required), Icon (file upload or URL), Description (textarea), Tags (creatable multi-select), Pricing Model (radio: Purchase / API), Price (number, conditional on pricing model), User Guide (textarea, markdown), License (select dropdown), Homepage URL (text, optional). The form SHALL validate required fields client-side before submission.

#### Scenario: Submit valid creation form
- **WHEN** a user fills all required fields and submits the form
- **THEN** the system sends a POST request to `/api/agents` and redirects to the agent list

#### Scenario: Submit form with missing required fields
- **WHEN** a user submits the form without required fields
- **THEN** the system displays inline validation errors on the missing fields

#### Scenario: Upload icon via file input
- **WHEN** a user selects an image file in the icon field
- **THEN** the system uploads the file and displays a preview

### Requirement: Agent edit form
The system SHALL provide an edit form at `/dashboard/agents/[id]` using the same form component as creation, pre-filled with existing agent data. The form SHALL submit a PUT request to `/api/agents/[id]`.

#### Scenario: Load edit form with existing data
- **WHEN** a user navigates to `/dashboard/agents/{id}`
- **THEN** the system fetches the agent and populates all form fields

#### Scenario: Submit edit form
- **WHEN** a user modifies fields and submits the form
- **THEN** the system sends a PUT request and redirects to the agent list with a success message

### Requirement: Tag input component
The system SHALL provide a creatable multi-select tag input component that allows users to type new tags, select from existing tags, and remove tags with a click. Tags SHALL be stored as a JSON array.

#### Scenario: Add a new tag
- **WHEN** a user types a tag name and presses Enter
- **THEN** the system adds the tag to the list

#### Scenario: Remove a tag
- **WHEN** a user clicks the X button on a tag
- **THEN** the system removes the tag from the list

#### Scenario: Select existing tag
- **WHEN** a user types and matching tags appear in suggestions
- **THEN** the system allows selecting the suggestion to add it
