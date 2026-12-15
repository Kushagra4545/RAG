import { db } from '../database.js'

export function loadChatHistory(baseId) {
  const rows = db.prepare('SELECT * FROM turns WHERE base=? ORDER BY rowid').all(baseId)
  return rows.map(({ response, ...turn }) => ({ ...turn, ...JSON.parse(response) }))
}

export function buildSearchQuestion(baseId, chatId, question) {
  // Use only the last two questions from this chat. Old answers may cite removed files.
  const previous = db.prepare(`
    SELECT question FROM turns
    WHERE base=? AND chat=?
    ORDER BY rowid DESC LIMIT 2
  `).all(baseId, chatId)

  if (!previous.length) return question

  const topics = previous.reverse().map(row => row.question.slice(0, 200))
  const context = 'Earlier questions for context only:\n' + topics.join('\n')
  const prompt = context + '\nAnswer only the current question:\n' + question

  // The API accepts up to 4,000 characters. Always keep the full current question.
  return prompt.length <= 4000 ? prompt : question
}

export function saveChatTurn(baseId, chatId, question, answer) {
  db.prepare('INSERT INTO turns (base, chat, question, response) VALUES (?, ?, ?, ?)')
    .run(baseId, chatId, question, JSON.stringify(answer))
}
