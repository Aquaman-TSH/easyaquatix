import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { describeVerdict, isComplete, POINTS_PER_QUESTION, questions, scoreQuiz, scoringRules } from '../../data/fishkeepingQuiz'
import { scrollToId } from './scrollToId'

// Full class names only (Tailwind scans the source, so they cannot be built from strings).
const tones = {
  success: {
    ring: 'text-emerald-500',
    badge: 'bg-emerald-100 text-emerald-800',
    panel: 'border-emerald-200 bg-emerald-50',
    icon: 'M4.5 12.75l6 6 9-13.5',
  },
  caution: {
    ring: 'text-amber-500',
    badge: 'bg-amber-100 text-amber-800',
    panel: 'border-amber-200 bg-amber-50',
    icon: 'M12 9v3.75m0 3.75h.008M10.29 3.86l-8.4 14.55A1.5 1.5 0 003.19 20.5h17.62a1.5 1.5 0 001.3-2.09l-8.4-14.55a1.5 1.5 0 00-2.42 0z',
  },
  stop: {
    ring: 'text-rose-500',
    badge: 'bg-rose-100 text-rose-800',
    panel: 'border-rose-200 bg-rose-50',
    icon: 'M6 18L18 6M6 6l12 12',
  },
}

const redFlagWord = (count) => (count === 1 ? 'red flag' : 'red flags')

// Shown only with the result, never before or during the quiz, so knowing how it is scored cannot
// nudge anyone's answers. Explains the score, marks where it falls, and which rule applied.
function HowDecided({ result }) {
  const rules = scoringRules()
  const flags = result.redFlags.length
  const values = rules.total + 1
  const flagsLow = rules.readyMaxRedFlags + 1
  const flagsHigh = rules.notYetMinRedFlags - 1
  const midFlags = flagsLow === flagsHigh ? `${flagsLow} red flags` : `${flagsLow} to ${flagsHigh} red flags`

  const bands = [
    { id: 'notyet', name: 'Not right yet', from: 0, to: rules.notYetMax, bar: 'bg-rose-400', text: 'text-rose-800' },
    { id: 'almost', name: 'Homework first', from: rules.homeworkMin, to: rules.homeworkMax, bar: 'bg-amber-400', text: 'text-amber-800' },
    { id: 'ready', name: 'Set up to succeed', from: rules.readyMin, to: rules.total, bar: 'bg-emerald-500', text: 'text-emerald-800' },
  ]
  const width = (band) => `${((band.to - band.from + 1) / values) * 100}%`
  // Centre the "You" label over the score, but near either end of the bar keep it inside the card
  // and let its pointer (an 8px arrow) slide to the score instead of the label's middle.
  const markerPercent = ((result.score + 0.5) / values) * 100
  const nearEnd = markerPercent > 88 ? 'right' : markerPercent < 12 ? 'left' : 'middle'
  const markerShift = { right: 'translateX(calc(-100% + 4px))', left: 'translateX(-4px)', middle: 'translateX(-50%)' }[nearEnd]
  const markerArrow = { right: 'ml-auto', left: 'mr-auto', middle: 'mx-auto' }[nearEnd]
  const rows = [
    {
      id: 'ready',
      name: 'Set up to succeed',
      color: 'text-emerald-700',
      rule: `${rules.readyMin} to ${rules.total} points, with no more than ${rules.readyMaxRedFlags} ${redFlagWord(rules.readyMaxRedFlags)}.`,
    },
    {
      id: 'almost',
      name: 'Homework first',
      color: 'text-amber-700',
      rule: `${rules.homeworkMin} to ${rules.homeworkMax} points, or ${rules.readyMin} to ${rules.total} points with ${midFlags}.`,
    },
    {
      id: 'notyet',
      name: 'Not right yet',
      color: 'text-rose-700',
      rule: `${rules.notYetMax} points or fewer, or ${rules.notYetMinRedFlags} or more red flags at any score.`,
    },
  ]

  return (
    <div id="how-decided" className="mt-8 rounded-xl border border-gray-200 bg-white p-5">
      <h4 className="text-sm font-semibold uppercase tracking-wide text-gray-700">How your result was decided</h4>
      <p className="mt-2 text-sm text-gray-700">
        You scored {result.score} out of {result.max} and had {flags} {redFlagWord(flags)}. Each answer is worth 0 to{' '}
        {POINTS_PER_QUESTION} points. An answer worth 0 is a red flag
        {rules.softZeroTopics.length > 0 && <>, except on {rules.softZeroTopics.join(' and ')}, where it is listed with advice but does not count</>}.
      </p>

      <div
        className="relative mt-8"
        role="img"
        aria-label={`Your score of ${result.score} on a scale of 0 to ${rules.total}. ${bands
          .map((band) => `${band.name}: ${band.from} to ${band.to}`)
          .join('. ')}.`}
      >
        <div className="absolute -top-6 whitespace-nowrap" style={{ left: `${markerPercent}%`, transform: markerShift }} aria-hidden="true">
          <span className="block rounded bg-gray-900 px-1.5 py-0.5 text-[11px] font-semibold leading-none text-white">
            You: {result.score}
          </span>
          <span className={`block h-0 w-0 border-x-4 border-t-4 border-x-transparent border-t-gray-900 ${markerArrow}`} />
        </div>
        <div className="flex h-3 overflow-hidden rounded-full" aria-hidden="true">
          {bands.map((band) => (
            <div key={band.id} className={band.bar} style={{ width: width(band) }} />
          ))}
        </div>
        <div className="mt-1.5 flex text-xs font-semibold" aria-hidden="true">
          {bands.map((band) => (
            <div key={band.id} className={band.text} style={{ width: width(band) }}>
              {band.from}–{band.to}
            </div>
          ))}
        </div>
      </div>

      <ul className="mt-4 space-y-2 text-sm text-gray-700">
        {rows.map((row) => {
          const applies = row.id === result.verdict
          return (
            <li
              key={row.id}
              className={`rounded-lg px-3 py-2 ${applies ? 'bg-gray-50 ring-1 ring-gray-300' : ''}`}
              aria-current={applies ? 'true' : undefined}
            >
              <span className={`font-semibold ${row.color}`}>{row.name}:</span> {row.rule}
              {applies && <span className="ml-2 rounded-full bg-gray-900 px-2 py-0.5 text-xs font-semibold text-white">Your result</span>}
            </li>
          )
        })}
      </ul>
      <p className="mt-3 text-xs text-gray-500">
        Red flags can hold a good score back, so a high score with several red flags does not always earn the top result.
      </p>
    </div>
  )
}

function ScoreRing({ percent, score, max, tone }) {
  const radius = 52
  const circumference = 2 * Math.PI * radius
  return (
    <div className="relative w-32 h-32 flex-shrink-0" role="img" aria-label={`Score ${score} out of ${max}`}>
      <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
        <circle cx="60" cy="60" r={radius} fill="none" strokeWidth="10" className="stroke-gray-200" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          className={`stroke-current ${tone.ring}`}
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - percent / 100)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold text-gray-900">{score}</span>
        <span className="text-xs font-medium text-gray-500">out of {max}</span>
      </div>
    </div>
  )
}

export default function FishkeepingQuiz() {
  const [answers, setAnswers] = useState({})
  const [step, setStep] = useState(0)
  const [showResult, setShowResult] = useState(false)
  const resultHeadingRef = useRef(null)
  const legendRef = useRef(null)
  const firstRender = useRef(true)

  const question = questions[step]
  const isLast = step === questions.length - 1
  const answered = Number.isInteger(answers[question.id])
  const answeredCount = questions.filter((q) => Number.isInteger(answers[q.id])).length
  const result = showResult ? scoreQuiz(answers) : null

  // Keyboard and screen-reader users: move focus to the new question or the result.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    if (showResult) resultHeadingRef.current?.focus()
    else legendRef.current?.focus()
  }, [step, showResult])

  const choose = (index) => setAnswers((current) => ({ ...current, [question.id]: index }))

  const next = () => {
    if (!answered) return
    if (!isLast) setStep(step + 1)
    else if (isComplete(answers)) setShowResult(true)
  }

  const restart = () => {
    setAnswers({})
    setStep(0)
    setShowResult(false)
  }

  const jump = (id) => (event) => {
    event.preventDefault()
    scrollToId(id)
  }

  return (
    <section
      id="is-fish-keeping-for-me"
      aria-labelledby="quiz-title"
      className="not-prose my-10 scroll-mt-24 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
    >
      <div className="bg-gradient-to-br from-[#0a1628] via-[#0e2a4a] to-[#0f3a5a] px-6 py-7 text-white sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary-200">One-minute self-check</p>
        <h2 id="quiz-title" className="mt-1 text-2xl font-bold sm:text-3xl">
          Is fish keeping for me?
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-primary-100 sm:text-base">
          Answer {questions.length} honest questions and get a straight answer: whether you are set up to succeed, or
          whether it is kinder to wait. Your answers stay in your browser. Nothing is saved or sent.
        </p>
      </div>

      <div className="px-6 py-6 sm:px-8 sm:py-8">
        {!showResult && (
          <div>
            <div className="mb-5">
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="font-semibold text-gray-900">
                  Question {step + 1} of {questions.length}
                </span>
                <span className="rounded-full bg-primary-100 px-3 py-0.5 text-xs font-semibold text-primary-700">
                  {question.topic}
                </span>
              </div>
              <div
                className="h-2 overflow-hidden rounded-full bg-gray-100"
                role="progressbar"
                aria-label="Quiz progress"
                aria-valuemin={0}
                aria-valuemax={questions.length}
                aria-valuenow={answeredCount}
              >
                <div
                  className="h-full rounded-full bg-primary-500 transition-all duration-300"
                  style={{ width: `${(answeredCount / questions.length) * 100}%` }}
                />
              </div>
            </div>

            <fieldset>
              <legend
                ref={legendRef}
                tabIndex={-1}
                className="text-lg font-semibold leading-snug text-gray-900 focus:outline-none"
              >
                {question.question}
              </legend>
              <p className="mt-2 text-sm text-gray-500">{question.why}</p>

              <div className="mt-5 space-y-3">
                {question.options.map((option, index) => {
                  const inputId = `quiz-${question.id}-${index}`
                  return (
                    <div key={inputId}>
                      <input
                        id={inputId}
                        type="radio"
                        name={`quiz-${question.id}`}
                        className="peer sr-only"
                        checked={answers[question.id] === index}
                        onChange={() => choose(index)}
                      />
                      <label
                        htmlFor={inputId}
                        className="flex cursor-pointer items-start gap-3 rounded-xl border-2 border-gray-200 bg-white px-4 py-3 text-gray-700 transition-colors hover:border-primary-300 peer-checked:border-primary-500 peer-checked:bg-primary-50 peer-checked:text-gray-900 peer-focus-visible:ring-2 peer-focus-visible:ring-primary-400 peer-focus-visible:ring-offset-2"
                      >
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border-2 ${
                            answers[question.id] === index ? 'border-primary-500 bg-primary-500' : 'border-gray-300'
                          }`}
                        >
                          {answers[question.id] === index && <span className="h-2 w-2 rounded-full bg-white" />}
                        </span>
                        <span>{option.label}</span>
                      </label>
                    </div>
                  )
                })}
              </div>
            </fieldset>

            <div className="mt-6 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                disabled={step === 0}
                className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Back
              </button>
              <button
                type="button"
                onClick={next}
                disabled={!answered}
                className="rounded-lg bg-primary-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-700 disabled:cursor-not-allowed disabled:bg-gray-300"
              >
                {isLast ? 'See my result' : 'Next question'}
              </button>
            </div>
          </div>
        )}

        {result && (
          <div aria-live="polite">
            {(() => {
              const verdict = describeVerdict(result)
              const tone = tones[verdict.tone]
              return (
                <>
                  <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
                    <ScoreRing percent={result.percent} score={result.score} max={result.max} tone={tone} />
                    <div className="text-center sm:text-left">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${tone.badge}`}
                      >
                        <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" d={tone.icon} />
                        </svg>
                        Your result
                      </span>
                      <h3
                        ref={resultHeadingRef}
                        tabIndex={-1}
                        className="mt-2 text-2xl font-bold text-gray-900 focus:outline-none"
                      >
                        {verdict.headline}
                      </h3>
                      <p className="mt-2 text-gray-600">{verdict.summary}</p>
                    </div>
                  </div>

                  <div className={`mt-6 rounded-xl border p-5 ${tone.panel}`}>
                    <h4 className="text-sm font-semibold uppercase tracking-wide text-gray-700">What to do next</h4>
                    <ul className="mt-3 space-y-2 text-gray-700">
                      {verdict.nextSteps.map((stepText) => (
                        <li key={stepText} className="flex items-start gap-2">
                          <span className="mt-2 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-gray-500" aria-hidden="true" />
                          <span>{stepText}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {result.workOn.length > 0 && (
                    <div className="mt-6">
                      <h4 className="text-sm font-semibold uppercase tracking-wide text-gray-700">
                        Areas to work on
                      </h4>
                      <ul className="mt-3 space-y-3">
                        {result.workOn.map((item) => (
                          <li key={item.id} className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-gray-900">{item.topic}</span>
                              {item.redFlag && (
                                <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-700">
                                  Red flag
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-sm text-gray-500">You answered: {item.answer}</p>
                            <p className="mt-2 text-sm text-gray-700">{item.fix}</p>
                            {item.readMore && (
                              <Link
                                to={item.readMore.to}
                                className="mt-2 inline-block text-sm font-medium text-primary-700 underline underline-offset-2 hover:text-primary-800"
                              >
                                Read: {item.readMore.label}
                              </Link>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {result.strengths.length > 0 && (
                    <div className="mt-6">
                      <h4 className="text-sm font-semibold uppercase tracking-wide text-gray-700">Your strengths</h4>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {result.strengths.map((item) => (
                          <span
                            key={item.id}
                            className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-medium text-emerald-800"
                          >
                            {item.topic}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <HowDecided result={result} />

                  <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-gray-100 pt-6">
                    <button
                      type="button"
                      onClick={restart}
                      className="rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50"
                    >
                      Retake the quiz
                    </button>
                    <a
                      href="#failure-chart"
                      onClick={jump('failure-chart')}
                      className="rounded-lg bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-700"
                    >
                      Why beginners fail
                    </a>
                    {result.verdict !== 'notyet' && (
                      <a
                        href="#success-plan"
                        onClick={jump('success-plan')}
                        className="rounded-lg bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-700"
                      >
                        The first six months
                      </a>
                    )}
                    {result.verdict === 'notyet' && (
                      <Link
                        to="/blog/10-common-beginner-fishkeeping-mistakes"
                        className="rounded-lg bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-700"
                      >
                        See what trips beginners up
                      </Link>
                    )}
                  </div>
                  <p className="mt-4 text-xs text-gray-400">
                    This quiz is a self-check written by the Easy Aquatix team, not a scientific test. It points at the
                    habits that matter most ({POINTS_PER_QUESTION} points per question, {result.max} in total) and
                    cannot predict how your tank will go.
                  </p>
                </>
              )
            })()}
          </div>
        )}
      </div>
    </section>
  )
}
