import { DatabaseSync } from 'node:sqlite'
import { resolve } from 'node:path'

export const db = new DatabaseSync(process.env.APP_DB || resolve(import.meta.dirname, '../app.db'))
db.exec(`
  CREATE TABLE IF NOT EXISTS users(
    email TEXT PRIMARY KEY, 
    salt TEXT, 
    hash BLOB
  );
  CREATE TABLE IF NOT EXISTS sessions(
    id TEXT PRIMARY KEY, 
    email TEXT, 
    expires INTEGER
  );
  CREATE TABLE IF NOT EXISTS bases(
    id TEXT PRIMARY KEY, 
    email TEXT, 
    name TEXT, 
    documents INTEGER DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS turns(
    base TEXT, 
    chat TEXT, 
    question TEXT, 
    response TEXT
  );
`)

// Existing installations already have a users table with password accounts.
if (!db.prepare('PRAGMA table_info(users)').all().some(column => column.name === 'google_id')) {
  db.exec('ALTER TABLE users ADD COLUMN google_id TEXT')
}
db.exec('CREATE UNIQUE INDEX IF NOT EXISTS users_google_id ON users(google_id)')
