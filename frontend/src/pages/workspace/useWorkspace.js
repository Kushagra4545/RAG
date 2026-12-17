import { useEffect, useState } from 'react'
import { requestApi } from '../../services/api'

export const MAX_UPLOAD_MB = 25

export function useWorkspace(baseId) {
  const basePath = '/bases/' + baseId
  const documentsPath = basePath + '/documents'
  const [baseName, setBaseName] = useState('')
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
      setBaseName(base.name)
      setTurns(base.turns)
      // Turns arrive in chronological order. Resume the most recent chat.
      if (base.turns.length) setActiveChatId(base.turns.at(-1).chat)
      setDocuments(await requestApi(documentsPath))
    })
  }, [basePath, documentsPath])

  function uploadDocument(file) {
    if (!file || pendingAction) return
    if (file.size > MAX_UPLOAD_MB * 1024 ** 2 || !/\.(pdf|txt)$/i.test(file.name)) {
      setError(`Choose a PDF or TXT file up to ${MAX_UPLOAD_MB} MB.`)
      return
    }
    const uploadData = new FormData()
    uploadData.append('file', file)
    return runAction('upload', async () => {
      setDocuments(await requestApi(documentsPath, 'POST', uploadData))
    })
  }

  function removeDocument(documentId) {
    return runAction('remove', async () => {
      setDocuments(await requestApi(documentsPath + '/' + documentId, 'DELETE'))
    })
  }

  function sendQuestion(question) {
    return runAction('ask', async () => {
      const chatTurn = { question, chat: activeChatId }
      const answer = await requestApi(basePath + '/ask', 'POST', chatTurn)
      setTurns(previous => [...previous, { ...chatTurn, ...answer }])
    })
  }

  return {
    baseName, documents, turns, activeChatId, setActiveChatId,
    pendingAction, error, uploadDocument, removeDocument, sendQuestion,
  }
}
