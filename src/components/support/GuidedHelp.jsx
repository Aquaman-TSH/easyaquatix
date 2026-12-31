import { useEffect, useRef, useState } from 'react'
import { ENDS, handoverFrom, loadTrail, nextAfter, saveTrail, startOf, stepAt } from '../../services/supportGuided'
import AnswerText from './AnswerText'
import { quietButton, textLink } from './fields'

const choiceClass =
  'flex w-full items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white px-4 py-3 text-left text-sm font-medium text-gray-900 hover:border-primary-400 hover:bg-primary-50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500'

const Arrow = () => (
  <svg aria-hidden="true" className="h-4 w-4 shrink-0 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
  </svg>
)

function Choices({ items }) {
  return (
    <ul className="space-y-2">
      {items.map(({ label, onClick }) => (
        <li key={label}>
          <button type="button" className={choiceClass} onClick={onClick}>{label}<Arrow /></button>
        </li>
      ))}
    </ul>
  )
}

/**
 * Common problems, solved by answering questions with buttons. No AI is used, so it costs
 * nothing and works while the assistant is off. `onHandover` gets what was tried.
 */
export default function GuidedHelp({ product, assistantOff, onHandover }) {
  const { guided } = product
  // This component is only shown in the browser, so it may look for earlier steps right away.
  const [earlier] = useState(() => loadTrail(product))
  const [start, setStart] = useState(earlier?.[0].at ?? null)
  const [trail, setTrail] = useState(earlier ?? [])
  const heading = useRef(null)
  const moved = useRef(false)

  const last = trail.at(-1)
  const at = last ? nextAfter(guided, last.at, last.choice) : start

  // The button that was pressed is gone, so hand the focus to the new heading.
  useEffect(() => {
    if (moved.current) heading.current?.focus()
  }, [at, trail.length])

  const go = (from, answers) => {
    moved.current = true
    setStart(from)
    setTrail(answers)
    saveTrail(product, answers)
  }

  const handOver = (answers) => onHandover(start ? handoverFrom(guided, start, answers) : { text: '', tried: '' })

  const choose = (choice) => {
    const answers = [...trail, { at, choice }]
    const next = nextAfter(guided, at, choice)
    if (next === 'help') return handOver(answers)
    go(start, answers)
    if (ENDS.includes(next)) saveTrail(product, []) // solved, so do not come back to it
  }

  const person = assistantOff ? 'Send it to a person' : 'Ask the assistant'

  if (!at) {
    return (
      <div className="space-y-5">
        <div>
          <h3 ref={heading} tabIndex={-1} className="scroll-mt-28 text-lg font-semibold text-gray-900 focus:outline-none">What is going wrong?</h3>
          <p className="mt-1 text-sm text-gray-600">Answer a few questions and we lead you to the fix, one step at a time.</p>
        </div>
        <button
          type="button"
          onClick={() => go(startOf(guided.urgent), [])}
          className="flex w-full items-center justify-between gap-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-left text-sm text-amber-900 hover:bg-amber-100 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
        >
          <span><span className="block font-semibold">{guided.urgent.title}</span>{guided.urgent.summary}</span>
          <Arrow />
        </button>
        <Choices
          items={[
            ...guided.checks.map((check) => ({ label: check.title, onClick: () => go(startOf(check), []) })),
            { label: 'Something else', onClick: () => handOver([]) },
          ]}
        />
        {product.log && !assistantOff && (
          <p className="text-sm text-gray-700">
            Did you copy or save a report or a log in the app?{' '}
            <button type="button" className={textLink} onClick={() => onHandover({ report: 'any' })}>Give it to the assistant</button>
          </p>
        )}
      </div>
    )
  }

  if (at === 'fixed') {
    return (
      <div className="space-y-5">
        <div role="status">
          <h3 ref={heading} tabIndex={-1} className="scroll-mt-28 text-lg font-semibold text-gray-900 focus:outline-none">Good to hear</h3>
          <p className="mt-1 text-sm text-gray-700">If it comes back, you can go through the steps again, or ask for more help.</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <button type="button" className={quietButton} onClick={() => go(null, [])}>Back to common problems</button>
          <button type="button" className={`${textLink} text-sm`} onClick={() => handOver(trail)}>{person}</button>
        </div>
      </div>
    )
  }

  const { check, step } = stepAt(guided, at)
  const [guideId, guideTitle] = step.guide ?? []

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1 text-sm text-gray-600">
        <span>{check.title} · Step {trail.length + 1}</span>
        <button type="button" className={textLink} onClick={() => go(null, [])}>Common problems</button>
      </div>
      <div ref={heading} tabIndex={-1} className="scroll-mt-28 space-y-4 text-sm text-gray-700 focus:outline-none">
        {step.text && <AnswerText message={{ text: step.text }} />}
        {guideId && (
          <p>
            <a href={product.guideUrl(guideId)} target="_blank" rel="noopener noreferrer" className={`${textLink} text-xs`}>Guide: {guideTitle}</a>
          </p>
        )}
        <h3 className="text-base font-semibold text-gray-900">{step.ask}</h3>
      </div>
      <Choices items={step.choices.map(([label]) => ({ label, onClick: () => choose(label) }))} />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-sm">
        <button type="button" className={quietButton} onClick={() => (trail.length ? go(start, trail.slice(0, -1)) : go(null, []))}>Back</button>
        <button type="button" className={textLink} onClick={() => handOver(trail)}>{person} instead</button>
      </div>
    </div>
  )
}
