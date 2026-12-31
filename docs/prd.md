# Product Requirements Document (PRD)

> Keep requirement IDs stable after approval so downstream ARD and feature specifications retain traceability.

## Document Metadata

- **Product/Application:** Simple Shared Todo List
- **Version:** 1.0
- **Interview ended:** complete
- **Must topics:** 8 of 8 settled

---

## Compliance profile

| Data class | Evidence |
|---|---|
| Personal data | Settled project fact: Data the app handles: Personal data. Settled decisions prohibit task titles from containing personal data and prohibit storing personal fields. |

| Regulation | Evidence |
|---|---|
| None recorded | Settled project fact: Regulations: none recorded. |

## 1. Executive Summary

A simple shared todo list will help an internal office team manage tasks in one shared place. Staff can add, edit, complete, reopen, delete, and filter tasks without signing in.

The product intentionally avoids due dates, reminders, usage tracking, external task-management interfaces, and personal-data fields. Tasks persist after page refresh so the shared list remains available across browser sessions.

## 2. Problem Statement

Internal office staff need a lightweight shared list for tracking team tasks. Without a simple shared list, staff may lose track of open and completed tasks or rely on less consistent manual coordination.

## 3. Product Vision

The target end state is a minimal, easy-to-use office todo list where any staff member who can open the page can manage the shared list, see the current task state, filter by status, and return after a page refresh without losing tasks.

## 4. Goals and Success Measures

### 4.1 Goals

- Provide one shared task list for the office team.
- Enable staff to add, edit, complete, reopen, delete, and filter tasks.
- Persist tasks after page refresh.
- Avoid sign-in, due dates, reminders, usage tracking, external task-management interfaces, and personal-data storage.

### 4.2 Success Measures

| ID | Measure | Baseline | Target | Measurement Method |
|---|---|---:|---:|---|
| KPI-001 | Staff can complete the core task-management flow in the shared list | TBD (OQ-001) | TBD (OQ-001) | Product acceptance testing of add, edit, complete, reopen, delete, filter, and refresh persistence flows |
| KPI-002 | Personal-data fields stored by the app | 0 | 0 | Schema and application review |

## 5. Scope

### 5.1 In Scope

- One shared todo list for one office team.
- Add a task with a title.
- Show the hint `<task title>` in the empty task-title input box.
- Edit an existing task title.
- Mark a task done.
- Mark a done task not done.
- Delete a task.
- Filter the list by all, open, or done.
- Keep tasks after a page refresh.
- Tell staff not to enter personal data in task titles.

### 5.2 Out of Scope

- Sign-in or identity provider integration.
- Due dates.
- Reminders.
- Personal-data fields about staff or other people.
- Usage tracking.
- External interfaces for tools or scripts to manage tasks.
- Support for multiple customer organizations.

## 6. Personas and Users

### PERSONA-001 — Office Staff Member

- **Description:** An internal staff member on the office team who uses the shared todo list.
- **Primary Need:** Manage shared office tasks quickly without account setup.
- **Key Pain Point:** Tracking shared tasks is harder when task state is not kept in one persistent shared list.

### Roles and Permissions

| Role value | Description | Allowed actions |
|---|---|---|
| user | Anyone who can open the shared office team page | View the shared list; add tasks; edit task titles; mark tasks done; mark tasks not done; filter tasks by all, open, or done; delete tasks |

## 7. Assumptions and Dependencies

### Assumptions

- ASM-001 — No additional assumptions beyond the stated requirements and settled decisions.

### Dependencies

- DEP-001 — The application uses React, FastAPI, and PostgreSQL.
- DEP-002 — The application stores data in the United States.

## 8. Functional Requirements

### PRD-FR-001 — Add Task

- **Priority:** Must
- **Feature:** FEAT-001
- **Persona:** PERSONA-001

**Requirement**

The system shall let a user add a task with a title to the shared list.

**Business Rationale**

Staff need to capture shared office tasks in one persistent list.

**Settled Decisions**

- Everyone who can open the page can add, edit, complete, reopen, filter, and delete tasks.

**Acceptance Criteria**

1. When the task-title input is empty, it displays the hint `<task title>`.
2. When a user enters a non-empty task title and submits it, the task appears in the shared list.
3. A newly added task appears as open.

---

### PRD-FR-002 — Edit Task Title

- **Priority:** Must
- **Feature:** FEAT-001
- **Persona:** PERSONA-001

**Requirement**

The system shall let a user edit the title of an existing task.

**Business Rationale**

Staff need to correct or clarify task titles after creation.

**Settled Decisions**

- Everyone who can open the page can add, edit, complete, reopen, filter, and delete tasks.

**Acceptance Criteria**

1. When a user changes a task title and saves the change, the updated title appears in the shared list.
2. After the page is refreshed, the updated title remains visible.

---

### PRD-FR-003 — Complete and Reopen Task

- **Priority:** Must
- **Feature:** FEAT-001
- **Persona:** PERSONA-001

**Requirement**

The system shall let a user mark an open task done and mark a done task not done.

**Business Rationale**

Staff need to keep the shared list current as task work is completed or reopened.

**Settled Decisions**

- Everyone who can open the page can add, edit, complete, reopen, filter, and delete tasks.

**Acceptance Criteria**

1. When a user marks an open task done, the task status changes to done.
2. When a user marks a done task not done, the task status changes to open.
3. After the page is refreshed, the task status remains the last saved status.

---

### PRD-FR-004 — Delete Task

- **Priority:** Must
- **Feature:** FEAT-001
- **Persona:** PERSONA-001

**Requirement**

The system shall let a user delete a task from the shared list.

**Business Rationale**

Staff need to remove tasks that are no longer needed.

**Settled Decisions**

- Everyone who can open the page can add, edit, complete, reopen, filter, and delete tasks.

**Acceptance Criteria**

1. When a user deletes a task, the task no longer appears in the shared list.
2. After the page is refreshed, the deleted task remains absent from the shared list.

---

### PRD-FR-005 — Filter Tasks

- **Priority:** Must
- **Feature:** FEAT-001
- **Persona:** PERSONA-001

**Requirement**

The system shall let a user filter the shared list by all tasks, open tasks, or done tasks.

**Business Rationale**

Staff need to focus on the task subset relevant to their current work.

**Settled Decisions**

- Everyone who can open the page can add, edit, complete, reopen, filter, and delete tasks.

**Acceptance Criteria**

1. When the all filter is selected, open and done tasks are visible.
2. When the open filter is selected, only open tasks are visible.
3. When the done filter is selected, only done tasks are visible.

---

### PRD-FR-006 — Persist Tasks After Refresh

- **Priority:** Must
- **Feature:** FEAT-001
- **Persona:** PERSONA-001

**Requirement**

The system shall keep tasks and task status changes after a page refresh.

**Business Rationale**

Staff need the shared list to remain available after browser refreshes.

**Acceptance Criteria**

1. After a user adds a task and refreshes the page, the task remains visible.
2. After a user edits, completes, reopens, or deletes a task and refreshes the page, the latest saved state remains visible.

---

### PRD-FR-007 — No External Task-Management Interface

- **Priority:** Must
- **Feature:** FEAT-002
- **Persona:** PERSONA-001

**Requirement**

The system shall not provide an external interface for tools or scripts to manage tasks.

**Business Rationale**

The product is intended to be managed only through the office team page.

**Settled Decisions**

- The app will not provide an external interface for tools or scripts to manage tasks.

**Acceptance Criteria**

1. Product acceptance review finds no documented external task-management interface.
2. Product acceptance review finds no user-facing option for tools or scripts to create, read, update, or delete tasks outside the office team page.

---

### PRD-FR-008 — No Person-Level Export or Deletion

- **Priority:** Must
- **Feature:** FEAT-002
- **Persona:** PERSONA-001

**Requirement**

The system shall not provide person-level export or deletion features.

**Business Rationale**

The app stores no personal fields about staff or other people.

**Settled Decisions**

- No person-level export or deletion is needed because no personal fields are stored.

**Acceptance Criteria**

1. Product acceptance review finds no person-level export feature.
2. Product acceptance review finds no person-level deletion feature.

---

### PRD-FR-009 — No Personal Data Visibility

- **Priority:** Must
- **Feature:** FEAT-002
- **Persona:** PERSONA-001

**Requirement**

The system shall not store or display personal data fields to any role.

**Business Rationale**

The app is intended to avoid personal data in the shared todo list.

**Settled Decisions**

- No role should see personal data because the app must not store or display it.

**Acceptance Criteria**

1. Product acceptance review finds no role with access to personal-data fields.
2. Product acceptance review finds no personal-data fields in the user interface.

## 9. Non-Functional Requirements

### PRD-NFR-001 — Privacy Guardrails

- **Category:** Privacy
- **Priority:** Must

**Requirement**

The system shall avoid storing personal fields and shall instruct staff not to enter personal data in task titles.

**Settled Decisions**

- Task titles must not contain personal data, and the app will tell staff not to enter it.
- The app will not collect usage tracking information.
- The app will store no personal fields about staff or other people.

**Acceptance Criteria**

1. The task-entry interface displays an instruction telling staff not to enter personal data.
2. Schema review finds no fields for staff names, staff email addresses, creator identity, updater identity, or other personal fields.
3. Product acceptance review finds no usage tracking for page views, filter selections, or task actions.

## 10. User Journeys

### JOURNEY-001 — Manage Shared Tasks

1. A user opens the shared office team todo page.
2. The user adds a task using the task-title input that displays the hint `<task title>` when empty.
3. The user edits the task title, marks the task done, filters the list to done tasks, marks the task not done, and deletes the task.
4. The user refreshes the page.
5. The latest saved shared-list state remains visible after refresh.

**Related Requirements:** PRD-FR-001, PRD-FR-002, PRD-FR-003, PRD-FR-004, PRD-FR-005, PRD-FR-006, PRD-NFR-001

## 11. Feature Breakdown

### FEAT-001 — Shared Task List

- **Summary:** Provides the core shared todo list experience for adding, editing, completing, reopening, deleting, filtering, and persisting tasks.
- **Priority:** Must
- **Related Requirements:** PRD-FR-001, PRD-FR-002, PRD-FR-003, PRD-FR-004, PRD-FR-005, PRD-FR-006, PRD-NFR-001

### FEAT-002 — Minimal Access and Data Surface

- **Summary:** Keeps the product limited to the office team page, avoids external task-management interfaces, and avoids personal-data features.
- **Priority:** Must
- **Related Requirements:** PRD-FR-007, PRD-FR-008, PRD-FR-009, PRD-NFR-001

## 12. Constraints

- The app will not have sign-in or an identity provider.
- The app will have one shared list for one office team and will not serve multiple customer organizations.
- CON-001 — The application users are internal staff in the United States.
- CON-002 — The application stores data in the United States.
- CON-003 — The technology stack is React, FastAPI, and PostgreSQL.
- CON-004 — The app has no due dates and no reminders.

## 13. Risks

| ID | Risk | Impact | Likelihood | Mitigation |
|---|---|---|---|---|
| RISK-001 | Staff may accidentally enter personal data in task titles despite the product rule. | High | Medium | Display an instruction telling staff not to enter personal data in task titles. |
| RISK-002 | Without sign-in, any person who can open the page can change or delete tasks. | Medium | Medium | Keep the app limited to the intended internal office team page and make permissions clear in the product requirements. |

## 14. Open Questions

| ID | Question | Owner | Status | Decision/Due Date |
|---|---|---|---|---|
| OQ-001 | What baseline and target should be used for measuring staff completion of the core task-management flow? | Product owner | Open | TBD |
| OQ-002 | What is the target release for the simple shared todo list? | Product owner | Open | TBD |
| OQ-003 | What rollout approach should be used? | Product owner | Open | TBD |
| OQ-004 | Are any migration activities needed for existing task data? | Product owner | Open | TBD |
| OQ-005 | What training or support materials are needed for staff? | Product owner | Open | TBD |

## 15. Release and Rollout Considerations

- **Target Release:** TBD (OQ-002)
- **Rollout Approach:** TBD (OQ-003)
- **Migration Considerations:** TBD (OQ-004)
- **Training/Support Considerations:** TBD (OQ-005)

## 16. Definition of Product Success

The product is successful when:

- Staff can use the shared office todo list to add, edit, complete, reopen, delete, filter, and retain tasks after page refresh.
- The product stores no personal fields and provides the required instruction not to enter personal data in task titles.
- All Must-priority requirements are accepted.
- Required quality, security, and compliance outcomes are evidenced.