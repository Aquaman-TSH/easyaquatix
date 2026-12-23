import { successPlan } from '../../data/fishkeepingGuide'

// Full class names only (Tailwind scans the source).
const colors = {
  teal: { bar: 'bg-teal-500', chip: 'bg-teal-100 text-teal-800', check: 'text-teal-500' },
  sky: { bar: 'bg-sky-500', chip: 'bg-sky-100 text-sky-800', check: 'text-sky-500' },
  emerald: { bar: 'bg-emerald-500', chip: 'bg-emerald-100 text-emerald-800', check: 'text-emerald-500' },
  amber: { bar: 'bg-amber-500', chip: 'bg-amber-100 text-amber-800', check: 'text-amber-500' },
  violet: { bar: 'bg-violet-500', chip: 'bg-violet-100 text-violet-800', check: 'text-violet-500' },
}

export default function SuccessPlan() {
  return (
    <section id="success-plan" aria-labelledby="success-plan-title" className="not-prose my-8 scroll-mt-24">
      <h3 id="success-plan-title" className="text-xl font-bold text-gray-900 sm:text-2xl">
        Month by month
      </h3>
      <ol className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-1">
        {successPlan.map((phase, index) => {
          const color = colors[phase.color]
          return (
            <li
              key={phase.id}
              className="relative overflow-hidden rounded-2xl border border-gray-200 bg-white p-5 pl-7 shadow-sm"
            >
              <span className={`absolute inset-y-0 left-0 w-2 ${color.bar}`} aria-hidden="true" />
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold ${color.chip}`}
                  aria-hidden="true"
                >
                  {index + 1}
                </span>
                <span className={`rounded-full px-3 py-0.5 text-xs font-semibold ${color.chip}`}>{phase.when}</span>
              </div>
              <h4 className="mt-2 text-lg font-semibold text-gray-900">{phase.title}</h4>
              <ul className="mt-2 space-y-1.5 text-sm text-gray-700">
                {phase.steps.map((step) => (
                  <li key={step} className="flex items-start gap-2">
                    <svg
                      className={`mt-0.5 h-4 w-4 flex-shrink-0 ${color.check}`}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={3}
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                    </svg>
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
