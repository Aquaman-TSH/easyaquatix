import { useRef, useState } from 'react'
import { FILE_LIMITS, readSupportFile } from '../../services/supportLog'
import { fieldClass, labelClass, quietButton, textLink } from './fields'

const when = (ms) => new Date(ms).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
// What a date and time field wants: the local time without a zone.
const forField = (ms) => new Date(ms - new Date(ms).getTimezoneOffset() * 60000).toISOString().slice(0, 16)

/**
 * Lets the visitor add a log or report to their next message. The file is read and cleaned
 * here, in their browser; only the extract that they can read below goes with the message.
 * `added` is { name, file, around } with what readSupportFile returned, or null.
 */
export default function AddFile({ product, added, memory, onChange, disabled }) {
  const picker = useRef(null)
  const latest = useRef(0) // only the newest reading counts, when the time is changed quickly
  const [state, setState] = useState('idle') // 'idle' | 'reading' | a sentence that says what is wrong

  const read = async (file, around) => {
    if (file.size > FILE_LIMITS.bytes) {
      setState('That file is too large. Please choose one of up to 30 MB.')
      return
    }
    setState('reading')
    const turn = (latest.current += 1)
    try {
      const source = await file.text()
      // Let "Reading…" appear first: a large log takes a moment.
      await new Promise((resolve) => setTimeout(resolve, 30))
      if (turn !== latest.current) return
      const result = readSupportFile(source, product.log, { memory, around })
      if (result) onChange({ name: file.name, file, around, ...result })
      setState(result ? 'idle' : 'That does not look like a log or a text file. Please choose another one.')
    } catch {
      setState('The file could not be read. Please try again.')
    }
  }

  return (
    <div>
      <input
        ref={picker}
        type="file"
        className="sr-only"
        tabIndex={-1}
        aria-label="Log or report file"
        onChange={(event) => {
          const [file] = event.target.files
          event.target.value = ''
          if (file) read(file)
        }}
      />
      {!added && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <button type="button" className={quietButton} disabled={disabled || state === 'reading'} onClick={() => picker.current.click()}>
            {state === 'reading' ? 'Reading the file…' : 'Add a log or report'}
          </button>
          <span className="text-xs text-gray-500">Optional. It is cleaned on your device first.</span>
        </div>
      )}
      {added && (
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm text-gray-700">
          <div className="flex items-start gap-3">
            <div className="min-w-0">
              <p className="font-medium text-gray-900 break-all">{added.name}</p>
              <p className="mt-1">
                {added.from ? `${added.lines.toLocaleString()} lines, ${when(added.from)} to ${when(added.to)}. ` : ''}
                Not sent yet. Only the short extract below goes with your message, without keys, links, addresses or the names of your devices. Names you gave to other things may still be in it.
              </p>
            </div>
            <button type="button" className={`${textLink} ml-auto`} onClick={() => onChange(null)}>Remove</button>
          </div>
          {added.from && (
            <div className="mt-4 max-w-xs">
              <label htmlFor="file-when" className={labelClass}>When did it go wrong? <span className="font-normal text-gray-500">(optional)</span></label>
              <input
                id="file-when"
                type="datetime-local"
                className={fieldClass}
                min={forField(added.from)}
                max={forField(added.to + 60000)}
                defaultValue={added.around ? forField(added.around) : ''}
                onChange={(event) => {
                  const around = Date.parse(event.target.value)
                  read(added.file, Number.isNaN(around) ? undefined : around)
                }}
              />
            </div>
          )}
          <details className="mt-4">
            <summary className="cursor-pointer font-medium text-primary-700">See exactly what will be sent</summary>
            <pre className="mt-3 max-h-72 overflow-auto rounded-lg border border-gray-200 bg-white p-3 text-xs whitespace-pre-wrap break-words">{added.extract}</pre>
          </details>
        </div>
      )}
      {state !== 'idle' && state !== 'reading' && <p role="alert" className="mt-2 text-sm text-red-700">{state}</p>}
    </div>
  )
}
