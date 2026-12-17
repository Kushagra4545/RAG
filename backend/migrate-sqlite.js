import { DatabaseSync } from 'node:sqlite'
import { resolve } from 'node:path'
import { db } from './src/database.js'

const source = new DatabaseSync(process.env.APP_DB || resolve(import.meta.dirname, 'app.db'), { readOnly: true })
const tables = {
  users: 'email, salt, hash, google_id',
  sessions: 'id, email, expires',
  bases: 'id, email, name, documents',
  turns: 'base, chat, question, response',
}

const client = await db.connect()
try {
  source.exec('BEGIN')
  await client.query('BEGIN')
  await client.query('LOCK TABLE users, sessions, bases, turns IN EXCLUSIVE MODE')
  for (const [table, columns] of Object.entries(tables)) {
    const existing = await client.query(`SELECT 1 FROM ${table} LIMIT 1`)
    if (existing.rowCount) throw Error(`Migration requires an empty target. ${table} contains data.`)
    const rows = source.prepare(`SELECT ${columns} FROM ${table} ORDER BY rowid`).all()
    const params = columns.split(',').map((_, i) => '$' + (i + 1)).join(', ')
    for (const row of rows) {
      await client.query(`INSERT INTO ${table} (${columns}) VALUES (${params})`, Object.values(row))
    }
    const { rows: [result] } = await client.query(`SELECT count(*)::int AS count FROM ${table}`)
    if (result.count !== rows.length) throw Error(`Count mismatch for ${table}`)
    console.log(table, result.count)
  }
  await client.query('COMMIT')
} catch (error) {
  await client.query('ROLLBACK')
  throw error
} finally {
  source.close()
  client.release()
  await db.end()
}
