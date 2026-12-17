import { useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { ChatHistory } from './ChatHistory'
import { ChatPanel } from './ChatPanel'
import { DocumentsPanel } from './DocumentsPanel'
import { useWorkspace } from './useWorkspace'

const statusMessages = {
  load: 'Loading…',
  upload: 'Indexing document…',
  remove: 'Removing…',
}

export function Workspace({ baseId }) {
  const [activeTab, setActiveTab] = useState('Chat')
  const {
    baseName, documents, turns, activeChatId, setActiveChatId,
    pendingAction, error, uploadDocument, removeDocument, sendQuestion,
  } = useWorkspace(baseId)

  const isBusy = Boolean(pendingAction)
  const statusMessage = statusMessages[pendingAction]
  const activeChatTurns = turns.filter(turn => turn.chat === activeChatId)

  function openChat(chatId) {
    setActiveChatId(chatId)
    setActiveTab('Chat')
  }

  async function uploadAndOpenChat(file) {
    if (await uploadDocument(file)) setActiveTab('Chat')
  }

  return <main className="work mx-auto px-4 sm:px-6">
    <div className="flex gap-3 items-center py-5 text-sm">
      <a className="muted flex gap-2 items-center" href="#dashboard"><ArrowLeft size={16}/> Dashboard</a>
      / <strong className="truncate">{baseName}</strong>
    </div>
    <div className="flex lg:hidden justify-around mb-4">
      {['Documents', 'History', 'Chat'].map(label =>
        <button key={label} className={activeTab === label ? 'accent' : ''} onClick={() => setActiveTab(label)}>
          {label}
        </button>)}
    </div>
    {error && <p role="alert">{error}</p>}
    {statusMessage && <p role="status" className="accent mb-3">{statusMessage}</p>}
    <div className="panes">
      <DocumentsPanel isActive={activeTab === 'Documents'} documents={documents} isBusy={isBusy}
        uploadDocument={uploadAndOpenChat} removeDocument={removeDocument}/>
      <ChatHistory isActive={activeTab === 'History'} turns={turns} activeChatId={activeChatId} isBusy={isBusy} openChat={openChat}/>
      <ChatPanel key={activeChatId} isActive={activeTab === 'Chat'} showDocuments={() => setActiveTab('Documents')} turns={activeChatTurns}
        hasDocuments={documents.length > 0} isBusy={isBusy}
        isSending={pendingAction === 'ask'} sendQuestion={sendQuestion}/>
    </div>
  </main>
}
