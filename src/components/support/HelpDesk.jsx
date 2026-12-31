import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getSupportProduct, products } from '../../../support/products/index.js'
import { getSupportStatus, loadChat } from '../../services/supportChat'
import CaseForm from './CaseForm'
import GuidedHelp from './GuidedHelp'
import SupportChat from './SupportChat'
import { textLink } from './fields'

const cardClass =
  'flex items-center gap-4 w-full h-full text-left bg-white rounded-2xl border border-gray-200 shadow-sm p-5 hover:border-primary-400 hover:shadow-md transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500'

/**
 * Pick a product, then get help with it. An app or a page can link straight to a product and
 * fill in what it knows: /support?product=aquatic-sentinel&version=3.85.2&platform=windows
 * An app that just copied or saved a report adds &report=copied or &report=saved. That skips
 * step-by-step help and goes on with an earlier chat, which may have asked for the report.
 */
export default function HelpDesk() {
  const [params] = useSearchParams()
  const [picked, setPicked] = useState(null)
  const [initial, setInitial] = useState({ version: '', platform: '' })
  const [status, setStatus] = useState(null) // null until we know whether the assistant is on
  const [unfinished, setUnfinished] = useState(null) // the product of an earlier chat in this browser
  // The assistant is open while this is set. It holds what step-by-step help found out.
  const [handover, setHandover] = useState(null)
  const title = useRef(null)

  // Read after the first render: the page is built without a query string (see AGENTS.md).
  useEffect(() => {
    const product = getSupportProduct(params.get('product'))
    if (!product) return
    const platform = params.get('platform')
    setInitial({
      version: (params.get('version') ?? '').slice(0, 40),
      platform: product.platforms.some((p) => p.id === platform) ? platform : '',
    })
    setPicked(product)
    const report = params.get('report')
    if (product.log && ['copied', 'saved'].includes(report)) setHandover({ report })
  }, [params])

  useEffect(() => {
    if (!picked) setUnfinished(getSupportProduct(loadChat()?.product))
  }, [picked])

  useEffect(() => {
    let gone = false
    getSupportStatus().then((result) => {
      if (!gone) setStatus(result)
    })
    return () => {
      gone = true
    }
  }, [])

  // The button that had the focus is gone, so hand it to the heading.
  const focusTitle = () => requestAnimationFrame(() => title.current?.focus())

  const pick = (product, toAssistant = false) => {
    setPicked(product)
    setHandover(toAssistant ? {} : null)
    focusTitle()
  }

  const openAssistant = (found) => {
    setHandover(found)
    focusTitle()
  }

  if (!picked) {
    return (
      <div className="max-w-4xl mx-auto">
        <h2 className="text-2xl font-bold text-gray-900 text-center">Which product do you need help with?</h2>
        {unfinished && status?.available && (
          <p className="mt-4 text-center text-sm text-gray-700">
            You have an open chat about {unfinished.name}.{' '}
            <button type="button" className={textLink} onClick={() => pick(unfinished, true)}>Go on with it</button>
          </p>
        )}
        <ul className="mt-8 grid gap-5 sm:grid-cols-2">
          {products.map((product) => (
            <li key={product.id}>
              <button type="button" onClick={() => pick(product)} className={cardClass}>
                <img src={product.icon} alt="" className="w-14 h-14 rounded-xl shrink-0" />
                <span>
                  <span className="block text-lg font-semibold text-gray-900">{product.name}</span>
                  <span className="block mt-1 text-sm text-gray-600">{product.tagline}</span>
                </span>
              </button>
            </li>
          ))}
          <li>
            <Link to="/contact" className={cardClass}>
              <span aria-hidden="true" className="w-14 h-14 rounded-xl shrink-0 bg-accent-100 text-accent-700 flex items-center justify-center">
                <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0l-9.75 6.75L2.25 6.75" />
                </svg>
              </span>
              <span>
                <span className="block text-lg font-semibold text-gray-900">Something else</span>
                <span className="block mt-1 text-sm text-gray-600">Another product, an order or a general question</span>
              </span>
            </Link>
          </li>
        </ul>
      </div>
    )
  }

  const stepping = Boolean(picked.guided) && !handover
  const openChat = stepping && status?.available && loadChat()?.product === picked.id

  return (
    <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-gray-200 shadow-sm p-5 sm:p-8">
      <div className="flex items-center gap-4 pb-5 mb-6 border-b border-gray-100">
        <img src={picked.icon} alt="" className="w-12 h-12 rounded-xl shrink-0" />
        <h2 ref={title} tabIndex={-1} className="scroll-mt-28 text-xl font-bold text-gray-900 focus:outline-none">{picked.name} support</h2>
        <button type="button" onClick={() => setPicked(null)} className={`${textLink} ml-auto text-sm whitespace-nowrap`}>Change product</button>
      </div>

      {stepping && (
        <>
          {openChat && (
            <p className="mb-5 text-sm text-gray-700">
              You have an open chat with the assistant.{' '}
              <button type="button" className={textLink} onClick={() => openAssistant({})}>Go on with it</button>
            </p>
          )}
          <GuidedHelp key={picked.id} product={picked} assistantOff={status?.available === false} onHandover={openAssistant} />
        </>
      )}
      {!stepping && picked.guided && (
        <p className="mb-5 text-sm">
          <button type="button" className={textLink} onClick={() => openAssistant(null)}>Back to step-by-step help</button>
        </p>
      )}

      {!stepping && status === null && <p className="text-sm text-gray-500">Loading…</p>}
      {!stepping && status?.available && (
        <SupportChat key={picked.id} product={picked} siteKey={status.siteKey} initial={initial} handover={handover ?? undefined} />
      )}
      {!stepping && status && !status.available && (
        <div className="space-y-6">
          <p className="text-sm text-gray-700">
            The quickest answers are in the{' '}
            <a href={picked.troubleshootingUrl} target="_blank" rel="noopener noreferrer" className={textLink}>troubleshooting guide</a>{' '}
            and the{' '}
            <a href={picked.manualUrl} target="_blank" rel="noopener noreferrer" className={textLink}>full manual</a>.
            If they don't solve it, send it to us here.
          </p>
          <CaseForm
            key={picked.id}
            product={picked}
            report={handover?.report}
            draft={{ problem: handover?.text, tried: handover?.tried, version: initial.version, platform: picked.platforms.find((p) => p.id === initial.platform)?.label ?? '' }}
          />
        </div>
      )}
    </div>
  )
}
