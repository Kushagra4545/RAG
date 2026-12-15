import { ArrowRight, ChevronRight } from 'lucide-react'
import { ExampleChat } from './ExampleChat'

const steps = [
  ['Create a knowledge base', 'Sign in and open your dashboard. Enter a course name like “Operating Systems” and select Create.'],
  ['Upload your notes', 'Under Documents, drop in a file or click “browse” to choose one. Wait until the file is marked “Ready.”'],
  ['Ask a question', 'In Chat, try “What causes a deadlock?” and press Enter. Follow up with “How can I prevent one?” in the same chat.'],
  ['Check the answer', 'Select a numbered citation to read the passage and see its page number. Try opening Deadlocks.pdf in the example above.'],
]

const specifications = [
  ['File formats', 'PDF and UTF-8 text files (.txt), up to 25 MB each. Scanned PDFs require English text recognition (OCR) on the server.'],
  ['Document search', 'NoteWise searches only the current knowledge base. It matches both keywords and meaning, then ranks the most relevant passages first.'],
  ['Answers and citations', 'Groq receives your question and selected passages to generate an answer. Each citation shows the file, page and original text.'],
  ['Follow-up questions', 'Each question can be up to 4,000 characters long. NoteWise can use the first 200 characters of each of your last two questions for context.'],
  ['Chat history', 'Reopen a saved conversation from the chat list or the History tab on mobile. Select New chat to start fresh with the same documents.'],
  ['Document removal', 'Removing a file excludes it from future searches. Previous answers and cited passages stay in your saved chats.'],
]

export function Landing() {
  return <main className="landing text-center">
    <section className="hero">
      <h1>NoteWise</h1>
      <h2>Ask questions about your notes.</h2>
      <p className="muted mt-2 text-lg sm:text-xl">Check each answer against the original passage.</p>
      <div className="flex justify-center gap-3 mt-8">
        <a className="primary" href="#signup">Get started <ArrowRight size={18}/></a>
        <a className="secondary" href="#how">How it works <ChevronRight size={17}/></a>
      </div>
    </section>
    <ExampleChat/>
    <section id="how" className="max-w-[966px] mx-auto pt-16 sm:pt-24 text-left">
      <h2>How to use NoteWise</h2>
      <ol className="grid md:grid-cols-2 gap-x-14 gap-y-8 mt-8">
        {steps.map(([title, description], index) =>
          <li key={title} className="flex items-baseline gap-4 border-t pt-5">
            <span aria-hidden="true" className="accent text-sm font-semibold">0{index + 1}</span>
            <div>
              <h3 className="text-lg">{title}</h3>
              <p className="muted mt-2 leading-relaxed">{description}</p>
            </div>
          </li>)}
      </ol>
    </section>
    <section id="specs" className="max-w-[966px] mx-auto py-16 sm:py-24 text-left">
      <h2>Specs</h2>
      <p className="muted max-w-2xl mt-3 leading-relaxed">
        NoteWise finds passages in your notes before generating an answer.
        This approach is called retrieval-augmented generation (RAG).
      </p>
      <dl className="my-8 border-b">
        {specifications.map(([label, description]) =>
          <div key={label} className="grid sm:grid-cols-[30%_1fr] gap-2 sm:gap-6 border-t py-5">
            <dt className="font-semibold">{label}</dt>
            <dd className="muted leading-relaxed">{description}</dd>
          </div>)}
      </dl>
      <a href="#signup" className="primary">Get started <ArrowRight size={18}/></a>
    </section>
  </main>
}
