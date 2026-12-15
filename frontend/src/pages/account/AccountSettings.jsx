import { useState } from 'react'
import { ArrowLeft, Files, MessagesSquare, UserRoundX } from 'lucide-react'
import { DeleteConfirmation } from '../../components/DeleteConfirmation'

const actions = [
  {
    path: '/account/history',
    icon: MessagesSquare,
    title: 'Delete chat history',
    description: 'Remove all questions, answers and saved citations across your knowledge bases. Your documents stay available.',
    success: 'Your chat history has been deleted.',
  },
  {
    path: '/account/documents',
    icon: Files,
    title: 'Delete all documents',
    description: 'Remove all uploaded files from every knowledge base. Saved chats will still contain answers and quoted passages.',
    success: 'All documents have been deleted.',
  },
  {
    path: '/account',
    deletesAccount: true,
    icon: UserRoundX,
    title: 'Delete account',
    description: 'Permanently delete your NoteWise account, knowledge bases, documents and chats. You’ll be signed out on all devices.',
  },
]

export function AccountSettings({ email, onAccountDeleted }) {
  const [selectedAction, setSelectedAction] = useState(null)
  const [message, setMessage] = useState('')

  function handleDeletion() {
    if (selectedAction.deletesAccount) return onAccountDeleted()
    setMessage(selectedAction.success)
    setSelectedAction(null)
  }

  return <main className="mx-auto w-[92%] max-w-3xl py-10">
    <a className="muted inline-flex items-center gap-2 text-sm" href="#dashboard">
      <ArrowLeft size={16}/>Dashboard
    </a>
    <h1 className="mt-6 text-3xl font-bold tracking-tight">Account settings</h1>
    <p className="muted mt-2">{email}</p>
    <h2 className="mt-10 mb-4 text-xl font-semibold">Manage your data</h2>
    {message && <p role="status" className="accent mb-4">{message}</p>}
    <div className="panel">
      {actions.map(action => (
        <section className="flex gap-4 p-5 sm:p-6 border-b last:border-b-0" key={action.path}>
          <action.icon className="muted mt-1" size={21}/>
          <div className="flex flex-col sm:flex-row gap-4 sm:items-center w-full">
            <div className="grow">
              <h3>{action.title}</h3>
              <p className="muted text-sm leading-relaxed mt-1">{action.description}</p>
            </div>
            <button className="danger-button" onClick={() => {
              setMessage('')
              setSelectedAction(action)
            }}>{action.title}</button>
          </div>
        </section>
      ))}
    </div>
    {selectedAction && <DeleteConfirmation action={selectedAction} email={email}
      onCancel={() => setSelectedAction(null)} onDeleted={handleDeletion}/>}
  </main>
}
