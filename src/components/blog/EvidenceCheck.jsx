import { evidence } from '../../data/fishkeepingGuide'

// The honest answer to "how many beginners fail?": the figures people quote are anecdotal.
// They circulate in the hobby but cannot be traced to a study we can verify. Swap this panel
// for real numbers if a study measuring them is published (see evidence in fishkeepingGuide.js).
export default function EvidenceCheck() {
  const study = evidence.studies[0]

  return (
    <section
      id="beginner-evidence"
      aria-labelledby="evidence-title"
      className="not-prose my-8 scroll-mt-24 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
    >
      <div className="border-b border-amber-200 bg-amber-50 px-6 py-5 sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-amber-700">About the numbers</p>
        <h3 id="evidence-title" className="mt-1 text-xl font-bold text-gray-900 sm:text-2xl">
          How many beginners fail? The figures you hear are anecdotal.
        </h3>
        <p className="mt-2 text-gray-700">
          People in the hobby often say that most newcomers give up within a year or two. Those figures are anecdotal:
          they are repeated on forums and blogs, and we cannot trace them to a study we can verify. Treat them as a sign
          that beginners struggle, not as a measurement. We will update this section if a study with real numbers is
          published.
        </p>
        <p className="mt-2 text-xs text-gray-500">Last reviewed {evidence.checked}.</p>
      </div>

      <div className="grid gap-6 px-6 py-6 sm:px-8 md:grid-cols-2">
        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wide text-gray-700">Figures you will hear</h4>
          <ul className="mt-3 space-y-3">
            {evidence.anecdotalClaims.map((claim) => (
              <li key={claim} className="rounded-xl border border-gray-200 bg-gray-50 p-3">
                <p className="text-gray-800">&ldquo;{claim}&rdquo;</p>
                <span className="mt-2 inline-block rounded-full bg-gray-200 px-2.5 py-0.5 text-xs font-semibold text-gray-700">
                  Anecdotal
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-gray-500">
            These come from forum posts and blog articles. None gives a sample size or method, and they are about
            quitting over roughly two years, or give no time frame, so they do not tell you what happens in the first
            month or the first six months.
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
