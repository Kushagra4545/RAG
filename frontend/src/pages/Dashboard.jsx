import { useEffect, useState } from 'react'
import { ArrowRight, BookOpen, Files, Layers, MessageCircle, MessagesSquare, Plus } from 'lucide-react'
import { requestApi } from '../services/api'

export function Dashboard({ email }) {
  const [bases, setBases] = useState([])
  const [error, setError] = useState('')
  const [name, setName] = useState('')

  useEffect(() => {
    requestApi('/bases').then(setBases).catch(err => setError(err.message))
  }, [])

  async function createKnowledgeBase(event) {
    event.preventDefault()
    try {
      const base = await requestApi('/bases', 'POST', { name })
      location.hash = 'base/' + base.id
    } catch (err) { setError(err.message) }
  }

  const recentBase = bases[0]

  return <main className="container py-12">
    <h1>Welcome back, <span className="accent">{email.split('@')[0]}</span></h1>
    <p className="muted mt-2">Pick up where you left off or start a new course.</p>
    <DashboardStats bases={bases}/>
    {recentBase?.latest && <a className="panel flex gap-3 items-center mb-10 p-5" href={'#base/' + recentBase.id}>
      <MessageCircle size={19}/>Resume chat
      <span className="muted truncate">{recentBase.name}</span>
      <ArrowRight className="ml-auto"/>
    </a>}
    <h2 className="font-semibold text-2xl">Your knowledge bases</h2>
    <form onSubmit={createKnowledgeBase} className="panel p-4 my-5 flex gap-3 flex-wrap">
      <input className="flex-1 min-w-40" aria-label="Knowledge base name" placeholder="New knowledge base name (e.g. Data Structures)" maxLength={80} value={name} onChange={e => setName(e.target.value)}/>
      <button disabled={!name.trim()} className="primary"><Plus size={18}/>Create</button>
    </form>
    {error && <p role="alert">{error}</p>}
    {bases.map(base => <a key={base.id} href={'#base/' + base.id} className="panel flex items-center p-5 gap-4 mb-3">
      <BookOpen/>
      <div>
        <h3>{base.name}</h3>
        <p className="muted text-sm">
          {base.documents} {base.documents === 1 ? 'document' : 'documents'} · {base.chats} {base.chats === 1 ? 'chat' : 'chats'}
        </p>
      </div>
      <span className="ml-auto flex gap-2">Open <ArrowRight size={20}/></span>
    </a>)}
  </main>
}

function DashboardStats({ bases }) {
  function sumAcrossBases(field) {
    return bases.reduce((sum, base) => sum + base[field], 0)
  }

  const stats = [
    [Layers, bases.length, 'Knowledge bases'],
    [MessageCircle, sumAcrossBases('questions'), 'Questions asked'],
    [MessagesSquare, sumAcrossBases('chats'), 'Chats'],
    [Files, sumAcrossBases('documents'), 'Documents'],
  ]

  return <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 my-9">
    {stats.map(([Icon, count, label]) =>
      <div className="panel sm:flex items-center gap-4 p-5" key={label}>
        <span className="tile"><Icon/></span>
        <div>
          <strong className="text-2xl">{count}</strong>
          <p className="muted text-sm">{label}</p>
        </div>
      </div>)}
  </div>
}
