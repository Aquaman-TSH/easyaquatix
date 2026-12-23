import { scrollToId } from './scrollToId'

export default function TableOfContents({ headings = [] }) {
  if (headings.length === 0) return null
  return (
    <nav aria-label="In this guide" className="not-prose my-8 rounded-2xl border border-gray-200 bg-gray-50 p-5">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-700">In this guide</h2>
      <ol className="mt-3 grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
        {headings.map((heading, index) => (
          <li key={heading.id} className="flex gap-2 text-sm">
            <span className="w-5 flex-shrink-0 text-right font-semibold text-primary-600" aria-hidden="true">
              {index + 1}.
            </span>
            <a
              href={`#${heading.id}`}
              onClick={(event) => {
                event.preventDefault()
                scrollToId(heading.id)
              }}
              className="text-gray-700 underline-offset-2 hover:text-primary-700 hover:underline"
            >
              {heading.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  )
}
