import { Link, NavLink, useParams } from 'react-router-dom'
import { calculators } from '../components/tools/calculators'
import { usePageMeta } from '../hooks/usePageMeta'
import { getToolMeta } from '../data/pageMeta'
import { getToolBySlug, toolPath, tools } from '../data/tools'
import NotFound from './NotFound'

const textLink = 'text-primary-600 font-medium underline underline-offset-2 hover:text-primary-700'

function ToolTabs() {
  return (
    <nav aria-label="Aquarium calculators" className="flex flex-wrap justify-center gap-2 mb-10">
      {tools.map((tool) => (
        <NavLink
          key={tool.slug}
          to={toolPath(tool)}
          className={({ isActive }) =>
            `px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              isActive
                ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/20'
                : 'bg-white text-gray-600 border border-gray-200 hover:border-teal-300 hover:text-teal-600'
            }`
          }
        >
          {tool.label}
        </NavLink>
      ))}
    </nav>
  )
}

function DataTable({ caption, columns, rows }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200">
      <table className="min-w-full divide-y divide-gray-200 text-left">
        <caption className="px-2 sm:px-4 py-3 text-left text-sm text-gray-600 bg-white">{caption}</caption>
        <thead className="bg-gray-50">
          <tr>
            {columns.map((column) => (
              <th key={column} scope="col" className="px-2 sm:px-4 py-3 text-sm font-semibold text-gray-900">{column}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 bg-white">
          {rows.map(([first, ...rest]) => (
            <tr key={first} className="align-top">
              <th scope="row" className="px-2 sm:px-4 py-3 text-sm font-medium text-gray-900 whitespace-nowrap">{first}</th>
              {rest.map((cell, index) => (
                <td key={columns[index + 1]} className="px-2 sm:px-4 py-3 text-sm text-gray-600">{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Section({ heading, text, list, table, tables }) {
  return (
    <section>
      <h2 className="text-2xl font-bold text-gray-900">{heading}</h2>
      {text?.map((paragraph) => <p key={paragraph} className="mt-4 text-gray-600 leading-relaxed">{paragraph}</p>)}
      {list && (
        <ul className="mt-4 list-disc pl-5 space-y-2 text-gray-600 leading-relaxed">
          {list.map((item) => <li key={item}>{item}</li>)}
        </ul>
      )}
      {table && <div className="mt-6"><DataTable {...table} /></div>}
      {tables && (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          {tables.map((each) => <DataTable key={each.caption} {...each} />)}
        </div>
      )}
    </section>
  )
}

export default function ToolDetail() {
  const { slug } = useParams()
  const tool = getToolBySlug(slug)
  usePageMeta(tool && getToolMeta(tool))

  if (!tool) return <NotFound />

  const Calculator = calculators[tool.form]

  return (
    <div>
      <section className="bg-gradient-to-br from-[#0a1628] via-[#0e2a4a] to-[#0f3a5a] text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="mb-4 text-sm">
            <Link to="/tools" className="text-primary-200 underline underline-offset-2 hover:text-white">All calculators</Link>
          </p>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">{tool.name}</h1>
          <p className="mt-4 text-lg text-primary-100 max-w-2xl mx-auto">{tool.intro}</p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <ToolTabs />
        <Calculator key={tool.slug} />

        <div className="mt-16 space-y-12">
          {tool.sections.map((section) => <Section key={section.heading} {...section} />)}

          <section>
            <h2 className="text-2xl font-bold text-gray-900">Common questions</h2>
            <dl className="mt-6 space-y-6">
              {tool.faqs.map((faq) => (
                <div key={faq.question} className="bg-white rounded-xl border border-gray-100 p-6">
                  <dt className="font-semibold text-gray-900">{faq.question}</dt>
                  <dd className="mt-2 text-gray-600 text-sm leading-relaxed">{faq.answer}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900">Keep reading</h2>
            <ul className="mt-4 space-y-2">
              {tool.links.map((link) => (
                <li key={link.label}>
                  {link.to
                    ? <Link to={link.to} className={textLink}>{link.label}</Link>
                    : <a href={link.href} className={textLink}>{link.label}</a>}
                </li>
              ))}
            </ul>
            <p className="mt-8 text-gray-600 leading-relaxed">
              Tired of writing it all down?{' '}
              <Link to="/product/aquatic-sentinel" className={textLink}>Aquatic Sentinel</Link> keeps your water tests,
              water changes and reminders in one place. It is free during the beta.
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
