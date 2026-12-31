<!-- sha256:bd7d322f635a8fcbbb631850a5ae01986dce56dcc22fe7ee3b8d35a32b954554 -->

## Navigation
- menu: Shared task list

## Screen: Office todo board · All (`shared-task-list--all`)
- heading: Office todo board
- heading: Create a shared task
- heading: All tasks
- field: Task title (text, required)
- action: Add task
- action: Edit
- action: Delete
- statuses: Do not enter personal data in task titles, Open, Done
- dialogs: edit-task, delete-task

## Screen: Office todo board · Open (`shared-task-list--open`)
- heading: Office todo board
- heading: Create a shared task
- heading: Open tasks
- field: Task title (text, required)
- action: Add task
- action: Mark done
- action: Edit
- action: Delete
- statuses: Do not enter personal data in task titles, Open
- dialogs: edit-task, delete-task

## Screen: Office todo board · Done (`shared-task-list--done`)
- heading: Office todo board
- heading: Create a shared task
- heading: Done tasks
- field: Task title (text, required)
- action: Add task
- action: Mark not done
- action: Edit
- action: Delete
- statuses: Do not enter personal data in task titles, Done
- dialogs: edit-task, delete-task

## Dialog: Edit task title (`edit-task`)
- screen: shared-task-list
- heading: Edit task title
- field: Task title (text, required)
- action: ×
- action: Cancel
- action: Save changes
- footer: Cancel, Save changes

## Dialog: Delete task (`delete-task`)
- screen: shared-task-list
- heading: Delete this task?
- action: ×
- action: Cancel
- action: Delete task
- footer: Cancel, Delete task

## Formats
- date: "2026-01-04" -> Jan 4, 2026
- date: "2027-01-04" -> Jan 4, 2027
- dateTime: 1799055000000 -> Jan 4, 2027, 9:30 AM UTC
- period: [2027, 1] -> Q1 2027

## Prototype only, never build
- theme-toggle: Switches between light and dark themes for stakeholder review
- browser-storage: Uses browser storage to demonstrate task persistence after page refresh in the prototype
