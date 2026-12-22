import { useState } from 'react'
import { Link } from 'react-router-dom'
import { failureReasons, reasonGroups, timeWindows } from '../../data/fishkeepingGuide'

// Full class names only (Tailwind scans the source).
const groupStyles = {
  teal: { border: 'border-l-teal-500', chip: 'bg-teal-100 text-teal-800' },
  amber: { border: 'border-l-amber-500', chip: 'bg-amber-100 text-amber-800' },
  sky: { border: 'border-l-sky-500', chip: 'bg-sky-100 text-sky-800' },
  rose: { border: 'border-l-rose-500', chip: 'bg-rose-100 text-rose-800' },
  violet: { border: 'border-l-violet-500', chip: 'bg-violet-100 text-violet-800' },
}

const levels = {
  2: { label: 'most likely', dot: 'h-5 w-5 bg-rose-500' },
  1: { label: 'possible', dot: 'h-3.5 w-3.5 bg-amber-300' },
  0: { label: 'less likely', dot: 'h-2 w-2 bg-gray-200' },
}

function Dot({ level }) {
  return <span aria-hidden="true" className={`inline-block rounded-full ${levels[level].dot}`} />
}

export default function FailureChart() {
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
      className="not-prose my-8 scroll-mt-24 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
    >
      <div className="px-6 pt-6 sm:px-8">
        <h3 id="failure-chart-title" className="text-xl font-bold text-gray-900 sm:text-2xl">
          Every reason, and its fix
        </h3>
        <p className="mt-2 text-gray-600">
          {failureReasons.length} reasons, when each one tends to strike, and the fix. Tap a row for the details.
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <ul className="flex flex-wrap gap-2" aria-label="Problem types">
            {Object.entries(reasonGroups).map(([key, group]) => (
              <li key={key} className={`rounded-full px-3 py-1 text-xs font-semibold ${groupStyles[group.color].chip}`}>
                {group.label}
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={toggleAll}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
          >
            {allOpen ? 'Collapse all' : 'Show all fixes'}
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-gray-500" aria-hidden="true">
          <span className="font-semibold text-gray-700">Likelihood:</span>
          {[2, 1, 0].map((level) => (
            <span key={level} className="inline-flex items-center gap-1.5">
              <Dot level={level} /> {levels[level].label}
            </span>
          ))}
        </div>
      </div>

      {/* Column headings (wide screens) */}
      <div
        className="mt-4 hidden border-y border-gray-100 bg-gray-50 px-6 py-2 text-xs font-semibold uppercase tracking-wide text-gray-500 md:grid md:grid-cols-[minmax(0,1fr)_repeat(3,6.5rem)_2rem] md:gap-2 sm:px-8"
        aria-hidden="true"
      >
        <span>Reason</span>
        {timeWindows.map((window) => (
          <span key={window.id} className="text-center">
            {window.label}
          </span>
        ))}
        <span />
      </div>

      <ul className="mt-4 divide-y divide-gray-100 border-t border-gray-100 md:mt-0 md:border-t-0">
        {failureReasons.map((reason) => {
          const group = reasonGroups[reason.group]
          const style = groupStyles[group.color]
          const open = openIds.has(reason.id)
          const panelId = `reason-${reason.id}`
          return (
            <li key={reason.id} className={`border-l-4 ${style.border}`}>
              <button
                type="button"
                onClick={() => toggle(reason.id)}
                aria-expanded={open}
                aria-controls={panelId}
                className="grid w-full grid-cols-[minmax(0,1fr)_1.5rem] items-center gap-x-2 gap-y-2 px-5 py-3.5 text-left transition-colors hover:bg-gray-50 focus-visible:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-400 sm:px-7 md:grid-cols-[minmax(0,1fr)_repeat(3,6.5rem)_2rem]"
              >
                <span>
                  <span className="block font-semibold text-gray-900">{reason.title}</span>
                  <span className="mt-0.5 block text-sm text-gray-500">{reason.problem}</span>
                </span>

                {/* Phase markers: a row under the title on phones, columns on wide screens */}
                <span className="order-3 col-span-2 flex items-center gap-4 md:order-none md:col-span-3 md:contents">
                  {timeWindows.map((window) => {
                    const level = reason.windows[window.id]
                    return (
                      <span
                        key={window.id}
                        className="flex items-center justify-center gap-2 text-xs text-gray-500 md:h-6"
                      >
                        <Dot level={level} />
                        <span className="md:hidden">{window.label}</span>
                        <span className="sr-only">
                          {window.label}: {levels[level].label}
                        </span>
                      </span>
                    )
                  })}
                </span>

                <span
                  aria-hidden="true"
                  className={`flex h-6 w-6 items-center justify-center text-gray-400 transition-transform ${
                    open ? 'rotate-180' : ''
                  }`}
                >
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </span>
              </button>

              {open && (
                <div id={panelId} className="bg-gray-50 px-5 pb-5 pt-4 sm:px-7">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wide text-rose-700">What it does</h4>
                      <p className="mt-1 text-sm text-gray-700">{reason.effect}</p>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                        You will know it is working when
                      </h4>
                      <p className="mt-1 text-sm text-gray-700">{reason.success}</p>
                    </div>
                  </div>
                  <h4 className="mt-4 text-xs font-semibold uppercase tracking-wide text-primary-700">The fix</h4>
                  <ul className="mt-1 space-y-1.5 text-sm text-gray-700">
                    {reason.fixes.map((fix) => (
                      <li key={fix} className="flex items-start gap-2">
                        <svg
                          className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-500"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={3}
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                        </svg>
                        <span>{fix}</span>
                      </li>
                    ))}
                  </ul>
                  {reason.readMore && (
                    <Link
                      to={reason.readMore.to}
                      className="mt-4 inline-block text-sm font-medium text-primary-700 underline underline-offset-2 hover:text-primary-800"
                    >
                      Read more: {reason.readMore.label}
                    </Link>
                  )}
                </div>
              )}
            </li>
          )
        })}
      </ul>

      <p className="border-t border-gray-100 bg-gray-50 px-6 py-4 text-xs text-gray-500 sm:px-8">
        Likelihood reflects common hobby experience, not measured data. We could not find a published breakdown of why
        beginners fail, so treat the timing as a guide to where to be careful, not as statistics.
      </p>
    </section>
  )
}
