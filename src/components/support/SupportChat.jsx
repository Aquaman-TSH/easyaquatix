import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { loadChat, problemFor, saveChat, sendMessage, startChat, writingFrom } from '../../services/supportChat'
import { explainNames, restoreNames } from '../../services/supportLog'
import AddFile from './AddFile'
import AnswerFields from './AnswerFields'
import AnswerText from './AnswerText'
import BotCheck from './BotCheck'
import CaseForm from './CaseForm'
import { fieldClass, labelClass, primaryButton, quietButton, textLink } from './fields'

const MAX_QUESTION = 4000

/**
 * One product's assistant: the first question, the chat, and the way out to a person.
 * `handover` is what step-by-step help found out: { text, tried }. Without them, an earlier
 * chat goes on. Its `report` says that they come with a report: see AddFile.
 */
export default function SupportChat({ product, siteKey, initial, handover = {} }) {
  // This component is only shown in the browser, so it may look for an earlier chat right away.
  const [earlier] = useState(() => {
    if ('text' in handover) return null // a new problem
    const saved = loadChat()
    return saved?.product === product.id ? saved : null
  })
  const [resumed, setResumed] = useState(Boolean(earlier))
  const [startedAt, setStartedAt] = useState(earlier?.startedAt ?? 0)
  const [details, setDetails] = useState(earlier?.details ?? { version: initial.version, platform: initial.platform })
  const [text, setText] = useState(handover.text ?? '')
  const [tried, setTried] = useState(handover.tried ?? '')
  const [messages, setMessages] = useState(earlier?.messages ?? []) // { from: 'visitor' | 'assistant', text, tried, file, links, urls, choices, fields }
  const [chat, setChat] = useState(earlier?.chat ?? null)
  const [left, setLeft] = useState(earlier?.left ?? null)
  // What labels such as device-1 stand for. It never leaves the browser.
  const [memory, setMemory] = useState(earlier?.memory)
  const [added, setAdded] = useState(null)
  const [going, setGoing] = useState(false) // the report goes as soon as the check for people is through
  const [report, setReport] = useState(handover.report)
  const [, setParams] = useSearchParams()
  const [working, setWorking] = useState(false)
  const [reading, setReading] = useState([])
  const [problem, setProblem] = useState(null)
  const [draft, setDraft] = useState(null) // the case form is open while this is set
  const [check, setCheck] = useState({ token: null, round: 0, failed: false })
  const input = useRef(null)
  const latest = useRef(null)

  // Bring the newest message into view, but leave the page alone before the chat starts.
  useEffect(() => {
    if (messages.length > 0) latest.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [messages.length, working])

  useEffect(() => {
    if (chat && messages.at(-1)?.from === 'assistant') saveChat({ product: product.id, startedAt, details, chat, left, messages, memory })
  }, [product.id, startedAt, details, chat, left, messages, memory])

  const names = memory?.names
  const platformLabel = product.platforms.find((p) => p.id === details.platform)?.label ?? ''
  const started = messages.length > 0
  const latestMessage = messages.at(-1)
  const answered = latestMessage?.from === 'assistant'
  const choices = (answered && latestMessage.choices) || []
  const fields = (answered && latestMessage.fields) || []

  const openCase = (filled, known = names) => {
    const own = Object.fromEntries(Object.entries(filled ?? {}).map(([field, value]) => [field, restoreNames(value, known)]))
    setGoing(false) // it goes along with the form now
    setDraft({
      title: '',
      problem: messages.find((m) => m.from === 'visitor')?.text ?? text,
      tried: messages.find((m) => m.tried)?.tried ?? tried,
      ...own,
      byAssistant: Boolean(filled),
      version: own.version || details.version,
      platform: own.platform || platformLabel,
    })
  }

  const send = async (words) => {
    const question = words.trim() || (added ? `Please analyze ${added.kind === 'report' ? 'my report' : 'this file'}.` : '')
    if (!question || working || (!chat && !check.token)) return
    const file = added && { kind: added.kind, text: added.extract }
    const known = added?.memory ?? memory
    setWorking(true)
    setGoing(false)
    setReading([])
    setProblem(null)
    setDraft(null)
    setResumed(false)
    setMessages((all) => [...all, { from: 'visitor', text: question, tried, file }])
    setText('')
    try {
      let current = chat
      if (!current) {
        // A check token works once, so ask for a new one in case this has to be tried again.
        const { token } = check
        setCheck((c) => ({ ...c, token: null, round: c.round + 1 }))
        current = await startChat({ product: product.id, ...details, writingFrom: writingFrom(), check: token })
        setChat(current)
        setStartedAt(Date.now())
      }
      const result = await sendMessage({ chat: current, text: explainNames([question, tried].filter(Boolean).join('\n\n'), known?.names), file, onReading: setReading })
      setMemory(known)
      setAdded(null)
      if (file && report) {
        setReport(undefined)
        // So that a reload does not ask for the same report again.
        setParams((params) => { params.delete('report'); return params }, { replace: true, preventScrollReset: true })
      }
      setTried('')
      setChat(result.chat)
      setLeft(result.left)
      setMessages((all) => [...all, { from: 'assistant', ...result.reply }])
      if (result.reply.case) openCase(result.reply.case, known?.names)
    } catch (error) {
      // Nothing was answered, so give the question back to be sent again.
      setMessages((all) => all.slice(0, -1))
      setText(words)
      if (['chat_full', 'chat_ended'].includes(error.code)) setLeft(0)
      setProblem(problemFor(error.code))
    } finally {
      setWorking(false)
    }
  }

  const ready = Boolean(chat || check.token)
  const sendReport = useEffectEvent(() => send(text))
  useEffect(() => {
    if (going && added && ready) sendReport()
  }, [going, added, ready])

  const add = (file, now = false) => {
    setAdded(file)
    setGoing(now)
  }

  const ask = (event) => {
    event.preventDefault()
    send(text)
  }

  const startOver = () => {
    saveChat(null)
    setResumed(false)
    setMessages([])
    setChat(null)
    setLeft(null)
    setMemory(undefined)
    add(null)
    setProblem(null)
    setDraft(null)
    setText('')
    setTried('')
  }

  const sendOnEnter = (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      event.currentTarget.form.requestSubmit()
    }
  }

  const waitingForCheck = !ready && !check.failed
  const full = left === 0
  // They came with a report, and it is not here yet: one card holds all there is to do.
  const card = Boolean(report && !added)
  const question = (
    <div>
      <label htmlFor="support-question" className={labelClass}>
        {report ? <>{started ? 'Anything to add?' : "What's going wrong?"} <span className="font-normal text-gray-500">(optional)</span></> : !started ? "What's going wrong?" : fields.length > 0 && !working ? 'Or write a reply' : 'Your reply'}
      </label>
      <textarea
        id="support-question"
        ref={input}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={started && !card ? sendOnEnter : undefined}
        required={!added && !card}
        maxLength={MAX_QUESTION - tried.length}
        rows={started || report ? 2 : 4}
        placeholder={started && !report ? 'Type your answer here' : undefined}
        aria-describedby="support-note"
        className={fieldClass}
      />
    </div>
  )
  // While the assistant goes through a file, the chat says so.
  const addFile = product.log && !(working && added) && (
    // In a chat the assistant may have asked for a report, so offer both ways there.
    <AddFile product={product} added={added} memory={memory} onChange={add} disabled={working} waiting={going && waitingForCheck} report={report ?? (started ? 'any' : undefined)}>
      {card && question}
    </AddFile>
  )

  return (
    <div className="space-y-6">
      {started && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-600">
          <span>{resumed ? 'Here is your chat from before. You can go on where you left off.' : 'This chat stays in this browser for a day, so you can restart your computer or come back later.'}</span>
          <button type="button" className={`${textLink} text-sm`} onClick={startOver} disabled={working}>Start over</button>
        </div>
      )}
      {started && (
        <div role="log" aria-label="Chat with the assistant" className="space-y-5">
          {messages.map((message, i) => (
            <div key={i} ref={i === messages.length - 1 ? latest : undefined} className="scroll-mt-28 scroll-mb-8">
              {message.from === 'visitor' ? (
                <div className="ml-auto max-w-[85%] w-fit rounded-2xl rounded-br-sm bg-primary-700 text-white px-4 py-3 text-sm whitespace-pre-wrap break-words">
                  <span className="sr-only">You: </span>{restoreNames(message.text, names)}
                  {message.tried && <span className="block mt-1 text-xs text-primary-100">With the steps you already tried</span>}
                  {message.file && (
                    <details className="mt-1 text-xs text-primary-100">
                      <summary className="cursor-pointer">With an extract of your {message.file.kind === 'report' ? 'support report' : message.file.kind === 'log' ? 'diagnostic log' : 'file'}. See what was sent</summary>
                      <pre className="mt-2 max-h-60 overflow-auto rounded-lg bg-primary-900 p-3 whitespace-pre-wrap break-words">{message.file.text}</pre>
                    </details>
                  )}
                </div>
              ) : (
                <div className="max-w-[95%] rounded-2xl rounded-bl-sm bg-gray-50 border border-gray-200 px-4 py-3 text-sm text-gray-700 break-words">
                  <span className="sr-only">Assistant: </span>
                  <AnswerText message={message} names={names} />
                </div>
              )}
            </div>
          ))}
          {working && (
            <p className="text-sm text-gray-500 motion-safe:animate-pulse">
              {reading.length > 0 ? `Looking up: ${reading.join(', ')}…` : added ? `Going through your ${added.kind === 'report' ? 'report' : 'file'}…` : 'Looking into it…'}
            </p>
          )}
        </div>
      )}

      {problem && (
        <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {problem.text}
        </div>
      )}

      {draft ? (
        <CaseForm key={messages.length} product={product} draft={draft} messages={messages} file={messages.findLast((m) => m.file)?.file} waiting={added} memory={memory} report={report} onCancel={() => setDraft(null)} />
      ) : (
        <>
          {answered && !working && (
            <div className="space-y-3">
              {!full && fields.length > 0 && <AnswerFields key={messages.length} labels={fields} onSend={send} />}
              {!full && fields.length === 0 && (
                <div className="flex flex-wrap gap-3">
                  {(choices.length > 0 ? choices : ['That fixed it', 'Still not working']).map((choice) => (
                    <button key={choice} type="button" className={quietButton} onClick={() => send(choice)}>{restoreNames(choice, names)}</button>
                  ))}
                </div>
              )}
              <button type="button" className={`${textLink} text-sm`} onClick={() => openCase()}>Send it to a person</button>
            </div>
          )}

          {full ? (
            <div className="flex flex-wrap items-center gap-3 text-sm text-gray-600">
              This chat is full.
              <button type="button" className={quietButton} onClick={startOver}>Start a new chat</button>
            </div>
          ) : (
            <form onSubmit={ask} className="space-y-5">
              {report && addFile}
              {!card && question}

              {tried && (
                <details className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-700">
                  <summary className="cursor-pointer font-medium">The steps you already tried go with it</summary>
                  <p className="mt-2 whitespace-pre-line">{tried}</p>
                </details>
              )}

              {!started && !report && !text && product.starters && (
                <div className="flex flex-wrap gap-2" role="group" aria-label="Common problems">
                  {product.starters.map((starter) => (
                    <button key={starter} type="button" className={quietButton} onClick={() => { setText(starter); input.current?.focus() }}>{starter}</button>
                  ))}
                </div>
              )}

              {/* A report says both by itself. */}
              {!started && !report && (
                <div className="grid sm:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="support-platform" className={labelClass}>What are you using it on? <span className="font-normal text-gray-500">(optional)</span></label>
                    <select id="support-platform" value={details.platform} onChange={(e) => setDetails({ ...details, platform: e.target.value })} className={fieldClass}>
                      <option value="">Not sure</option>
                      {product.platforms.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="support-version" className={labelClass}>Version <span className="font-normal text-gray-500">(optional)</span></label>
                    <input id="support-version" value={details.version} onChange={(e) => setDetails({ ...details, version: e.target.value })} maxLength={40} aria-describedby="support-version-hint" className={fieldClass} />
                    <p id="support-version-hint" className="mt-1 text-xs text-gray-500">{product.versionHint}</p>
                  </div>
                </div>
              )}

              {!report && addFile}

              {!chat && (
                <BotCheck
                  key={check.round}
                  siteKey={siteKey}
                  onToken={(token) => setCheck((c) => ({ ...c, token, failed: false }))}
                  onFail={() => setCheck((c) => ({ ...c, token: null, failed: true }))}
                />
              )}
              {!chat && check.failed && (
                <p role="alert" className="text-sm text-amber-900">
                  The check that you are a person could not load. A blocker in your browser may be stopping it. You can still send it to a person.
                </p>
              )}

              <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                {card ? text.trim() && (
                  <button type="submit" disabled={working || !ready} className={`${textLink} text-sm`}>Send without the report</button>
                ) : (
                  <button type="submit" disabled={working || !(text.trim() || added) || !ready} className={primaryButton}>
                    {waitingForCheck && (text.trim() || added) ? 'One moment…' : added && !working ? `Analyze ${added.kind === 'report' ? 'my report' : 'this file'}` : started ? 'Send' : 'Get help'}
                  </button>
                )}
                {!answered && !working && (
                  <button type="button" className={`${textLink} text-sm`} onClick={() => openCase()}>Send it to a person instead</button>
                )}
                {started && left !== null && left <= 5 && (
                  <span className="text-xs text-gray-500">{left} {left === 1 ? 'message' : 'messages'} left in this chat</span>
                )}
              </div>
              <p id="support-note" className="text-xs text-gray-500">
                You are chatting with an AI assistant, not a person. It cannot see or change anything on your computer, and it can be wrong. Leave out passwords, keys and pairing codes.{' '}
                <Link to="/privacy" className="underline hover:text-gray-700">How your messages are handled</Link>
              </p>
            </form>
          )}
        </>
      )}
    </div>
  )
}
