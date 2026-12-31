# Architecture Requirements Document (ARD)

> Every material architecture decision or constraint has a stable ID that feature specifications can reference.

## Document Metadata

- **Product/Application:** Simple Shared Todo List
- **Version:** 1.0

---

## 1. Architecture Summary

The Simple Shared Todo List will be implemented as a single-page React application backed by one FastAPI service and a PostgreSQL database. The application supports one shared office-team task list with task creation, title editing, completion/reopen, deletion, filtering, and persistence after page refresh.

Key architecture drivers are simplicity, persistence, an internal-only network exposure model, and minimizing the data surface. The system must not store personal fields about staff or other people, must instruct users not to enter personal data in task titles, must not collect usage tracking, and must not provide an external task-management interface for tools or scripts.

Although the Product Requirements state no product-level sign-in experience, platform authentication is standardized through OIDC SSO via the BuildIQ Auth Kit. The application must not store staff identity fields in the task schema and must authorize task actions according to the approved role model: anyone with the `user` role who can open the shared office team page may manage the shared list.

## 2. Architecture Drivers

- PRD-FR-001 — Users must be able to add a task with a title, including the exact empty-input hint `<task title>`.
- PRD-FR-002 — Users must be able to edit an existing task title and retain the update after refresh.
- PRD-FR-003 — Users must be able to mark tasks done and not done, with status retained after refresh.
- PRD-FR-004 — Users must be able to delete tasks, with deletion retained after refresh.
- PRD-FR-005 — Users must be able to filter tasks by all, open, or done.
- PRD-FR-006 — Tasks and task status changes must persist after page refresh.
- PRD-FR-007 — The system must not provide an external interface for tools or scripts to manage tasks.
- PRD-FR-008 — The system must not provide person-level export or deletion features.
- PRD-FR-009 — The system must not store or display personal-data fields to any role.
- PRD-NFR-001 — The system must avoid storing personal fields, instruct staff not to enter personal data in task titles, and avoid usage tracking.
- CON-001 — The application users are internal staff in the United States.
- CON-002 — The application stores data in the United States.
- CON-003 — The technology stack is React, FastAPI, and PostgreSQL.
- CON-004 — The app has no due dates and no reminders.

## 3. Architecture Principles

1. Keep the solution intentionally simple: one React web app, one FastAPI backend, and one PostgreSQL database.
2. Minimize data collection and storage; persist only task data required for the shared todo-list workflow.
3. Reuse established repository and platform patterns where appropriate.
4. Keep presentation, orchestration, domain, integration, and persistence concerns separated.
5. Restrict access at the network boundary because the product is intended for internal staff use only.

## 4. System Context

### 4.1 Actors

- Office Staff Member — Opens the shared office team page and views, adds, edits, completes, reopens, filters, and deletes tasks.
- BuildIQ Auth Kit — Provides standardized OIDC SSO token validation and signed-in user context to the app.
- Company Network or VPN — Provides the required internal-only reachability boundary for the web app and backend.
- PostgreSQL Database — Persists shared task records so tasks remain after page refresh.

### 4.2 External Systems

| ID | System | Purpose | Interface | Owner |
|---|---|---|---|---|
| EXT-001 | BuildIQ Auth Kit | Standard OIDC SSO authentication and token validation for generated applications | OIDC / HTTP middleware | BuildIQ platform |
| EXT-002 | Company network or VPN | Restricts the application to internal staff reachability | Network | Customer IT |

## 5. Technology Stack

| Layer | Technology | Version/Constraint | Rationale |
|---|---|---|---|
| Frontend | React | Use the repository-supported React stack | Standard frontend technology stack for generated applications. |
| Backend | FastAPI | Use the repository-supported FastAPI stack | Standard backend API technology stack for generated applications. |
| Data | PostgreSQL | Use `jsonb` for JSON-shaped data | Required data store; supports durable persistence for the shared task list after page refresh. |
| Hosting | TBD (ARC-OQ-001) | Must store data in the United States and expose the app only through the company network or VPN | Hosting platform was not specified in the approved Product Requirements. |

## 6. Logical Architecture

### 6.1 Components

#### COMP-001 — Todo Web App

- **Responsibility:** Render the shared todo list interface; show the `<task title>` input hint; display the instruction not to enter personal data; allow users to add, edit, complete, reopen, delete, and filter tasks.
- **Inputs:** User interface actions; filter selection of all, open, or done; task title text.
- **Outputs:** Rendered task list; validation messages; API requests to COMP-002.
- **Dependencies:** COMP-002; EXT-001 through repository/platform authentication integration.
- **Repository Area:** `frontend/`

#### COMP-002 — Todo API Service

- **Responsibility:** Provide the application backend for task CRUD and status changes; validate task requests; enforce no due dates, reminders, personal fields, usage tracking, or external task-management API surface beyond the web app’s own backend calls.
- **Inputs:** Authenticated HTTP requests from COMP-001 for task list, create, update title, update status, and delete operations.
- **Outputs:** Task records and operation results returned to COMP-001.
- **Dependencies:** COMP-003; EXT-001.
- **Repository Area:** `backend/`

#### COMP-003 — Task Persistence Store

- **Responsibility:** Persist the shared task list in PostgreSQL so tasks and task status remain after page refresh.
- **Inputs:** Task insert, update, select, and delete commands from COMP-002.
- **Outputs:** Persisted task records and query results.
- **Dependencies:** PostgreSQL.
- **Repository Area:** `backend/app/db/`

#### COMP-004 — Network Access Boundary

- **Responsibility:** Ensure the web app and backend are reachable only from the company network or VPN.
- **Inputs:** Inbound browser and API traffic.
- **Outputs:** Allowed internal traffic to COMP-001 and COMP-002; denied non-internal traffic.
- **Dependencies:** EXT-002; hosting platform network controls.
- **Repository Area:** `TBD (ARC-OQ-001)`

### 6.2 Data Flow

1. Office Staff Member opens the internal shared todo page through the company network or VPN.
2. COMP-001 obtains the authenticated user context through the platform authentication path and renders the current task list from COMP-002.
3. COMP-001 sends task create, title update, status update, delete, and list requests to COMP-002.
4. COMP-002 validates the request, ensures only supported task fields are accepted, and rejects unsupported fields such as due dates, reminders, creator identity, updater identity, staff name, or staff email.
5. COMP-002 reads from or writes to COMP-003.
6. COMP-003 persists the shared task list in PostgreSQL.
7. COMP-002 returns task data to COMP-001.
8. COMP-001 applies client-side filtering by all, open, or done, or requests list data and presents the selected filter view.
9. After page refresh, COMP-001 retrieves persisted task state from COMP-002 so the latest saved state remains visible.

## 7. Architecture Decisions

### ARD-DEC-001 — Use SPA + API Architecture

- **Status:** Accepted
- **Related Requirements:** PRD-FR-001, PRD-FR-002, PRD-FR-003, PRD-FR-004, PRD-FR-005, PRD-FR-006, PRD-NFR-001

**Decision**

Implement the application as a React single-page application with one FastAPI backend service and one PostgreSQL database.

**Rationale**

The product is a simple shared todo list for one office team with one shared dataset. The requirements do not identify separate business domains, independently scaling services, or separate owning teams.

**Consequences**

- Keeps implementation and operations simple.
- Centralizes validation and persistence in one backend.
- Avoids unnecessary service boundaries for a small internal application.

**Alternatives Considered**

- Microservices — Not selected because the approved requirements describe one small domain and one shared list.
- Frontend-only browser-local storage — Not selected because the application requires one shared list and tasks must persist after refresh for the office team.

### ARD-DEC-002 — Persist Tasks in PostgreSQL

- **Status:** Accepted
- **Related Requirements:** PRD-FR-002, PRD-FR-003, PRD-FR-004, PRD-FR-006

**Decision**

Store task records in PostgreSQL using a relational task table. Use `jsonb` only if future JSON-shaped data is required.

**Rationale**

The approved stack requires PostgreSQL, and durable server-side persistence is required so task changes remain after page refresh.

**Consequences**

- Supports shared state across staff members and browser sessions.
- Provides a simple schema for task title and done/open status.
- Avoids relying on browser storage for shared team state.

**Alternatives Considered**

- Browser local storage — Not selected because it would not provide one shared office-team list.
- In-memory backend storage — Not selected because task state would not be durable.

### ARD-DEC-003 — Internal-Only Network Exposure

- **Status:** Accepted
- **Related Requirements:** PRD-FR-007, PRD-NFR-001

**Decision**

Expose the shared todo page and backend only through the company network or VPN.

**Rationale**

The users are internal staff, the product is for one office team, and without product-specific sign-in semantics in the Product Requirements the network boundary is an important access-control layer.

**Consequences**

- Reduces exposure to internet-based attackers.
- Requires users to be on the company network or VPN.
- Requires hosting/network configuration to enforce internal-only reachability.

**Alternatives Considered**

- Public internet, intended only for office staff — Not selected because it increases exposure without a product need.
- Public internet for anyone with the link — Not selected because the application is intended for internal staff only.

### ARD-DEC-004 — Minimal Task Data Model

- **Status:** Accepted
- **Related Requirements:** PRD-FR-001, PRD-FR-008, PRD-FR-009, PRD-NFR-001

**Decision**

Persist only the task data needed for the approved workflow: task identifier, title, completion status, and technical timestamps. Do not store staff names, staff emails, creator identity, updater identity, due dates, reminders, usage tracking events, or other personal fields.

**Rationale**

The product intentionally avoids personal-data fields, due dates, reminders, and usage tracking.

**Consequences**

- Reduces privacy and compliance risk.
- Person-level export and deletion are not required because no person-level fields are stored.
- The app cannot show who created or modified a task.

**Alternatives Considered**

- Store creator/updater identity — Not selected because staff personal fields are out of scope.
- Store due dates or reminders — Not selected because both are explicitly out of scope.

### ARD-DEC-005 — No External Task-Management Interface

- **Status:** Accepted
- **Related Requirements:** PRD-FR-007

**Decision**

Do not expose or document a separate external interface for tools or scripts to manage tasks. Backend endpoints exist only to support the React web application.

**Rationale**

The Product Requirements state that task management is intended only through the office team page.

**Consequences**

- Reduces integration surface area.
- Simplifies authorization and support.
- Automation or script-based task management is not supported.

**Alternatives Considered**

- Internal automation API — Not selected because it is outside the approved scope.
- Public developer API — Not selected because it conflicts with the approved requirements.

## 8. API and Integration Architecture

### ARD-API-001 — List Tasks

- **Type:** REST
- **Operation/Topic:** `GET /api/tasks`
- **Provider:** COMP-002
- **Consumers:** COMP-001
- **Authentication:** OIDC SSO through the BuildIQ Auth Kit
- **Versioning:** URI path versioning may be introduced if a versioned API is needed; initial internal web-app endpoint is unversioned under `/api`.

**Request/Input Contract**

No request body. Optional query parameter: `status` with allowed values `all`, `open`, or `done` if server-side filtering is used. If omitted, returns all tasks.

**Response/Output Contract**

Returns a list of task objects containing `id`, `title`, `is_done`, `created_at`, and `updated_at`. No staff name, staff email, creator identity, updater identity, due date, reminder, or personal-data fields are returned.

**Error Handling**

Return standard HTTP error responses. Authentication failures return 401. Authorization failures return 403. Invalid query values return 400. Do not include task titles or personal data in error logs.

### ARD-API-002 — Create Task

- **Type:** REST
- **Operation/Topic:** `POST /api/tasks`
- **Provider:** COMP-002
- **Consumers:** COMP-001
- **Authentication:** OIDC SSO through the BuildIQ Auth Kit
- **Versioning:** URI path versioning may be introduced if a versioned API is needed; initial internal web-app endpoint is unversioned under `/api`.

**Request/Input Contract**

JSON body with `title` as a required non-empty string. Unsupported fields, including due dates, reminders, staff names, staff emails, creator identity, updater identity, and usage-tracking fields, must not be accepted.

**Response/Output Contract**

Returns the created task object with `id`, `title`, `is_done=false`, `created_at`, and `updated_at`.

**Error Handling**

Validation failures return 400. Authentication failures return 401. Authorization failures return 403. Duplicate submissions are not guaranteed idempotent unless the same request is explicitly retried by the client after a transport failure; the UI should avoid double-submit where practical.

### ARD-API-003 — Update Task Title

- **Type:** REST
- **Operation/Topic:** `PATCH /api/tasks/{task_id}`
- **Provider:** COMP-002
- **Consumers:** COMP-001
- **Authentication:** OIDC SSO through the BuildIQ Auth Kit
- **Versioning:** URI path versioning may be introduced if a versioned API is needed; initial internal web-app endpoint is unversioned under `/api`.

**Request/Input Contract**

JSON body may include `title` as a non-empty string. Unsupported fields must not be accepted.

**Response/Output Contract**

Returns the updated task object with `id`, `title`, `is_done`, `created_at`, and `updated_at`.

**Error Handling**

Validation failures return 400. Missing task IDs return 404. Authentication failures return 401. Authorization failures return 403. Repeating the same title update is idempotent with respect to final task state.

### ARD-API-004 — Update Task Status

- **Type:** REST
- **Operation/Topic:** `PATCH /api/tasks/{task_id}`
- **Provider:** COMP-002
- **Consumers:** COMP-001
- **Authentication:** OIDC SSO through the BuildIQ Auth Kit
- **Versioning:** URI path versioning may be introduced if a versioned API is needed; initial internal web-app endpoint is unversioned under `/api`.

**Request/Input Contract**

JSON body may include `is_done` as a boolean. Unsupported fields must not be accepted.

**Response/Output Contract**

Returns the updated task object with `id`, `title`, `is_done`, `created_at`, and `updated_at`.

**Error Handling**

Validation failures return 400. Missing task IDs return 404. Authentication failures return 401. Authorization failures return 403. Repeating the same status update is idempotent with respect to final task state.

### ARD-API-005 — Delete Task

- **Type:** REST
- **Operation/Topic:** `DELETE /api/tasks/{task_id}`
- **Provider:** COMP-002
- **Consumers:** COMP-001
- **Authentication:** OIDC SSO through the BuildIQ Auth Kit
- **Versioning:** URI path versioning may be introduced if a versioned API is needed; initial internal web-app endpoint is unversioned under `/api`.

**Request/Input Contract**

Path parameter `task_id` identifies the task to delete. No request body.

**Response/Output Contract**

Returns successful deletion confirmation or an empty success response. Deleted tasks must remain absent after page refresh.

**Error Handling**

Missing task IDs return 404 or a success response if deletion is treated as idempotent. Authentication failures return 401. Authorization failures return 403. Repeating the same delete request is idempotent with respect to final task state.

## 9. Data Architecture

### DATA-001 — Task

- **Purpose:** Represents an item in the one shared office-team todo list.
- **System of Record:** PostgreSQL database managed by COMP-003.
- **Classification:** Internal
- **Retention:** TBD (ARC-OQ-002)
- **Key Relationships:** No relationship to staff, people, tenants, due dates, reminders, usage events, or external systems. Each task belongs to the single shared office-team list by product constraint.

Recommended logical fields:

| Field | Purpose | Notes |
|---|---|---|
| `id` | Stable task identifier | Non-personal technical identifier. |
| `title` | Task title | Staff are instructed not to enter personal data. |
| `is_done` | Completion state | Supports open/done filtering. |
| `created_at` | Technical creation timestamp | Must not identify a person. |
| `updated_at` | Technical update timestamp | Must not identify a person. |

### Data Migration

- **Required:** TBD (ARC-OQ-003)
- **Approach:** No existing task data migration was specified in the approved Product Requirements. If no existing data exists, no migration is required beyond schema creation.

## 10. Security Architecture

### ARD-SEC-001 — Platform Authentication and Shared-List Authorization

- **Related Requirements:** PRD-FR-001, PRD-FR-002, PRD-FR-003, PRD-FR-004, PRD-FR-005, PRD-FR-006, PRD-NFR-001

The implementation must:

- Use OIDC SSO through the BuildIQ Auth Kit.
- Rely on the BuildIQ Auth Kit to validate issuer and tokens and provide the signed-in user's `sub`, email, name, and roles.
- Authorize task-management actions for users with the `user` role, matching the Roles and Permissions table.
- Avoid persisting the signed-in user's email, name, `sub`, creator identity, updater identity, or other staff personal fields in task records.
- Use internal-only network exposure through the company network or VPN.

The implementation must not:

- Implement a separate product-specific sign-in or account-management system.
- Store staff names, staff emails, creator identity, updater identity, or other personal fields in the task schema.
- Depend on provider-specific identity checks such as Entra tenant IDs, object IDs, or other provider-specific identifiers.
- Expose the task-management backend as a documented external interface for tools or scripts.

### ARD-SEC-002 — Privacy Guardrails

- **Related Requirements:** PRD-FR-008, PRD-FR-009, PRD-NFR-001

The implementation must:

- Display an instruction telling staff not to enter personal data in task titles.
- Store no personal fields about staff or other people.
- Provide no role with access to personal-data fields.
- Collect no usage tracking for page views, filter selections, or task actions.
- Avoid logging task titles where practical to reduce risk if a user enters personal data against instructions.

The implementation must not:

- Provide person-level export or deletion features.
- Add staff profile, creator, updater, due date, reminder, analytics, or usage-tracking fields.
- Display personal-data fields in the user interface.

### Threat Model

| Asset | Attacker | Control |
|---|---|---|
| Shared task list | Internet-based unauthenticated attacker | Internal-only network exposure via ARD-DEC-003 and COMP-004; OIDC SSO through ARD-SEC-001 |
| Shared task list | Internal user who can open the page and changes or deletes tasks | Product-approved shared-list permission model in ARD-SEC-001; no per-user ownership is required by the Product Requirements |
| Task titles | Staff member accidentally entering personal data | UI instruction and minimal schema through ARD-SEC-002; avoid task-title logging |
| Staff identity fields | Developer or future feature adding creator/updater identity | Minimal task data model in ARD-DEC-004; schema review required by PRD-NFR-001 |
| Backend task endpoints | Script or tool attempting task management outside the page | No external task-management interface per ARD-DEC-005; authenticated internal API only for COMP-001 |
| PostgreSQL data | Unauthorized database access attempt | Secrets management, encryption, least-privilege database access, and internal hosting controls in ARD-SEC-001 |
| Operational logs | Insider or support user viewing sensitive accidental entries | Sensitive-data logging restrictions in ARD-SEC-002 and Section 12 |

### Security Controls

- **Authentication:** OIDC SSO through the BuildIQ Auth Kit
- **Authorization:** Users with the `user` role may view the shared list; add tasks; edit task titles; mark tasks done; mark tasks not done; filter tasks by all, open, or done; and delete tasks. No finer-grained task ownership is required because the Product Requirements define one shared list.
- **Secrets Management:** Store database credentials and application secrets in the repository/platform-supported secret mechanism; do not hard-code secrets in frontend or backend code.
- **Encryption:** Use TLS for traffic in transit. Use platform-supported encryption at rest for PostgreSQL data and backups where backups are configured.
- **Audit Logging:** Log security-relevant technical events such as authentication/authorization failures and API errors without staff personal fields or task titles where practical. Usage tracking for page views, filter selections, and task actions must not be collected.
- **Dependency/CVE Scanning:** Enforced by BuildIQ's build checks
- **SBOM:** Not in scope for now

### Identity Provider

- **idp:** entra
- **roles_claim:** roles

## 11. Reliability, Performance, and Scalability

### ARD-OPS-001 — Refresh Persistence

- **Target:** Every accepted create, edit, complete, reopen, and delete operation is reflected in the shared list after a page refresh.
- **Validation Method:** End-to-end acceptance test covering add, edit, complete, reopen, delete, and browser refresh persistence flows from PRD-FR-001 through PRD-FR-006.

### ARD-OPS-002 — Functional Filter Correctness

- **Target:** The all, open, and done filters return the task sets required by PRD-FR-005.
- **Validation Method:** End-to-end test with at least one open task and one done task validating each filter state.

### ARD-OPS-003 — Privacy Data-Minimization Correctness

- **Target:** The stored task schema contains zero staff names, staff email addresses, creator identity, updater identity, or other personal fields.
- **Validation Method:** Schema review and application review as required by PRD-NFR-001 and KPI-002.

### ARD-OPS-004 — Internal Reachability

- **Target:** The shared todo page and backend are reachable from the company network or VPN and not reachable directly from outside that boundary.
- **Validation Method:** Network access test from inside and outside the company network or VPN.

## 12. Observability

- **Logging:** Log backend request failures, validation failures, authentication/authorization failures, and database errors. Do not use logs for usage tracking of page views, filter selections, or task actions. Avoid logging task titles where practical.
- **Metrics:** Capture operational service-health metrics needed to operate the app, such as request counts, error counts, and latency summaries, without task titles, staff identifiers, page-view analytics, filter-selection analytics, or task-action analytics.
- **Tracing:** Use repository/platform-supported tracing for backend request diagnostics where available; traces must not include task titles or staff personal fields.
- **Alerting:** Alerting requirements are TBD (ARC-OQ-004).
- **Sensitive Data Restrictions:** Do not log or trace staff names, staff emails, signed-in user identifiers, task titles where practical, or any personal data accidentally entered against instructions.

## 13. Deployment Architecture

- **Environments:** TBD (ARC-OQ-005)
- **Deployment Model:** React static frontend plus FastAPI backend service connected to PostgreSQL. The app and backend must be reachable only from the company network or VPN.
- **Configuration Management:** Use environment-specific configuration for database connection, OIDC/Auth Kit settings, and network exposure settings. Do not hard-code secrets.
- **Rollback:** Not in scope for now
- **Infrastructure as Code:** Not in scope for now

## 14. Testing Architecture

Required test levels:

- Unit tests
- Integration tests
- Contract tests
- End-to-end tests
- Security tests
- Performance tests, where applicable

Minimum quality expectations:

- **Coverage Threshold:** Enforced by BuildIQ's build checks
- **Blocking Security Severity:** Enforced by BuildIQ's build checks
- **Required Build/Lint Checks:** Enforced by BuildIQ's build checks

Additional test focus:

- Validate the full shared task flow: add, edit, complete, reopen, delete, filter, and refresh persistence.
- Validate that the task-title input displays the hint `<task title>` when empty.
- Validate that the interface tells staff not to enter personal data in task titles.
- Validate that the schema contains no staff names, staff emails, creator identity, updater identity, or other personal fields.
- Validate that no usage tracking exists for page views, filter selections, or task actions.
- Validate that no documented external task-management interface exists for tools or scripts.
- Validate internal-only network reachability.

## 15. Architecture Constraints

- ARC-CON-001 — The implementation must follow the mandated technology stack in Section 5: React for the frontend and FastAPI for the backend.
- ARC-CON-002 — PostgreSQL is the required data store, with `jsonb` used for JSON-shaped data if needed.
- ARC-CON-003 — The application users are internal staff in the United States.
- ARC-CON-004 — The application must store data in the United States.
- ARC-CON-005 — The application must provide one shared list for one office team and must not serve multiple customer organizations.
- ARC-CON-006 — The product scope excludes due dates and reminders.
- ARC-CON-007 — The product scope excludes usage tracking.
- ARC-CON-008 — The product scope excludes external task-management interfaces for tools or scripts.
- ARC-CON-009 — The product scope excludes personal-data fields about staff or other people.
- ARC-CON-010 — The app and backend must be reachable only from the company network or VPN.
- ARC-CON-011 — Authentication must use OIDC SSO through the BuildIQ Auth Kit; the application must not implement a separate product-specific account system.
- ARC-CON-012 — Dependency/CVE scanning, coverage threshold, blocking security severity, and required build/lint checks are enforced by BuildIQ's build checks.
- ARC-CON-013 — SBOM, rollback, and infrastructure as code are not in scope for now.

## 16. Risks and Trade-offs

| ID | Risk/Trade-off | Impact | Mitigation |
|---|---|---|---|
| ARC-RISK-001 | Staff may accidentally enter personal data in task titles despite the product rule. | High privacy impact because task titles are persisted. | Display the required instruction not to enter personal data; avoid task-title logging where practical; keep schema free of personal fields. |
| ARC-RISK-002 | Anyone with the required access who can open the page can change or delete tasks. | Medium impact to task integrity because no per-task ownership or manager-only delete control is required. | Use internal-only network exposure and platform authentication; make the shared-permission model clear in the UI if needed. |
| ARC-RISK-003 | Internal-only reachability depends on hosting and network configuration not yet specified. | The app could be overexposed if network controls are misconfigured. | Resolve hosting platform and validate internal-only access before release. |
| ARC-RISK-004 | No external interface limits future automation. | Office scripts or tools cannot manage tasks without new architecture work. | Keep the API surface limited now; revisit only if Product Requirements change. |
| ARC-RISK-005 | No usage tracking limits product analytics. | Product usage patterns cannot be analyzed through page views, filter selections, or task actions. | Use product acceptance testing and direct staff feedback instead of usage tracking. |

## 17. Open Architecture Questions

| ID | Question | Owner | Status | Decision/Due Date |
|---|---|---|---|---|
| ARC-OQ-001 | Which hosting platform and repository area should be used for internal-only deployment while storing data in the United States? | Architecture owner | Open | TBD |
| ARC-OQ-002 | What retention period should apply to task records? | Product owner | Open | TBD |
| ARC-OQ-003 | Is there existing task data to migrate, or is schema creation the only data setup required? | Product owner | Open | TBD |
| ARC-OQ-004 | What operational alerts are required for the internal todo app? | Operations owner | Open | TBD |
| ARC-OQ-005 | Which environments are required for this app? | Architecture owner | Open | TBD |
| ARC-OQ-006 | What baseline and target should be used for measuring staff completion of the core task-management flow? | Product owner | Open | TBD |
| ARC-OQ-007 | What target release and rollout approach should be used? | Product owner | Open | TBD |
| ARC-OQ-008 | What training or support materials are needed for staff? | Product owner | Open | TBD |

## 18. Feature Mapping

| Feature | Relevant Components | Decision IDs | Interface IDs | Security IDs |
|---|---|---|---|---|
| FEAT-001 | COMP-001, COMP-002, COMP-003, COMP-004 | ARD-DEC-001, ARD-DEC-002, ARD-DEC-003, ARD-DEC-004 | ARD-API-001, ARD-API-002, ARD-API-003, ARD-API-004, ARD-API-005 | ARD-SEC-001, ARD-SEC-002 |
| FEAT-002 | COMP-001, COMP-002, COMP-003, COMP-004 | ARD-DEC-003, ARD-DEC-004, ARD-DEC-005 | ARD-API-001, ARD-API-002, ARD-API-003, ARD-API-004, ARD-API-005 | ARD-SEC-001, ARD-SEC-002 |