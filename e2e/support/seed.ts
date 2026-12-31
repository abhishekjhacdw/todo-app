import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const e2eRoot = path.resolve(__dirname, '..')
const seedPath = path.join(e2eRoot, 'fixtures/feat-001-shared-task-list.seed.json')
const dbPath = path.join(e2eRoot, '.tmp/tasks.sqlite3')

type SeedTask = {
  id: number
  title: string
  is_done: boolean
  created_at: string
  updated_at: string
}

type ScenarioSeed = {
  taskTitles?: string[]
}

type SeedFile = {
  tasks: SeedTask[]
  scenarios: Record<string, ScenarioSeed>
}

export function readSeed(): SeedFile {
  return JSON.parse(fs.readFileSync(seedPath, 'utf8')) as SeedFile
}

export function scenarioTitles(facId: string): string[] {
  return readSeed().scenarios[facId]?.taskTitles ?? []
}

export function resetDatabaseForScenario(facId: string, titlesToSeed?: string[]): void {
  const seed = readSeed()
  const scenario = seed.scenarios[facId]
  if (!scenario) {
    throw new Error(`No seed scenario found for ${facId}`)
  }

  const selectedTitles = new Set(titlesToSeed ?? scenario.taskTitles ?? [])
  const records = seed.tasks.filter((task) => selectedTitles.has(task.title))
  resetDatabase(records)
}

export function resetDatabase(records: SeedTask[]): void {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true })

  const script = `
import json
import sqlite3
import sys

db_path = sys.argv[1]
records = json.loads(sys.argv[2])
connection = sqlite3.connect(db_path)
try:
    connection.execute("""
        CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER NOT NULL PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            is_done BOOLEAN NOT NULL,
            created_at DATETIME NOT NULL,
            updated_at DATETIME NOT NULL
        )
    """)
    connection.execute("DELETE FROM tasks")
    for record in records:
        connection.execute(
            "INSERT INTO tasks (id, title, is_done, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
            (
                record["id"],
                record["title"],
                1 if record["is_done"] else 0,
                record["created_at"],
                record["updated_at"],
            ),
        )
    connection.commit()
finally:
    connection.close()
`
  const result = spawnSync('python', ['-c', script, dbPath, JSON.stringify(records)], {
    encoding: 'utf8',
  })
  if (result.status !== 0) {
    throw new Error(result.stderr || result.stdout || 'Could not seed SQLite database')
  }
}
