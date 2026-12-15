import { buildSearchQuestion, saveChatTurn } from '../services/chatHistory.js'
import { requestRagEngine } from '../services/ragEngine.js'

export async function answerQuestion(req, res) {
  const { question, chat } = req.body || {}
  const validQuestion = typeof question === 'string' && question.trim() && question.length <= 4000
  const validChat = typeof chat === 'string' && chat.trim() && chat.length <= 64
  if (!validQuestion || !validChat) {
    return res.status(400).json({ error: 'Invalid question or chat.' })
  }

  const baseId = req.base.id
  const searchQuestion = buildSearchQuestion(baseId, chat, question)
  const answer = await requestRagEngine(baseId, 'ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question: searchQuestion }),
  })

  saveChatTurn(baseId, chat, question, answer)
  res.json(answer)
}
