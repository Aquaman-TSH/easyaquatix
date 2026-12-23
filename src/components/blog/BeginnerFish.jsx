import { Link } from 'react-router-dom'
import { beginnerFish, notForBeginners } from '../../data/fishkeepingGuide'

export default function BeginnerFish() {
  return (
    <section id="beginner-fish" aria-labelledby="beginner-fish-title" className="not-prose my-8 scroll-mt-24">
      <h3 id="beginner-fish-title" className="text-xl font-bold text-gray-900 sm:text-2xl">
        Beginner-friendly fish and what they need
      </h3>
      <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {beginnerFish.map((fish) => (
          <li key={fish.id} className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            <img
              src={fish.image}
              alt={fish.alt}
              loading="lazy"
              className="aspect-[4/3] w-full bg-gray-100 object-cover"
              onError={(event) => {
                event.currentTarget.style.display = 'none'
              }}
            />
            <div className="p-4">
              <h4 className="text-lg font-semibold text-gray-900">{fish.name}</h4>
              <dl className="mt-2 space-y-1 text-sm">
                <div className="flex gap-2">
                  <dt className="w-16 flex-shrink-0 font-medium text-gray-500">Tank</dt>
                  <dd className="text-gray-800">{fish.minTank}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="w-16 flex-shrink-0 font-medium text-gray-500">Temp</dt>
                  <dd className="text-gray-800">
                    <span className="whitespace-nowrap">{fish.temperature.f}</span>{' '}
                    <span className="whitespace-nowrap text-gray-500">({fish.temperature.c})</span>
                  </dd>
                </div>
              </dl>
              <p className="mt-2 text-sm text-gray-600">{fish.note}</p>
            </div>
          </li>
        ))}

        <li className="overflow-hidden rounded-2xl border-2 border-dashed border-rose-200 bg-rose-50">
          <img
            src={notForBeginners.image}
            alt={notForBeginners.alt}
            loading="lazy"
            className="aspect-[4/3] w-full bg-gray-100 object-cover"
            onError={(event) => {
              event.currentTarget.style.display = 'none'
            }}
          />
          <div className="p-4">
            <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
              Not for beginners
            </span>
            <h4 className="mt-2 text-lg font-semibold text-gray-900">{notForBeginners.name}</h4>
            <p className="mt-1 text-sm text-gray-700">
              Beautiful, but demanding: discus need warm, very clean, stable water and experienced care. Beautiful does
              not mean beginner-friendly.
            </p>
          </div>
        </li>
      </ul>
      <p className="mt-4 text-sm text-gray-600">
        Tank sizes and temperatures come from our{' '}
        <Link
          to="/blog/top-5-beginner-fish-care-guide"
          className="font-medium text-primary-700 underline underline-offset-2 hover:text-primary-800"
        >
          Top 5 Beginner Fish care guide
        </Link>
        , which has full profiles and tankmate advice.
      </p>
    </section>
  )
}
