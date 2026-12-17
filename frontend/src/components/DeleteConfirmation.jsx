import { useEffect, useRef, useState } from 'react'
import { requestApi } from '../services/api'

export function DeleteConfirmation({ action, email, onCancel, onDeleted }) {
  const dialogRef = useRef(null)
  const [confirmationToken, setConfirmationToken] = useState('')
  const [typedEmail, setTypedEmail] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const needsConfirmationToken = action.deletesAccount && !confirmationToken
  const canSubmit = !isSubmitting && (!confirmationToken || typedEmail === email)

  useEffect(() => {
    const modal = dialogRef.current
    modal.showModal()
    return () => modal.close()
  }, [])

  async function confirmDeletion(event) {
    event.preventDefault()
    if (!canSubmit) return
    setIsSubmitting(true)
    setError('')
    try {
      if (needsConfirmationToken) {
        const confirmation = await requestApi('/account/confirm-deletion', 'POST', { email })
        setConfirmationToken(confirmation.token)
        return
      }
      await requestApi(action.path, 'DELETE', { email, token: confirmationToken })
      onDeleted()
    } catch (err) {
      setConfirmationToken('')
      setTypedEmail('')
      setError(err.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return <dialog ref={dialogRef} className="panel delete-dialog" aria-labelledby="delete-title"
    onCancel={event => isSubmitting ? event.preventDefault() : onCancel()}>
    <form onSubmit={confirmDeletion}>
      {action.deletesAccount && <p className="muted text-sm mb-2">Step {confirmationToken ? 2 : 1} of 2</p>}
      <h2 id="delete-title" className="text-xl font-semibold">{action.title}?</h2>
      <p className="muted mt-3 leading-relaxed">{action.description}</p>
      <p className="mt-3 font-medium">This cannot be undone.</p>
      {confirmationToken && <label className="block mt-5 text-sm">
        Type <strong>{email}</strong> to confirm.
        <input autoFocus required autoComplete="off" spellCheck={false} className="mt-2"
          disabled={isSubmitting} value={typedEmail} onChange={event => setTypedEmail(event.target.value)}/>
      </label>}
      {error && <p role="alert" className="mt-4">{error}</p>}
      <div className="flex flex-wrap justify-end gap-3 mt-6">
        <button type="button" className="secondary" onClick={onCancel} disabled={isSubmitting}>Cancel</button>
        <button className="danger-button confirm" disabled={!canSubmit}>
          {isSubmitting ? 'Please wait…' : needsConfirmationToken ? 'Continue' : action.title}
        </button>
      </div>
    </form>
  </dialog>
}
