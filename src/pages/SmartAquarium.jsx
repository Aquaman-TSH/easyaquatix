import { Link } from 'react-router-dom'
import { usePageMeta } from '../hooks/usePageMeta'
import { pageMeta } from '../data/pageMeta'
import { APP_SITE_URL, CONTROLLER_GUIDE_URL } from '../data/downloads'
import { connectedDevices, howItWorks, setupSteps, smartAquariumFaqs } from '../data/smartAquarium'

const textLink = 'text-primary-600 font-medium underline underline-offset-2 hover:text-primary-700'
const headingClass = 'text-3xl font-bold text-gray-900'
const bodyClass = 'mt-4 text-lg text-gray-600 leading-relaxed'

export default function SmartAquarium() {
  usePageMeta(pageMeta['/smart-aquarium'])

  return (
    <div>
      {/* Header */}
      <section className="bg-gradient-to-br from-[#0a1628] via-[#0e2a4a] to-[#0f3a5a] text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">What Is a Smart Aquarium?</h1>
          <p className="mt-4 text-lg text-primary-100 max-w-2xl mx-auto">
            A plain-English guide to IoT fish tanks: what they do, what you can connect, and how to start
          </p>
        </div>
      </section>

      {/* Definition */}
      <section className="py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-lg text-gray-600 leading-relaxed">
            A <strong className="text-gray-900">smart aquarium</strong> is a fish tank whose equipment and sensors are
            connected, so software can watch the water, run the routine jobs and warn you when something is wrong. It is
            the <strong className="text-gray-900">Internet of Things (IoT)</strong> applied to fishkeeping: smart plugs,
            lights, temperature probes and leak sensors that report in and take instructions. The part that runs lights and
            pumps for you is often called aquarium automation.
          </p>
          <p className={bodyClass}>
            You do not need a special tank. Almost any aquarium can become one, a piece at a time, using ordinary smart
            home devices and aquarium monitoring software.
          </p>
        </div>
      </section>

      {/* How it works */}
      <section className="py-16 bg-gray-50/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className={`${headingClass} text-center`}>How IoT aquarium monitoring works</h2>
          <ol className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {howItWorks.map((step, index) => (
              <li key={step.title} className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-primary-100 text-primary-700 font-bold text-sm">
                  {index + 1}
                </span>
                <h3 className="mt-4 text-lg font-semibold text-gray-900">{step.title}</h3>
                <p className="mt-2 text-sm text-gray-600 leading-relaxed">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Devices */}
      <section className="py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className={headingClass}>Smart devices you can connect to a fish tank</h2>
          <p className={bodyClass}>
            The last column lists what works with{' '}
            <Link to="/product/aquatic-sentinel" className={textLink}>Aquatic Sentinel</Link>, our free aquarium software.
            See the full list on the{' '}
            <a href={`${APP_SITE_URL}/integrations`} className={textLink}>devices and integrations page</a>.
          </p>
          <div className="overflow-x-auto mt-8 rounded-xl border border-gray-200">
            <table className="min-w-full divide-y divide-gray-200 text-left">
              <thead className="bg-gray-50">
                <tr>
                  {['Device', 'What it does', 'Works with'].map((label) => (
                    <th key={label} scope="col" className="px-4 py-3 text-sm font-semibold text-gray-900">{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {connectedDevices.map((row) => (
                  <tr key={row.device} className="align-top">
                    <th scope="row" className="px-4 py-3 text-sm font-medium text-gray-900 min-w-40">{row.device}</th>
                    <td className="px-4 py-3 text-sm text-gray-600 min-w-56">{row.use}</td>
                    <td className="px-4 py-3 text-sm text-gray-600 min-w-48">{row.worksWith}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Steps */}
      <section className="py-16 bg-gray-50/50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className={headingClass}>How to set up a smart aquarium in five steps</h2>
          <ol className="mt-8 space-y-6">
            {setupSteps.map((step, index) => (
              <li key={step.title} className="flex gap-4">
                <span className="flex-shrink-0 inline-flex items-center justify-center w-9 h-9 rounded-full bg-primary-600 text-white font-bold text-sm">
                  {index + 1}
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{step.title}</h3>
                  <p className="mt-1 text-gray-600 leading-relaxed">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-8 text-gray-600">
            For a week-by-week plan, read{' '}
            <Link to="/blog/turn-your-aquarium-into-a-smart-tank" className={textLink}>
              Turn Your Aquarium Into a Smart Tank
            </Link>
            . For non-smart basics, see our{' '}
            <Link to="/hardware" className={textLink}>recommended aquarium hardware</Link>.
          </p>
        </div>
      </section>

      {/* Controller */}
      <section className="py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className={headingClass}>Do you need an aquarium controller?</h2>
          <p className={bodyClass}>
            An aquarium controller is a dedicated box that reads probes and runs equipment. Reef keepers often use one. For
            most tanks, software plus a few smart plugs and sensors covers the same everyday jobs, and you can buy the parts
            one at a time.
          </p>
          <p className={bodyClass}>
            Want a screen beside the tank? The Aquatic Sentinel Controller is our do-it-yourself monitor for an inexpensive
            ESP32 touchscreen board. It shows and charts temperature, pH and TDS, and sounds its own alarm. Use it for
            monitoring for now: its equipment control is still being tested.{' '}
            <a href={CONTROLLER_GUIDE_URL} target="_blank" rel="noopener noreferrer" className={textLink}>
              Read the controller parts and wiring guide
            </a>
            .
          </p>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16 bg-gray-50/50">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className={`${headingClass} text-center`}>Smart aquarium questions</h2>
          <dl className="mt-10 space-y-6">
            {smartAquariumFaqs.map((faq) => (
              <div key={faq.question} className="bg-white rounded-xl border border-gray-100 p-6">
                <dt className="font-semibold text-gray-900">{faq.question}</dt>
                <dd className="mt-2 text-gray-600 text-sm leading-relaxed">{faq.answer}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900">Make your aquarium smart for free</h2>
          <p className="mt-4 text-lg text-gray-500 max-w-2xl mx-auto">
            Aquatic Sentinel is free during the beta, needs no subscription and keeps your data on your own computer.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/downloads"
              className="inline-flex items-center justify-center px-8 py-3.5 rounded-lg bg-primary-600 text-white font-semibold text-sm hover:bg-primary-700 transition-colors shadow-lg shadow-primary-600/25"
            >
              Download Free Beta
            </Link>
            <a
              href={`${APP_SITE_URL}/dashboard`}
              className="inline-flex items-center justify-center px-8 py-3.5 rounded-lg border-2 border-gray-200 text-gray-700 font-semibold text-sm hover:border-primary-300 hover:text-primary-600 transition-colors"
            >
              Try the Live Demo
            </a>
          </div>
        </div>
      </section>
    </div>
  )
}
