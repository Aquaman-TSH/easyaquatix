import { evidence } from '../../data/fishkeepingGuide'

// The honest answer to "how many beginners fail?": no reliable published number exists,
// and the figures that circulate online cannot be traced to a survey.
export default function EvidenceCheck() {
  const study = evidence.studies[0]

  return (
    <section
      id="beginner-evidence"
      aria-labelledby="evidence-title"
      className="not-prose my-8 scroll-mt-24 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
    >
      <div className="border-b border-amber-200 bg-amber-50 px-6 py-5 sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-amber-700">Fact check</p>
        <h3 id="evidence-title" className="mt-1 text-xl font-bold text-gray-900 sm:text-2xl">
          How many beginners fail? There is no reliable number.
        </h3>
        <p className="mt-2 text-gray-700">
          We looked for a published first-month or first-six-month failure rate for new fish keepers and could not find
          one. Last checked {evidence.checked}.
        </p>
      </div>

      <div className="grid gap-6 px-6 py-6 sm:px-8 md:grid-cols-2">
        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wide text-gray-700">Figures you will see online</h4>
          <ul className="mt-3 space-y-3">
            {evidence.unverifiedClaims.map((claim) => (
              <li key={claim} className="rounded-xl border border-gray-200 bg-gray-50 p-3">
                <p className="text-gray-800">&ldquo;{claim}&rdquo;</p>
                <span className="mt-2 inline-block rounded-full bg-gray-200 px-2.5 py-0.5 text-xs font-semibold text-gray-700">
                  No source found
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-gray-500">
            We could not trace any of these to a survey with a stated sample or method. They come from forum posts and
            unsourced articles, so we do not repeat them as fact.
          </p>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wide text-gray-700">What we can say</h4>
          <ul className="mt-3 space-y-3 text-gray-700">
            <li className="flex items-start gap-2">
              <span className="mt-2 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-primary-500" aria-hidden="true" />
              <span>
                Hobbyist guides and retailer advice consistently point to new tanks that have not cycled as the leading
                cause of early losses: ammonia and nitrite poison the fish.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-2 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-primary-500" aria-hidden="true" />
              <span>
                The causes are well known and preventable. That is what the rest of this guide is about, and it matters
                more than any percentage.
              </span>
            </li>
          </ul>

          <div className="mt-4 rounded-xl border border-primary-200 bg-primary-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary-700">A study we can cite</p>
            <p className="mt-1 text-sm text-gray-800">{study.summary}</p>
            <p className="mt-2 text-sm font-medium text-gray-900">{study.takeaway}</p>
            <p className="mt-2 text-xs text-gray-500">
              {study.citation}{' '}
              <a
                href={study.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-primary-700 underline underline-offset-2 hover:text-primary-800"
              >
                Read the abstract
              </a>
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
