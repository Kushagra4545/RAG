import { useEffect, useRef, useState } from 'react'
import { ArrowUp, MessageCircle } from 'lucide-react'
import { ChatTurn } from '../../components/ChatTurn'

export function ChatPanel({ isActive, showDocuments, turns, hasDocuments, isBusy, isSending, sendQuestion }) {
  const [question, setQuestion] = useState('')
  const messageListRef = useRef(null)
  const questionInputRef = useRef(null)
  const trimmedQuestion = question.trim()
  const canAsk = hasDocuments && !isBusy && Boolean(trimmedQuestion)

  useEffect(() => {
    messageListRef.current.scrollTop = messageListRef.current.scrollHeight
  }, [turns.length, isSending, isActive])

  useEffect(() => {
    if (isActive && hasDocuments && !isBusy) questionInputRef.current.focus()
  }, [isActive, hasDocuments, isBusy])

  async function submitQuestion(event) {
    event.preventDefault()
    if (!canAsk) return
    // Keep the draft available for retry if the request fails.
    if (await sendQuestion(trimmedQuestion)) setQuestion('')
  }

  return <section className={'panel flex-col min-w-0 ' + (isActive ? 'flex' : 'hidden lg:flex')}>
    <h3 className="p-5 border-b">Chat</h3>
    <div ref={messageListRef} className="grow overflow-auto flex flex-col p-5">
      {!turns.length && !isSending && <div className="m-auto text-center max-w-sm">
        <span className="tile mx-auto"><MessageCircle size={26}/></span>
        <h2 className="text-2xl font-semibold mt-5">Ask a question</h2>
        <p className="muted mt-2">{hasDocuments
          ? 'Ask about your documents and open the sources to check each answer.'
          : 'Add a PDF or text file to start chatting.'}</p>
        {!hasDocuments && <button className="lg:hidden accent mt-4" onClick={showDocuments}>Add a document</button>}
      </div>}
      {turns.map((turn, index) => <ChatTurn key={index} turn={turn}/>)}
      {isSending && <div>
        <p className="bubble">{trimmedQuestion}</p>
        <p role="status" className="accent mt-4">Searching your documents…</p>
      </div>}
    </div>
    <form onSubmit={submitQuestion} className="p-4 border-t">
      <div className="composer">
        <input ref={questionInputRef} aria-label="Question" placeholder="Ask about your notes…"
          disabled={!hasDocuments || isBusy} maxLength={4000}
          value={isSending ? '' : question} onChange={event => setQuestion(event.target.value)}/>
        <button className="tile small" aria-label="Send" disabled={!canAsk}><ArrowUp size={18}/></button>
      </div>
      <p className="muted text-xs mt-2 text-center">Questions and relevant excerpts are sent to Groq.</p>
    </form>
  </section>
}
