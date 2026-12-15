import { BookOpen } from 'lucide-react'

// Render bold text without inserting model-generated HTML.
function renderAnswer(text) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) => {
    if (index % 2 === 0) return part
    return <strong key={index}>{part.slice(2, -2)}</strong>
  })
}

export function ChatTurn({ turn }) {
  return <article className="mb-7">
    <p className="bubble">{turn.question}</p>
    <h3 className="flex gap-2 items-center my-4"><BookOpen size={18} className="accent"/>NoteWise</h3>
    <p className="whitespace-pre-wrap leading-7">
      {renderAnswer(turn.answer)}
    </p>
    {turn.sources.map((source, index) => <details key={index}>
      <summary>[{index + 1}] {source.file_name} · p. {source.page_number}</summary>{source.content}
    </details>)}
  </article>
}
