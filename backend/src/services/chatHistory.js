import { db } from '../database.js'

export const MAX_QUESTION_LENGTH = 4000
const CONTEXT_EXCERPT_LENGTH = 200

export async function loadChatHistory(baseId) {
  const { rows } = await db.query('SELECT base,chat,question,response FROM turns WHERE base=$1 ORDER BY id', [baseId])
  return rows.map(({ response, ...turn }) => ({ ...turn, ...JSON.parse(response) }))
}

export async function buildSearchQuestion(baseId, chatId, question) {
  // Use only the last two questions from this chat. Old answers may cite removed files.
  const { rows: previousQuestions } = await db.query(`
    SELECT question FROM turns
    WHERE base=$1 AND chat=$2
    ORDER BY id DESC LIMIT 2
  `, [baseId, chatId])

  if (!previousQuestions.length) return question

  const excerpts = previousQuestions.reverse().map(row => row.question.slice(0, CONTEXT_EXCERPT_LENGTH))
  const context = 'Earlier questions for context only:\n' + excerpts.join('\n')
  const prompt = context + '\nAnswer only the current question:\n' + question

  // Always keep the full current question.
  return prompt.length <= MAX_QUESTION_LENGTH ? prompt : question
}

export async function saveChatTurn(baseId, chatId, question, answer) {
  await db.query('INSERT INTO turns (base, chat, question, response) VALUES ($1,$2,$3,$4)',
    [baseId, chatId, question, JSON.stringify(answer)])
}
