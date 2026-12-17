import { buildSearchQuestion, MAX_QUESTION_LENGTH, saveChatTurn } from '../services/chatHistory.js'
import { requestRagEngine } from '../services/ragEngine.js'

export async function answerQuestion(req, res) {
  const { question, chat: chatId } = req.body || {}
  const validQuestion = typeof question === 'string' && question.trim() && question.length <= MAX_QUESTION_LENGTH
  const validChatId = typeof chatId === 'string' && chatId.trim() && chatId.length <= 64
  if (!validQuestion || !validChatId) {
    return res.status(400).json({ error: 'Invalid question or chat.' })
  }

  const baseId = req.base.id
  const searchQuestion = await buildSearchQuestion(baseId, chatId, question)
  const answer = await requestRagEngine(baseId, 'ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question: searchQuestion }),
  })

  await saveChatTurn(baseId, chatId, question, answer)
  res.json(answer)
}
