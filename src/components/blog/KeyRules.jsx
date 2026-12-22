import { keyRules } from '../../data/fishkeepingGuide'

// Simple outline icons, drawn on a 24 x 24 grid.
const icons = {
  cycle:
    'M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99',
  test: 'M9 3h6M10 3v5.5L5.2 17.6A2 2 0 007 20.5h10a2 2 0 001.8-2.9L14 8.5V3M7.6 14.5h8.8',
  tank: 'M3.5 5.5h17v13h-17zM3.5 10h17M8 14.5h.01M12 13h.01M15.5 15h.01',
  fish: 'M3 12c2.2-3.6 5.4-5.2 8.6-5.2 2.4 0 4.2 1.1 5.4 2.6L21 7v10l-4-2.4c-1.2 1.5-3 2.6-5.4 2.6C8.4 17.2 5.2 15.6 3 12zM7.5 11h.01',
  routine:
    'M6.75 3v2.25M17.25 3v2.25M3 8.25h18M4.5 5.25h15a1.5 1.5 0 011.5 1.5v12a1.5 1.5 0 01-1.5 1.5h-15A1.5 1.5 0 013 18.75v-12a1.5 1.5 0 011.5-1.5zM9 14l2 2 4-4',
}

// The whole guide in five lines, shown right after the introduction.
export default function KeyRules() {
  return (
    <section
      id="key-rules"
      aria-labelledby="key-rules-title"
      className="not-prose my-8 scroll-mt-24 rounded-2xl border border-primary-100 bg-gradient-to-br from-primary-50 to-white p-6 shadow-sm sm:p-8"
    >
      <h3 id="key-rules-title" className="text-xl font-bold text-gray-900 sm:text-2xl">
        Five habits to build from day one
      </h3>
      <p className="mt-1 text-gray-600">If you only read one part of this guide, read this. Each habit is explained below.</p>

      <ol className="mt-6 space-y-3">
        {keyRules.map((rule, index) => (
          <li key={rule.id} className="flex items-start gap-4 rounded-xl border border-white bg-white p-4 shadow-sm">
            <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-primary-100 text-primary-700">
              <svg
                className="h-6 w-6"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.6}
                strokeLinecap="round"
                strokeLinejoin="round"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d={icons[rule.icon]} />
              </svg>
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-primary-700">Habit {index + 1}</p>
              <p className="font-semibold text-gray-900">{rule.title}</p>
              <p className="mt-0.5 text-gray-600">{rule.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
