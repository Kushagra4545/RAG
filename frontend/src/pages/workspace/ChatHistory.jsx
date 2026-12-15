import { MessageCircle, Plus } from 'lucide-react'

export function ChatHistory({ tab, turns, activeChatId, isBusy, openChat }) {
  // Newest chats come first. Earlier questions overwrite the title without changing the order.
  const titlesByChat = new Map()
  for (const turn of turns.toReversed()) {
    titlesByChat.set(turn.chat, turn.question)
  }

  return <aside className={'panel overflow-auto p-4 ' + (tab === 'History' ? '' : 'hidden lg:block')}>
    <button className="secondary w-full mb-5" disabled={isBusy} onClick={() => openChat(crypto.randomUUID())}>
      <Plus size={18}/>New chat
    </button>
    {!titlesByChat.size && <p className="muted text-center text-sm">No conversations yet.</p>}
    {[...titlesByChat].map(([chatId, title]) =>
      <button key={chatId} disabled={isBusy} onClick={() => openChat(chatId)}
      className={'sidebar-item w-full ' + (chatId === activeChatId ? 'selected' : '')}>
        <MessageCircle size={16}/>
        <span className="truncate">{title}</span>
      </button>)}
  </aside>
}
