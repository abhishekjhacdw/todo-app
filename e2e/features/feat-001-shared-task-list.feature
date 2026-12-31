Feature: FEAT-001 Shared Task List
  Office staff with the user role manage a shared office task board.

  Background:
    Given a signed-in user with the user role opens Office todo board

  @FEAT-001 @FAC-001
  Scenario: Add an open shared task from an empty title field
    Given the user sees Create a shared task
    And the Task title field is empty and shows the hint <task title>
    When the user enters Restock reception visitor badges
    And the user chooses Add task
    Then Restock reception visitor badges appears in the shared list
    And Restock reception visitor badges is shown as Open

  @FEAT-001 @FAC-002
  Scenario: Edit a task title and keep it after refresh
    Given the open facilities task Replace lobby light bulbs is in the shared list
    When the user chooses Edit for Replace lobby light bulbs
    Then the user sees the Edit task title dialog
    When the user changes Task title to Replace lobby light bulbs before Friday
    And the user chooses Save changes
    Then Replace lobby light bulbs before Friday appears in the shared list
    When the user refreshes the page
    Then Replace lobby light bulbs before Friday remains visible in the shared list

  @FEAT-001 @FAC-003
  Scenario: Change open and done task statuses and keep the saved status after refresh
    Given the open facilities task Check conference room displays is in the shared list
    And the done supply task File printer paper order is in the shared list
    When the user chooses Mark done for Check conference room displays
    Then Check conference room displays is shown as Done
    When the user chooses Mark not done for File printer paper order
    Then File printer paper order is shown as Open
    When the user refreshes the page
    Then Check conference room displays remains shown as Done
    And File printer paper order remains shown as Open

  @FEAT-001 @FAC-004
  Scenario: Delete a task and keep it absent after refresh
    Given the open facilities task Replace lobby light bulbs is in the shared list
    When the user chooses Delete for Replace lobby light bulbs
    Then the user sees the Delete this task? dialog
    When the user chooses Delete task
    Then Replace lobby light bulbs is absent from the shared list
    When the user refreshes the page
    Then Replace lobby light bulbs remains absent from the shared list

  @FEAT-001 @FAC-005
  Scenario: Filter tasks by all, open, and done status
    Given the open facilities task Replace lobby light bulbs is in the shared list
    And the open facilities task Check conference room displays is in the shared list
    And the done supply task File printer paper order is in the shared list
    And the done supply task Archive vendor invoices is in the shared list
    When the user switches to All tasks
    Then Replace lobby light bulbs and Check conference room displays are visible
    And File printer paper order and Archive vendor invoices are visible
    When the user switches to Open tasks
    Then Replace lobby light bulbs and Check conference room displays are visible
    And File printer paper order and Archive vendor invoices are hidden
    When the user switches to Done tasks
    Then File printer paper order and Archive vendor invoices are visible
    And Replace lobby light bulbs and Check conference room displays are hidden
