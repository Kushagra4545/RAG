import { useEffect, useState } from 'react'
import { requestApi } from '../../services/api'

export function useWorkspace(baseId) {
  const basePath = '/bases/' + baseId
  const documentsPath = basePath + '/documents'
  const [name, setName] = useState('')
  const [documents, setDocuments] = useState([])
  const [turns, setTurns] = useState([])
  const [activeChatId, setActiveChatId] = useState(() => crypto.randomUUID())
  const [pendingAction, setPendingAction] = useState('load')
  const [error, setError] = useState('')

  async function runAction(action, request) {
    setError('')
    setPendingAction(action)
    try {
      await request()
      return true
    } catch (err) {
      setError(err.message)
      return false
    } finally {
      setPendingAction(null)
    }
  }

  useEffect(() => {
    runAction('load', async () => {
      const base = await requestApi(basePath)
      setName(base.name)
      setTurns(base.turns)
      // Turns arrive in chronological order. Resume the most recent chat.
      if (base.turns.length) setActiveChatId(base.turns.at(-1).chat)
      setDocuments(await requestApi(documentsPath))
    })
  }, [basePath, documentsPath])

  function uploadDocument(file) {
    if (!file || pendingAction) return
    if (file.size > 25 * 1024 ** 2 || !/\.(pdf|txt)$/i.test(file.name)) {
      setError('Choose a PDF or TXT file up to 25 MB.')
      return
    }
    const form = new FormData()
    form.append('file', file)
    return runAction('upload', async () => {
      setDocuments(await requestApi(documentsPath, 'POST', form))
    })
  }

  function removeDocument(documentId) {
    return runAction('remove', async () => {
      setDocuments(await requestApi(documentsPath + '/' + documentId, 'DELETE'))
    })
  }

  function sendQuestion(question) {
    return runAction('ask', async () => {
      const request = { question, chat: activeChatId }
      const answer = await requestApi(basePath + '/ask', 'POST', request)
      setTurns(previous => [...previous, { ...request, ...answer }])
    })
  }

  return {
    name, documents, turns, activeChatId, setActiveChatId,
    pendingAction, error, uploadDocument, removeDocument, sendQuestion,
  }
}
