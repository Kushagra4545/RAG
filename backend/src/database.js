import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import pg from 'pg'

const envFile = resolve(import.meta.dirname, '../../.env')
if (existsSync(envFile)) process.loadEnvFile(envFile)
if (!process.env.DATABASE_URL) throw Error('DATABASE_URL is required')

export const db = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  enableChannelBinding: true,
})

await db.query(`
  CREATE TABLE IF NOT EXISTS users (
    email TEXT PRIMARY KEY,
    salt TEXT,
    hash BYTEA,
    google_id TEXT UNIQUE
  );
  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL REFERENCES users(email) ON DELETE CASCADE,
    expires BIGINT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS bases (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL REFERENCES users(email) ON DELETE CASCADE,
    name TEXT NOT NULL,
    documents INTEGER DEFAULT 0,
    creation_order BIGINT GENERATED ALWAYS AS IDENTITY
  );
  CREATE TABLE IF NOT EXISTS turns (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    base TEXT NOT NULL REFERENCES bases(id) ON DELETE CASCADE,
    chat TEXT NOT NULL,
    question TEXT NOT NULL,
    response TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS turns_base_id ON turns(base, id);
`)
