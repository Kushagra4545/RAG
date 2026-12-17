import { FileText, Upload, X } from 'lucide-react'
import { MAX_UPLOAD_MB } from './useWorkspace'

export function DocumentsPanel({ isActive, documents, isBusy, uploadDocument, removeDocument }) {
  function confirmDocumentRemoval(doc) {
    const message = 'Remove ' + doc.file_name + ' from future searches? Saved chats will keep their citations.'
    if (confirm(message)) removeDocument(doc.id)
  }

  function handleDrop(event) {
    event.preventDefault()
    uploadDocument(event.dataTransfer.files[0])
  }

  function handleFileSelection(event) {
    uploadDocument(event.target.files[0])
    // Allow selecting the same file again after a failed upload.
    event.target.value = ''
  }

  return <aside className={'panel overflow-auto p-5 ' + (isActive ? '' : 'hidden lg:block')}>
    <h3>Documents</h3>
    <label className="drop" onDragOver={event => event.preventDefault()} onDrop={handleDrop}>
      <Upload className="mx-auto mb-3"/>
      Drop a file or <span className="accent">browse</span>
      <small className="muted block mt-2">PDF, TXT · Max {MAX_UPLOAD_MB} MB</small>
      <input className="sr-only" type="file" accept=".pdf,.txt" disabled={isBusy} onChange={handleFileSelection}/>
    </label>
    {documents.map(doc => <div key={doc.id} className="flex items-center gap-3 py-4 border-b">
      <FileText size={18}/><div className="min-w-0"><h4 className="text-sm truncate" title={doc.file_name}>{doc.file_name}</h4>
        <small className="muted">{doc.chunks} {doc.chunks === 1 ? 'chunk' : 'chunks'} · Ready</small></div>
      <button disabled={isBusy} aria-label={'Remove ' + doc.file_name} className="ml-auto" onClick={() => confirmDocumentRemoval(doc)}><X size={16}/></button>
    </div>)}
  </aside>
}
