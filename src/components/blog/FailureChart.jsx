import { useState } from 'react'
import { Link } from 'react-router-dom'
import { failureReasons, reasonGroups, reasonsByPhase, timeWindows } from '../../data/fishkeepingGuide'

// "Every reason, and its fix": the 12 reasons laid out as a timeline of your first six months. Each
// reason sits under the stage where it is most likely to strike, and its card shows the problem and the
// fix straight away. The rest (what it does, the full fix, when else it strikes) opens under "More details".
// One hue only, darker meaning more likely, and every shade also carries a word so colour is never the
// only cue. Full class names only (Tailwind scans the source).

const levels = {
  2: { label: 'Most likely', cell: 'bg-primary-700 text-white' },
  1: { label: 'Possible', cell: 'bg-primary-100 text-primary-900' },
  0: { label: 'Less likely', cell: 'bg-gray-100 text-gray-600' },
}

function CheckIcon({ className }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  )
}

// Where one reason sits across the three stages: one full-width row per stage, shaded by how likely it is
// and also saying so in words. Rows (not side-by-side cells) so the labels never wrap, even on a phone.
function WhenItStrikes({ reason }) {
  return (
    <div>
      <h6 className="text-xs font-semibold uppercase tracking-wide text-gray-600">When it strikes</h6>
      <ul className="mt-1.5 space-y-1">
        {timeWindows.map((window) => {
          const level = levels[reason.windows[window.id]]
          return (
            <li key={window.id} className={`flex items-center justify-between gap-3 rounded-md px-3 py-1.5 text-xs ${level.cell}`}>
              <span className="font-semibold">{window.label}</span>
              <span>{level.label}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function ReasonCard({ reason, open, onToggle }) {
  const group = reasonGroups[reason.group]
  const panelId = `reason-${reason.id}`
  return (
    <li>
      <article className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">{group.label}</p>
        <h5 className="mt-1 text-base font-semibold leading-snug text-gray-900">{reason.title}</h5>
        <p className="mt-1 text-sm text-gray-600">{reason.problem}</p>
        {reason.also.length > 0 && (
          <p className="mt-2 text-xs font-medium text-gray-700">
            Also very likely in {reason.also.map((window) => window.label).join(' and ')}
          </p>
        )}

        <div className="mt-3 flex items-start gap-2 rounded-lg border border-primary-200 bg-primary-50 p-3">
          <CheckIcon className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary-700" />
          <p className="text-sm text-gray-900">
            <span className="font-semibold text-primary-800">Fix: </span>
            {reason.quickFix}
          </p>
        </div>

        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={panelId}
          className="mt-3 inline-flex items-center gap-1 rounded text-sm font-medium text-primary-700 hover:text-primary-800 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
        >
          {open ? 'Hide details' : 'More details'}
          <svg
            className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            strokeWidth={2.5}
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {open && (
          <div id={panelId} className="mt-3 space-y-4 border-t border-gray-100 pt-3">
            <div>
              <h6 className="text-xs font-semibold uppercase tracking-wide text-rose-700">What it does</h6>
              <p className="mt-1 text-sm text-gray-700">{reason.effect}</p>
            </div>
            <div>
              <h6 className="text-xs font-semibold uppercase tracking-wide text-primary-700">The full fix</h6>
              <ul className="mt-1 space-y-1.5 text-sm text-gray-700">
                {reason.fixes.map((fix) => (
                  <li key={fix} className="flex items-start gap-2">
                    <CheckIcon className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600" />
                    <span>{fix}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h6 className="text-xs font-semibold uppercase tracking-wide text-emerald-700">You will know it is working when</h6>
              <p className="mt-1 text-sm text-gray-700">{reason.success}</p>
            </div>
            <WhenItStrikes reason={reason} />
            {reason.readMore && (
              <Link
                to={reason.readMore.to}
                className="inline-block text-sm font-medium text-primary-700 underline underline-offset-2 hover:text-primary-800"
              >
                Read more: {reason.readMore.label}
              </Link>
            )}
          </div>
        )}
      </article>
    </li>
  )
}

export default function FailureChart() {
  const phases = reasonsByPhase()
  const [openIds, setOpenIds] = useState(() => new Set())
  const allOpen = openIds.size === failureReasons.length

  const toggle = (id) =>
    setOpenIds((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const toggleAll = () => setOpenIds(allOpen ? new Set() : new Set(failureReasons.map((r) => r.id)))

  return (
    <section
      id="failure-chart"
      aria-labelledby="failure-chart-title"
      className="not-prose my-8 scroll-mt-24 overflow-hidden rounded-2xl border border-gray-200 bg-gray-50 shadow-sm"
    >
      <div className="bg-white px-5 pb-5 pt-6 sm:px-8">
        <h3 id="failure-chart-title" className="text-xl font-bold text-gray-900 sm:text-2xl">
          Every reason, and its fix
        </h3>
        <p className="mt-2 text-gray-600">
          {failureReasons.length} reasons, in the order they tend to strike during your first six months. Each card shows
          the problem and the fix.
        </p>
        <button
          type="button"
          onClick={toggleAll}
          className="mt-4 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
        >
          {allOpen ? 'Hide all details' : 'Show all details'}
        </button>
      </div>

      <ol className="relative space-y-8 border-t border-gray-200 px-5 py-6 sm:px-8">
        {phases.map((phase, index) => (
          <li key={phase.id} className="relative pl-12" aria-labelledby={`phase-${phase.id}`}>
            {/* The rail that joins this stage's marker to the next one; the last stage has none */}
            {index < phases.length - 1 && (
              <span aria-hidden="true" className="absolute -bottom-8 left-[1.0625rem] top-9 w-0.5 bg-primary-200" />
            )}
            <span
              aria-hidden="true"
              className={`absolute left-0 top-0 flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold ring-4 ring-gray-50 ${
                phase.id === 'any-time' ? 'bg-gray-500 text-white' : 'bg-primary-700 text-white'
              }`}
            >
              {phase.id === 'any-time' ? '∞' : index + 1}
            </span>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
              <h4 id={`phase-${phase.id}`} className="text-lg font-bold text-gray-900">
                {phase.label}
              </h4>
              <p className="text-sm text-gray-600">{phase.hint}</p>
              <p className="text-xs font-medium text-gray-500 sm:ml-auto">
                {phase.reasons.length} {phase.reasons.length === 1 ? 'reason' : 'reasons'}
              </p>
            </div>
            <ul className="mt-3 grid items-start gap-3 sm:grid-cols-2">
              {phase.reasons.map((reason) => (
                <ReasonCard key={reason.id} reason={reason} open={openIds.has(reason.id)} onToggle={() => toggle(reason.id)} />
              ))}
            </ul>
          </li>
        ))}
      </ol>

      <p className="border-t border-gray-200 bg-white px-5 py-4 text-xs text-gray-500 sm:px-8">
        The timing reflects common hobby experience, not measured data. We could not find a published breakdown of why
        beginners fail, so treat it as a guide to where to be careful, not as statistics.
      </p>
    </section>
  )
}
