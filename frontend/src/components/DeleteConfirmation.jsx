import { useEffect, useRef, useState } from 'react'
import { requestApi } from '../services/api'

export function DeleteConfirmation({ action, email, onCancel, onDeleted }) {
  const dialog = useRef(null)
  const [token, setToken] = useState('')
  const [typedEmail, setTypedEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const firstStep = action.deletesAccount && !token
  const canSubmit = !busy && (!token || typedEmail === email)

  useEffect(() => {
    const modal = dialog.current
    modal.showModal()
    return () => modal.close()
  }, [])

  async function confirmDeletion(event) {
    event.preventDefault()
    if (!canSubmit) return
    setBusy(true)
    setError('')
    try {
      if (firstStep) {
        const confirmation = await requestApi('/account/confirm-deletion', 'POST', { email })
        setToken(confirmation.token)
        return
      }
      await requestApi(action.path, 'DELETE', { email, token })
      onDeleted()
    } catch (err) {
      setToken('')
      setTypedEmail('')
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return <dialog ref={dialog} className="panel delete-dialog" aria-labelledby="delete-title"
    onCancel={event => busy ? event.preventDefault() : onCancel()}>
    <form onSubmit={confirmDeletion}>
      {action.deletesAccount && <p className="muted text-sm mb-2">Step {token ? 2 : 1} of 2</p>}
      <h2 id="delete-title" className="text-xl font-semibold">{action.title}?</h2>
      <p className="muted mt-3 leading-relaxed">{action.description}</p>
      <p className="mt-3 font-medium">This cannot be undone.</p>
      {token && <label className="block mt-5 text-sm">
        Type <strong>{email}</strong> to confirm.
        <input autoFocus required autoComplete="off" spellCheck={false} className="mt-2"
          disabled={busy} value={typedEmail} onChange={event => setTypedEmail(event.target.value)}/>
      </label>}
      {error && <p role="alert" className="mt-4">{error}</p>}
      <div className="flex flex-wrap justify-end gap-3 mt-6">
        <button type="button" className="secondary" onClick={onCancel} disabled={busy}>Cancel</button>
        <button className="danger-button confirm" disabled={!canSubmit}>
          {busy ? 'Please wait…' : firstStep ? 'Continue' : action.title}
        </button>
      </div>
    </form>
  </dialog>
}
