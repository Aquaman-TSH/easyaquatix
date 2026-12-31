import { Link } from 'react-router-dom'
import { usePageMeta } from '../hooks/usePageMeta'
import { pageMeta } from '../data/pageMeta'
import { toolPath, tools } from '../data/tools'

const conversions = [
  { title: '1 US Gallon', lines: ['= 3.785 Liters', '= 0.833 Imperial Gallons'] },
  { title: '1 Imperial Gallon', lines: ['= 4.546 Liters', '= 1.201 US Gallons'] },
  { title: '1 Liter', lines: ['= 0.264 US Gallons', '= 0.220 Imperial Gallons'] },
  { title: 'Common Sizes', lines: ['10 gal = 37.9 L', '55 gal = 208 L'] },
]

export default function Tools() {
  usePageMeta(pageMeta['/tools'])

  return (
    <div>
      <section className="bg-gradient-to-br from-[#0a1628] via-[#0e2a4a] to-[#0f3a5a] text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">Free Aquarium Calculators</h1>
          <p className="mt-4 text-lg text-primary-100 max-w-2xl mx-auto">
            Fast, practical tools for the numbers that come up while keeping a fish tank. No sign-up needed.
          </p>
        </div>
      </section>

      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {tools.map((tool) => (
              <li key={tool.slug}>
                <Link
                  to={toolPath(tool)}
                  className="group flex flex-col h-full bg-white rounded-xl border border-gray-100 shadow-sm p-6 hover:shadow-md hover:border-teal-200 transition-all"
                >
                  <h2 className="text-lg font-semibold text-gray-900 group-hover:text-teal-600">{tool.name}</h2>
                  <p className="mt-2 text-sm text-gray-600 leading-relaxed">{tool.card}</p>
                  <span aria-hidden="true" className="mt-auto pt-4 text-sm font-semibold text-primary-600">Open</span>
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-12 p-6 bg-gray-50 border border-gray-100 rounded-xl">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Gallons to liters</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600">
              {conversions.map((item) => (
                <div key={item.title} className="p-3 bg-white rounded-lg">
                  <p className="font-medium">{item.title}</p>
                  {item.lines.map((line) => <p key={line}>{line}</p>)}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
