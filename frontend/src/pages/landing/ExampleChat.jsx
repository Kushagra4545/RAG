import { ArrowUp, BookOpen, ChevronRight, Files, FileText } from 'lucide-react'
import { ChatTurn } from '../../components/ChatTurn'

const exampleTurn = {
  question: 'What are the four conditions for a deadlock?',
  answer: 'A deadlock requires all four conditions at once — mutual exclusion, hold and wait, no preemption, and circular wait.',
  sources: [{
    file_name: 'Deadlocks.pdf',
    page_number: 4,
    content: 'Deadlock requires mutual exclusion, hold and wait, no preemption, and circular wait. Preventing any one of these conditions prevents deadlock.',
  }],
}

export function ExampleChat() {
  return <section className="preview panel text-left" aria-label="Example conversation">
    <div className="preview-bar flex items-center gap-3">
      <BookOpen size={17}/> Operating Systems <ChevronRight size={14}/><span className="muted">Example chat</span>
    </div>
    <div className="flex">
      <aside className="hidden sm:block w-[29%] p-6 border-r">
        <h3 className="mb-5 flex items-center gap-2"><Files size={18}/> Documents</h3>
        {['Lecture notes.pdf', 'Deadlocks.pdf', 'Revision.txt'].map(name =>
          <div className={'sidebar-item ' + (name === exampleTurn.sources[0].file_name ? 'selected' : '')} key={name}>
            <FileText size={16}/>{name}
          </div>)}
      </aside>
      <div className="grow min-w-0 p-5 sm:p-8">
        <ChatTurn turn={exampleTurn}/>
        <a href="#signup" className="composer muted">Ask about your notes…<span className="tile small ml-auto"><ArrowUp size={17}/></span></a>
      </div>
    </div>
  </section>
}
