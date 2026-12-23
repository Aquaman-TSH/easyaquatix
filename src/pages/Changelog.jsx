import { Fragment, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { usePageMeta } from '../hooks/usePageMeta'
import { pageMeta } from '../data/pageMeta'
import { RELEASES_PAGE_URL, getReleases } from '../services/versionService'
import { summarizeRelease } from '../services/changelog'

const MAX_RELEASES = 20

function Inline({ tokens }) {
  return tokens.map((token, index) => {
    switch (token.type) {
      case 'bold':
        return (
          <strong key={index} className="font-semibold text-gray-900">
            {token.children ? <Inline tokens={token.children} /> : token.text}
          </strong>
        )
      case 'em':
        return <em key={index}>{token.text}</em>
      case 'image': {
        // The parser only produces image tokens for files in our own releases repository.
        const image = (
          <img
            src={token.src}
            alt={token.alt}
            width={token.width}
            height={token.height}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={(event) => {
              event.currentTarget.style.display = 'none'
            }}
            className="my-1 mr-2 inline-block h-auto max-w-full rounded-lg border border-gray-200 align-top shadow-sm"
          />
        )
        return token.href ? (
          <a key={index} href={token.href} target="_blank" rel="noopener noreferrer">{image}</a>
        ) : (
          <Fragment key={index}>{image}</Fragment>
        )
      }
      case 'code':
        return <code key={index} className="px-1 py-0.5 rounded bg-gray-100 text-[0.85em] text-gray-800">{token.text}</code>
      case 'link':
        return (
          <a key={index} href={token.href} target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:text-primary-700 underline break-words">
            {token.text}
          </a>
        )
      default:
        return <span key={index}>{token.text}</span>
    }
  })
}

function Notes({ blocks }) {
  if (blocks.length === 0) {
    return <p className="text-sm text-gray-500">No release notes were published for this version.</p>
  }
  return (
    <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
      {blocks.map((block, index) => {
        if (block.type === 'heading') {
          return (
            <h4 key={index} className="pt-2 font-semibold text-gray-900">
              <Inline tokens={block.inline} />
            </h4>
          )
        }
        if (block.type === 'list') {
          const List = block.ordered ? 'ol' : 'ul'
          return (
            <List key={index} className={`space-y-1 pl-5 ${block.ordered ? 'list-decimal' : 'list-disc'}`}>
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}><Inline tokens={item} /></li>
              ))}
            </List>
          )
        }
        if (block.type === 'table') {
          return (
            <div key={index} className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                {block.header && (
                  <thead>
                    <tr>
                      {block.header.map((cell, cellIndex) => (
                        <th key={cellIndex} className="border-b border-gray-200 px-3 py-2 font-semibold text-gray-900">
                          <Inline tokens={cell} />
                        </th>
                      ))}
                    </tr>
                  </thead>
                )}
                <tbody>
                  {block.rows.map((row, rowIndex) => (
                    <tr key={rowIndex} className="border-b border-gray-100 last:border-0">
                      {row.map((cell, cellIndex) => (
                        <td key={cellIndex} className={`px-3 py-2 align-top ${cellIndex === 0 ? 'whitespace-nowrap font-medium text-gray-900' : ''}`}>
                          <Inline tokens={cell} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        }
        if (block.type === 'code') {
          return <pre key={index} className="overflow-x-auto rounded-lg bg-gray-900 p-3 text-xs text-gray-100">{block.text}</pre>
        }
        return <p key={index}><Inline tokens={block.inline} /></p>
      })}
    </div>
  )
}

function formatDate(iso) {
  const date = new Date(iso)
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
}

export default function Changelog() {
  usePageMeta(pageMeta['/changelog'])

  const [state, setState] = useState({ status: 'loading', releases: [] })

  useEffect(() => {
    let active = true
    getReleases()
      .then((releases) => {
        if (active) setState({ status: 'ready', releases: releases.slice(0, MAX_RELEASES).map(summarizeRelease) })
      })
      .catch(() => {
        if (active) setState({ status: 'error', releases: [] })
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <div>
      <section className="bg-gradient-to-br from-[#0a1628] via-[#0e2a4a] to-[#0f3a5a] text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">Changelog</h1>
          <p className="mt-4 text-lg text-primary-100 max-w-2xl mx-auto">
            What changed in each Aquatic Sentinel release, taken straight from the published release notes.
          </p>
        </div>
      </section>

      <section className="py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          {state.status === 'loading' && <p className="text-center text-gray-500" aria-live="polite">Loading releases…</p>}

          {state.status === 'error' && (
            <div className="text-center bg-white rounded-2xl border border-gray-100 shadow-sm p-8">
              <p className="text-gray-700">We couldn&apos;t load the release notes right now.</p>
              <a href={RELEASES_PAGE_URL} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block text-primary-600 font-semibold hover:text-primary-700">
                Read them on GitHub
              </a>
            </div>
          )}

          {state.status === 'ready' && (
            <div className="space-y-4">
              {state.releases.map((release, index) => (
                <details key={release.id} open={index === 0} className="group bg-white rounded-2xl border border-gray-100 shadow-sm">
                  <summary className="flex flex-wrap items-center gap-x-3 gap-y-1 px-6 py-5 cursor-pointer select-none">
                    <span className="text-lg font-semibold text-gray-900">{release.title}</span>
                    {release.prerelease && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-xs font-semibold">Beta</span>
                    )}
                    {index === 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-primary-100 text-primary-700 text-xs font-semibold">Latest</span>
                    )}
                    <span className="ml-auto text-sm text-gray-500">{formatDate(release.date)}</span>
                  </summary>
                  <div className="px-6 pb-6">
                    <Notes blocks={release.blocks} />
                    <a href={release.url} target="_blank" rel="noopener noreferrer" className="mt-5 inline-block text-sm font-medium text-primary-600 hover:text-primary-700">
                      View this release on GitHub
                    </a>
                  </div>
                </details>
              ))}
              <p className="pt-4 text-center text-sm text-gray-500">
                <a href={RELEASES_PAGE_URL} target="_blank" rel="noopener noreferrer" className="text-primary-600 font-medium hover:text-primary-700">
                  See every release on GitHub
                </a>
                {' · '}
                <Link to="/downloads" className="text-primary-600 font-medium hover:text-primary-700">Download the latest version</Link>
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
