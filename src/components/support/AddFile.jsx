import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { FILE_LIMITS, isReport, readSupportFile } from '../../services/supportLog'
import { forPerson } from '../../services/supportChat'
import { fieldClass, labelClass, primaryButton, quietButton, textLink } from './fields'

const when = (ms) => new Date(ms).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
// What a date and time field wants: the local time without a zone.
const forField = (ms) => new Date(ms - new Date(ms).getTimezoneOffset() * 60000).toISOString().slice(0, 16)

/**
 * Lets the visitor add a log or report to what they send. The file is read and cleaned here,
 * in their browser; only the extract that they can read below goes with it.
 * `added` is { name, file, around } with what readSupportFile returned, or null.
 *
 * There are four ways in: choose a file, drop one anywhere on the page, take the copy with a
 * button, or paste. `report` says that the app sent them here: 'copied' or 'saved', or 'any'
 * when they said themselves that they have one. `toPerson` is for the form that goes to a
 * person, who gets the names of the devices as well.
 *
 * For the assistant, `onChange` gets true as its second argument when a report is to be sent
 * right away: one press is enough, and nobody has to look for a second button. "Look at it
 * first" is for those who want to read it before. `children` is the question field; with it,
 * this is a card that holds all there is to do. `waiting` is true while it is about to go.
 */
export default function AddFile({ product, added, memory, onChange, disabled, report, toPerson, waiting, children }) {
  const picker = useRef(null)
  const box = useRef(null)
  const looking = useRef(false) // they want to read the file before it goes
  const latest = useRef(0) // only the newest reading counts, when the time is changed quickly
  const [state, setState] = useState('idle') // 'idle' | 'reading' | a sentence that says what is wrong
  // The browser did not let us read the copy, so they paste it: false | 'send' | 'look'
  const [pasting, setPasting] = useState(false)
  const [over, setOver] = useState(false) // a file is being dragged over the page
  const { log } = product
  const sentByApp = report === 'copied' || report === 'saved'
  const card = sentByApp || Boolean(children)

  const read = async (file, { around, now = false } = {}) => {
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
      const result = readSupportFile(source, log, { memory, around })
      if (result) {
        onChange({ name: file.name, file, around, ...result }, now && !toPerson && result.kind === 'report')
        setPasting(false)
      }
      setState(result ? 'idle' : 'That does not look like a log or a text file. Please choose another one.')
      // The button that was pressed is gone, so show what came in its place.
      if (result && !added) requestAnimationFrame(() => box.current?.focus())
    } catch {
      setState('The file could not be read. Please try again.')
    }
  }

  // Whatever else was copied is none of our business: only a report is taken, and nothing is shown.
  const take = (text, now) => {
    if (isReport(text, log)) read(new File([text.trimStart()], `Report from ${product.name}`), { now })
    else setState(`What you copied is not a report from ${product.name}. ${log.copyAgain}`)
  }

  const readCopied = async (how) => {
    setState('idle')
    let text
    try {
      text = await navigator.clipboard.readText()
    } catch {
      setPasting(how) // refused, or this browser cannot do it
      return
    }
    take(text, how === 'send')
  }
  const pasted = (text) => take(text, pasting ? pasting === 'send' : card)

  const onPaste = useEffectEvent((event) => {
    const text = event.clipboardData?.getData('text') ?? ''
    // Pasting anything else, anywhere else, is ordinary typing.
    if (disabled || !(isReport(text, log) || event.target.id === 'report-paste')) return
    event.preventDefault()
    pasted(text)
  })
  const onDrag = useEffectEvent((event) => {
    if (!event.dataTransfer?.types.includes('Files')) return
    event.preventDefault() // or the browser opens the file instead of this page
    setOver(event.type === 'dragover' && !disabled)
    if (event.type === 'drop' && !disabled && event.dataTransfer.files[0]) read(event.dataTransfer.files[0], { now: card })
  })
  useEffect(() => {
    const paste = (event) => onPaste(event)
    const drag = (event) => onDrag(event)
    const leave = (event) => !event.relatedTarget && setOver(false)
    window.addEventListener('paste', paste)
    window.addEventListener('dragover', drag)
    window.addEventListener('drop', drag)
    window.addEventListener('dragleave', leave)
    return () => {
      window.removeEventListener('paste', paste)
      window.removeEventListener('dragover', drag)
      window.removeEventListener('drop', drag)
      window.removeEventListener('dragleave', leave)
    }
  }, [])

  const choose = (look) => {
    looking.current = look
    picker.current.click()
  }

  const busy = disabled || state === 'reading'
  const words = toPerson
    ? report === 'copied'
      ? { title: 'Your report is ready to add', text: `${product.name} copied it for you. If your browser asks whether this page may see it, allow it.` }
      : { title: 'Your report is saved on your computer', text: 'Drag the file onto this page, or choose it here.' }
    : {
        copied: { title: 'Your report is ready', text: `${product.name} copied it for you. The assistant reads it and tells you what it found and what to do next.` },
        saved: { title: 'Your report is saved on your computer', text: 'Choose it here or drag it onto this page. The assistant reads it right away and tells you what it found and what to do next.' },
        any: { title: 'Your report or log', text: 'Did you copy a report in the app? Press Analyze my report. Did you save one, or a log? Choose the file or drag it onto this page.' },
      }[report]
  const person = toPerson && added && forPerson(added.extract, added.memory.names)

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
          if (file) read(file, { now: card && !looking.current })
        }}
      />
      {over && (
        <div className="pointer-events-none fixed inset-4 z-50 flex items-center justify-center rounded-2xl border-4 border-dashed border-primary-500 bg-white/90 text-lg font-semibold text-primary-800">
          Drop the file here
        </div>
      )}
      {!added && (
        <div className={card ? 'space-y-4 rounded-xl border border-primary-200 bg-primary-50 p-4 sm:p-5' : ''}>
          {card && (
            <p className="text-sm text-gray-700">
              <span className="block text-base font-semibold text-gray-900">{words.title}</span>
              {words.text}
            </p>
          )}
          {children}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            {report && report !== 'saved' && (
              <button type="button" className={card ? primaryButton : quietButton} disabled={busy} onClick={() => readCopied('send')}>
                {card && state === 'reading' ? 'Reading the report…' : toPerson ? 'Add the report you copied' : card ? 'Analyze my report' : 'Analyze a copied report'}
              </button>
            )}
            {card && !toPerson && report !== 'saved' && (
              <button type="button" className={`${textLink} text-sm`} disabled={busy} onClick={() => readCopied('look')}>Look at it first</button>
            )}
            <button
              type="button"
              className={report === 'saved' && !toPerson ? primaryButton : card && report !== 'saved' ? `${textLink} text-sm` : quietButton}
              disabled={busy}
              onClick={() => choose(false)}
            >
              {state === 'reading' && (!card || report === 'saved') ? 'Reading the file…' : card && report !== 'saved' ? 'Choose a file instead' : card && !toPerson ? 'Choose the report' : 'Add a log or report'}
            </button>
            {report === 'saved' && !toPerson && (
              <button type="button" className={`${textLink} text-sm`} disabled={busy} onClick={() => choose(true)}>Look at it first</button>
            )}
            {!card && <span className="text-xs text-gray-500">Optional. It is cleaned on your device first.</span>}
          </div>
          {pasting && (
            <div className={card ? '' : 'mt-4'}>
              <label htmlFor="report-paste" className={labelClass}>Your browser wants you to paste it yourself. Click in this box and press Ctrl + V. On a Macintosh press ⌘ + V, on a phone hold your finger on it.</label>
              <textarea
                id="report-paste"
                autoFocus
                rows={2}
                value=""
                // Some phone keyboards put the copy in without a paste event.
                onChange={(event) => pasted(event.target.value)}
                placeholder="Paste here"
                className={fieldClass}
              />
            </div>
          )}
          {card && !toPerson && (
            <p className="text-xs text-gray-600">
              {report !== 'saved' && 'If your browser asks whether this page may see what you copied, allow it. '}
              Only a short extract goes to the assistant, without keys, links, addresses or the names of your devices. Names you gave to other things may still be in it: Look at it first shows you.
            </p>
          )}
        </div>
      )}
      {added && (
        <div ref={box} tabIndex={-1} className="rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm text-gray-700 focus:outline-none">
          <div className="flex items-start gap-3">
            <div className="min-w-0">
              <p className="font-medium text-gray-900 break-all">{added.name}</p>
              <p className="mt-1">
                {added.from ? `${added.lines.toLocaleString()} lines, ${when(added.from)} to ${when(added.to)}. ` : ''}
                {person
                  ? 'It goes along when you press Send. Only the short extract below goes with it, without keys or links. It has the names of your devices, so that a person can follow it.'
                  : 'Only the short extract below goes to the assistant, without keys, links, addresses or the names of your devices. Names you gave to other things may still be in it.'}
              </p>
            </div>
            <button type="button" className={`${textLink} ml-auto`} onClick={() => onChange(null)}>Remove</button>
          </div>
          {waiting && <p role="status" className="mt-3 font-medium text-primary-800">One moment, it is about to go. If a box below asks whether you are a person, tick it.</p>}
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
                  read(added.file, { around: Number.isNaN(around) ? undefined : around })
                }}
              />
            </div>
          )}
          <details className="mt-4">
            <summary className="cursor-pointer font-medium text-primary-700">See exactly what will be sent</summary>
            <pre className="mt-3 max-h-72 overflow-auto rounded-lg border border-gray-200 bg-white p-3 text-xs whitespace-pre-wrap break-words">{person ? [person.extract, person.names].filter(Boolean).join('\n\nNames in the extract:\n') : added.extract}</pre>
          </details>
        </div>
      )}
      {state !== 'idle' && state !== 'reading' && <p role="alert" className="mt-2 text-sm text-red-700">{state}</p>}
    </div>
  )
}
