import { useEffect, useRef, useState } from 'react'
import { buildCase, newReference, sendCase } from '../../services/supportChat'
import AddFile from './AddFile'
import { fieldClass, labelClass, primaryButton, quietButton } from './fields'

const FIELDS = ['email', 'title', 'problem', 'tried', 'findings', 'version', 'platform']

/**
 * Sends a problem to a person. The assistant can fill it in (`draft`), but only the visitor
 * can send it, and they see everything that goes with it. `file` is what the chat already has,
 * `waiting` a file that was added there and not sent yet, `memory` what its labels stand for
 * there, `report` as in AddFile.
 */
export default function CaseForm({ product, draft, messages = [], file, waiting = null, memory, report, onCancel }) {
  const [form, setForm] = useState(() => Object.fromEntries(FIELDS.map((name) => [name, draft?.[name] ?? ''])))
  const [includeChat, setIncludeChat] = useState(true)
  const [added, setAdded] = useState(waiting)
  const [status, setStatus] = useState('idle') // 'idle' | 'sending' | 'sent' | 'error'
  const [reference, setReference] = useState('')
  const heading = useRef(null)

  // Move to the form when it opens because of something the visitor did in the chat.
  useEffect(() => {
    if (onCancel) heading.current?.focus()
  }, [onCancel])
  useEffect(() => {
    if (status === 'sent') heading.current?.focus()
  }, [status])

  const change = (event) => setForm({ ...form, [event.target.name]: event.target.value })

  const submit = async (event) => {
    event.preventDefault()
    setStatus('sending')
    const code = reference || newReference(product.casePrefix)
    setReference(code)
    try {
      await sendCase(buildCase({
        product,
        reference: code,
        form,
        names: (added?.memory ?? memory)?.names,
        messages: includeChat ? messages : [],
        file: added ? { kind: added.kind, text: added.extract } : includeChat ? file : undefined,
      }))
      setStatus('sent')
    } catch {
      setStatus('error')
    }
  }

  if (status === 'sent') {
    return (
      <div className="rounded-xl border border-primary-200 bg-primary-50 p-6" role="status">
        <h3 ref={heading} tabIndex={-1} className="text-lg font-semibold text-gray-900 focus:outline-none">Sent. Your reference is {reference}</h3>
        <p className="mt-2 text-sm text-gray-700">
          A person will read it and reply to {form.email.trim()}. Keep the reference in case you write to us again.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="rounded-xl border border-gray-200 bg-gray-50 p-5 sm:p-6 space-y-5">
      <div>
        <h3 ref={heading} tabIndex={-1} className="text-lg font-semibold text-gray-900 focus:outline-none">Send it to a person</h3>
        <p className="mt-1 text-sm text-gray-600">
          {draft?.byAssistant ? 'The assistant filled this in from your chat. Please check it and change anything that is not right.' : `Tell us what is going wrong with ${product.name}.`}{' '}
          Leave out passwords, keys and pairing codes.
        </p>
      </div>

      <div>
        <label htmlFor="case-title" className={labelClass}>The problem in a few words</label>
        <input id="case-title" name="title" value={form.title} onChange={change} required maxLength={120} className={fieldClass} />
      </div>
      <div>
        <label htmlFor="case-problem" className={labelClass}>What happens, and what did you expect?</label>
        <textarea id="case-problem" name="problem" value={form.problem} onChange={change} required rows={4} maxLength={5000} className={fieldClass} />
      </div>
      <div>
        <label htmlFor="case-tried" className={labelClass}>What have you tried? <span className="font-normal text-gray-500">(optional)</span></label>
        <textarea id="case-tried" name="tried" value={form.tried} onChange={change} rows={3} maxLength={5000} className={fieldClass} />
      </div>
      {draft?.findings && (
        <div>
          <label htmlFor="case-findings" className={labelClass}>What the assistant found <span className="font-normal text-gray-500">(helps us start where it stopped)</span></label>
          <textarea id="case-findings" name="findings" value={form.findings} onChange={change} rows={4} maxLength={5000} className={fieldClass} />
        </div>
      )}
      <div className="grid sm:grid-cols-2 gap-5">
        <div>
          <label htmlFor="case-version" className={labelClass}>Version <span className="font-normal text-gray-500">(optional)</span></label>
          <input id="case-version" name="version" value={form.version} onChange={change} maxLength={60} aria-describedby="case-version-hint" className={fieldClass} />
          <p id="case-version-hint" className="mt-1 text-xs text-gray-500">{product.versionHint}</p>
        </div>
        <div>
          <label htmlFor="case-platform" className={labelClass}>What it runs on <span className="font-normal text-gray-500">(optional)</span></label>
          <input id="case-platform" name="platform" value={form.platform} onChange={change} maxLength={80} list="case-platforms" className={fieldClass} />
          <datalist id="case-platforms">
            {product.platforms.map((p) => <option key={p.id} value={p.label} />)}
          </datalist>
        </div>
      </div>
      <div>
        <label htmlFor="case-email" className={labelClass}>Your email, so we can reply</label>
        <input id="case-email" type="email" name="email" value={form.email} onChange={change} required autoComplete="email" maxLength={254} className={fieldClass} />
      </div>
      {product.log && (added || !file) && (
        <AddFile product={product} added={added} memory={memory} onChange={setAdded} disabled={status === 'sending'} report={report} toPerson />
      )}
      {messages.length > 0 && (
        <label className="flex items-start gap-3 text-sm text-gray-700">
          <input type="checkbox" checked={includeChat} onChange={(e) => setIncludeChat(e.target.checked)} className="mt-0.5 h-4 w-4 accent-primary-600" />
          {file && !added ? 'Include this chat and the extract of your file, with the names of your devices' : "Include this chat, so you don't have to explain it again"}
        </label>
      )}

      {status === 'error' && (
        <p role="alert" className="text-sm text-red-700">
          It could not be sent. Please try again, or email support@easyaquatix.com.
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={status === 'sending'} className={primaryButton}>
          {status === 'sending' ? 'Sending…' : 'Send'}
        </button>
        {onCancel && <button type="button" onClick={onCancel} className={quietButton}>Back to the chat</button>}
      </div>
    </form>
  )
}
