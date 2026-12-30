import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { problemFor, sendMessage, startChat } from '../../services/supportChat'
import AnswerText from './AnswerText'
import BotCheck from './BotCheck'
import CaseForm from './CaseForm'
import { fieldClass, labelClass, primaryButton, quietButton, textLink } from './fields'

const MAX_QUESTION = 4000

/** One product's assistant: the first question, the chat, and the way out to a person. */
export default function SupportChat({ product, siteKey, initial }) {
  const [details, setDetails] = useState({ version: initial.version, platform: initial.platform })
  const [text, setText] = useState('')
  const [messages, setMessages] = useState([]) // { from: 'visitor' | 'assistant', text, links, urls }
  const [chat, setChat] = useState(null)
  const [left, setLeft] = useState(null)
  const [working, setWorking] = useState(false)
  const [reading, setReading] = useState([])
  const [problem, setProblem] = useState(null)
  const [draft, setDraft] = useState(null) // the case form is open while this is set
  const [solved, setSolved] = useState(false)
  const [check, setCheck] = useState({ token: null, round: 0, failed: false })
  const input = useRef(null)
  const latest = useRef(null)

  // Bring the newest message into view, but leave the page alone before the chat starts.
  useEffect(() => {
    if (messages.length > 0) latest.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [messages.length, working])

  const platformLabel = product.platforms.find((p) => p.id === details.platform)?.label ?? ''
  const started = messages.length > 0
  const answered = messages.at(-1)?.from === 'assistant'

  const openCase = (filled) =>
    setDraft({
      title: '',
      problem: messages.find((m) => m.from === 'visitor')?.text ?? text,
      tried: '',
      ...filled,
      byAssistant: Boolean(filled),
      version: filled?.version || details.version,
      platform: filled?.platform || platformLabel,
    })

  const ask = async (event) => {
    event.preventDefault()
    const question = text.trim()
    if (!question || working || (!chat && !check.token)) return
    setWorking(true)
    setReading([])
    setProblem(null)
    setSolved(false)
    setDraft(null)
    setMessages((all) => [...all, { from: 'visitor', text: question }])
    setText('')
    try {
      let current = chat
      if (!current) {
        // A check token works once, so ask for a new one in case this has to be tried again.
        const { token } = check
        setCheck((c) => ({ ...c, token: null, round: c.round + 1 }))
        current = await startChat({ product: product.id, ...details, check: token })
        setChat(current)
      }
      const result = await sendMessage({ chat: current, text: question, onReading: setReading })
      setChat(result.chat)
      setLeft(result.left)
      setMessages((all) => [...all, { from: 'assistant', ...result.reply }])
      if (result.reply.case) openCase(result.reply.case)
    } catch (error) {
      // Nothing was answered, so give the question back to be sent again.
      setMessages((all) => all.slice(0, -1))
      setText(question)
      if (['chat_full', 'chat_ended'].includes(error.code)) setLeft(0)
      setProblem(problemFor(error.code))
    } finally {
      setWorking(false)
    }
  }

  const startOver = () => {
    setMessages([])
    setChat(null)
    setLeft(null)
    setProblem(null)
    setDraft(null)
    setSolved(false)
    setText('')
  }

  const sendOnEnter = (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      event.currentTarget.form.requestSubmit()
    }
  }

  const waitingForCheck = !chat && !check.token && !check.failed
  const full = left === 0

  return (
    <div className="space-y-6">
      {started && (
        <div role="log" aria-label="Chat with the assistant" className="space-y-5">
          {messages.map((message, i) => (
            <div key={i} ref={i === messages.length - 1 ? latest : undefined} className="scroll-mt-28 scroll-mb-8">
              {message.from === 'visitor' ? (
                <div className="ml-auto max-w-[85%] w-fit rounded-2xl rounded-br-sm bg-primary-700 text-white px-4 py-3 text-sm whitespace-pre-wrap break-words">
                  <span className="sr-only">You: </span>{message.text}
                </div>
              ) : (
                <div className="max-w-[95%] rounded-2xl rounded-bl-sm bg-gray-50 border border-gray-200 px-4 py-3 text-sm text-gray-700 break-words">
                  <span className="sr-only">Assistant: </span>
                  <AnswerText message={message} />
                </div>
              )}
            </div>
          ))}
          {working && (
            <p className="text-sm text-gray-500 motion-safe:animate-pulse">
              {reading.length > 0 ? `Reading the guide: ${reading.join(', ')}…` : 'Looking into it…'}
            </p>
          )}
        </div>
      )}

      {problem && (
        <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {problem.text}
        </div>
      )}

      {solved && (
        <p role="status" className="rounded-lg border border-primary-200 bg-primary-50 px-4 py-3 text-sm text-gray-800">
          Glad it's working again. You can close this page, or ask about something else below.
        </p>
      )}

      {draft ? (
        <CaseForm key={messages.length} product={product} draft={draft} messages={messages} onCancel={() => setDraft(null)} />
      ) : (
        <>
          {answered && !working && !solved && (
            <div className="flex flex-wrap gap-3">
              <button type="button" className={quietButton} onClick={() => setSolved(true)}>That fixed it</button>
              {!full && (
                <button type="button" className={quietButton} onClick={() => { setText('I tried that, and '); input.current?.focus() }}>
                  Still not working
                </button>
              )}
              <button type="button" className={quietButton} onClick={() => openCase()}>Send it to a person</button>
            </div>
          )}

          {full ? (
            <div className="flex flex-wrap items-center gap-3 text-sm text-gray-600">
              This chat is full.
              <button type="button" className={quietButton} onClick={startOver}>Start a new chat</button>
              <button type="button" className={quietButton} onClick={() => openCase()}>Send it to a person</button>
            </div>
          ) : (
            <form onSubmit={ask} className="space-y-5">
              <div>
                <label htmlFor="support-question" className={labelClass}>{started ? 'Your reply' : "What's going wrong?"}</label>
                <textarea
                  id="support-question"
                  ref={input}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={started ? sendOnEnter : undefined}
                  required
                  maxLength={MAX_QUESTION}
                  rows={started ? 2 : 4}
                  aria-describedby="support-note"
                  className={fieldClass}
                />
              </div>

              {!started && (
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
                <button type="submit" disabled={working || !text.trim() || (!chat && !check.token)} className={primaryButton}>
                  {started ? 'Send' : waitingForCheck && text.trim() ? 'One moment…' : 'Get help'}
                </button>
                {!answered && !working && (
                  <button type="button" className={`${textLink} text-sm`} onClick={() => openCase()}>Send it to a person instead</button>
                )}
                {started && left !== null && left <= 5 && (
                  <span className="text-xs text-gray-500">{left} {left === 1 ? 'message' : 'messages'} left in this chat</span>
                )}
              </div>
              <p id="support-note" className="text-xs text-gray-500">
                You are chatting with an AI assistant that answers from the {product.name} guide. It can be wrong. Leave out passwords, keys and pairing codes.{' '}
                <Link to="/privacy" className="underline hover:text-gray-700">How your messages are handled</Link>
              </p>
            </form>
          )}
        </>
      )}
    </div>
  )
}
