import { db } from '../database.js'

export const MAX_QUESTION_LENGTH = 4000
const CONTEXT_EXCERPT_LENGTH = 200

export function loadChatHistory(baseId) {
  const rows = db.prepare('SELECT * FROM turns WHERE base=? ORDER BY rowid').all(baseId)
  return rows.map(({ response, ...turn }) => ({ ...turn, ...JSON.parse(response) }))
}

export function buildSearchQuestion(baseId, chatId, question) {
  // Use only the last two questions from this chat. Old answers may cite removed files.
  const previousQuestions = db.prepare(`
    SELECT question FROM turns
    WHERE base=? AND chat=?
    ORDER BY rowid DESC LIMIT 2
  `).all(baseId, chatId)

  if (!previousQuestions.length) return question

  const excerpts = previousQuestions.reverse().map(row => row.question.slice(0, CONTEXT_EXCERPT_LENGTH))
  const context = 'Earlier questions for context only:\n' + excerpts.join('\n')
  const prompt = context + '\nAnswer only the current question:\n' + question

  // Always keep the full current question.
  return prompt.length <= MAX_QUESTION_LENGTH ? prompt : question
}

export function saveChatTurn(baseId, chatId, question, answer) {
  db.prepare('INSERT INTO turns (base, chat, question, response) VALUES (?, ?, ?, ?)')
    .run(baseId, chatId, question, JSON.stringify(answer))
}
