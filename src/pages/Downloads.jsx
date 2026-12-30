import { useEffect, useLayoutEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { usePageMeta } from '../hooks/usePageMeta'
import { pageMeta } from '../data/pageMeta'
import { getLatestRelease } from '../services/versionService'
import { detectPlatform, formatSize, resolveRelease } from '../services/downloadService'
import {
  DISCORD_URL,
  LINUX_SERVER_GUIDE_URL,
  MANUAL_URL,
  RELEASES_PAGE_URL,
  REMOTE_ACCESS_GUIDE_URL,
  firstTenMinutes,
  platformSummary,
  platforms,
} from '../data/downloads'
import { appScreenshots } from '../data/screenshots'

const previewShots = appScreenshots.slice(0, 4)

const BROWSER_ONLY_DEVICES = {
  ios: { name: 'iPhone or iPad', withArticle: 'an iPhone or iPad' },
}

const ICON_PATHS = {
  desktop:
    'M9 17.25v1.007a3 3 0 01-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0115 18.257V17.25m6-12V15a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 15V5.25m18 0A2.25 2.25 0 0018.75 3H5.25A2.25 2.25 0 003 5.25m18 0V12a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 12V5.25',
  phone:
    'M10.5 1.5H8.25A2.25 2.25 0 006 3.75v16.5a2.25 2.25 0 002.25 2.25h7.5A2.25 2.25 0 0018 20.25V3.75a2.25 2.25 0 00-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18.75h3',
  download: 'M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3',
}

function Icon({ name, className = 'w-6 h-6' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d={ICON_PATHS[name]} />
    </svg>
  )
}

const platformIcon = (id) => (id === 'android' ? 'phone' : 'desktop')

const buttonClass =
  'inline-flex items-center justify-center gap-2 px-6 py-3 bg-primary-600 text-white font-semibold rounded-xl hover:bg-primary-700 transition-colors whitespace-nowrap'

// A direct installer link when we know it, otherwise the releases page (still works,
// just less direct) so the button never dead-ends.
function DownloadButton({ platform, file, children }) {
  if (file) {
    return (
      <a href={file.url} className={buttonClass}>
        <Icon name="download" className="w-5 h-5" />
        {children}
      </a>
    )
  }
  return (
    <a href={RELEASES_PAGE_URL} target="_blank" rel="noopener noreferrer" className={buttonClass} data-platform={platform.id}>
      <Icon name="download" className="w-5 h-5" />
      {children}
    </a>
  )
}

// Side by side buttons for a platform with more than one installer (Macintosh).
function InstallerChoice({ platform, files }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {platform.installers.map((installer) => {
        const file = files[installer.id]
        return (
          <div key={installer.id} className="flex flex-col">
            <DownloadButton platform={installer} file={file}>
              {installer.label}{file?.size ? ` (${formatSize(file.size)})` : ''}
            </DownloadButton>
            <p className="mt-2 text-xs text-gray-400 break-all">{file ? file.name : installer.fileHint}</p>
          </div>
        )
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

export default function Downloads() {
  usePageMeta(pageMeta['/downloads'])

  // Found out in the browser, not during the first render: the prerendered HTML is the same
  // for every visitor. A layout effect fills it in before the page is painted.
  const [device, setDevice] = useState(null)
  const [release, setRelease] = useState({ status: 'loading', files: {} })

  useLayoutEffect(() => {
    setDevice(detectPlatform({ userAgent: navigator.userAgent, maxTouchPoints: navigator.maxTouchPoints }))
  }, [])

  useEffect(() => {
    let active = true
    getLatestRelease()
      .then((latest) => {
        if (active) setRelease({ status: 'ready', ...resolveRelease(latest, platforms) })
      })
      .catch(() => {
        if (active) setRelease({ status: 'error', files: {} })
      })
    return () => {
      active = false
    }
  }, [])

  const detected = platforms.find((platform) => platform.id === device)
  const browserOnly = device === 'ios'
  const publishedOn = release.status === 'ready' ? formatDate(release.publishedAt) : ''

  return (
    <div>
      {/* Header */}
      <section className="bg-gradient-to-br from-[#0a1628] via-[#0e2a4a] to-[#0f3a5a] text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">Download Aquatic Sentinel</h1>
          <p className="mt-4 text-lg text-primary-100 max-w-2xl mx-auto">
            Smart aquarium software, free during the beta. No subscription, and your data stays on your own computer.
          </p>
          <p className="mt-3 text-sm text-primary-200 min-h-5" aria-live="polite">
            {release.status === 'ready' && release.version && (
              <>
                Latest version {release.version}{publishedOn && <> &middot; released {publishedOn}</>} &middot;{' '}
                <Link to="/changelog" className="underline hover:text-white">What&apos;s new</Link>
              </>
            )}
            {release.status === 'loading' && 'Checking for the latest version…'}
            {release.status === 'error' && "Couldn't check the latest version. The button below opens every download."}
          </p>
        </div>
      </section>

      {/* Recommended for this device */}
      <section className="pt-12 pb-4">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {detected ? (
            <div className="bg-white rounded-2xl border-2 border-primary-200 shadow-md p-8">
              <p className="text-sm font-semibold text-primary-600 uppercase tracking-wide mb-3">Recommended for your device</p>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="flex items-start gap-5">
                  <div className="w-14 h-14 rounded-xl bg-primary-100 text-primary-600 flex items-center justify-center flex-shrink-0">
                    <Icon name={platformIcon(detected.id)} className="w-7 h-7" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">Aquatic Sentinel for {detected.label}</h2>
                    <p className="text-sm text-gray-500 mt-1">
                      {release.files[detected.id]
                        ? `${release.files[detected.id].name} · ${formatSize(release.files[detected.id].size)}`
                        : detected.detail}
                    </p>
                  </div>
                </div>
                {!detected.installers && (
                  <DownloadButton platform={detected} file={release.files[detected.id]}>
                    Download for {detected.label}
                  </DownloadButton>
                )}
              </div>
              {detected.installers && (
                <div className="mt-6">
                  <InstallerChoice platform={detected} files={release.files} />
                  <p className="mt-5 text-sm text-gray-600 bg-amber-50 border border-amber-100 rounded-lg px-4 py-3">
                    <strong className="font-semibold">Which one do I need?</strong> {detected.chooseFile}
                  </p>
                </div>
              )}
              {detected.id === 'windows' && (
                <p className="mt-5 text-sm text-gray-600 bg-amber-50 border border-amber-100 rounded-lg px-4 py-3">
                  <strong className="font-semibold">Seeing a Windows warning?</strong> Beta installers are not code-signed yet, so
                  Windows may say &ldquo;Windows protected your PC&rdquo;. Click <strong>More info</strong>, then <strong>Run anyway</strong>.
                </p>
              )}
              <p className="mt-4 text-sm text-gray-500">
                <a href={`#install-${detected.id}`} className="text-primary-600 font-medium hover:text-primary-700">Install steps</a>
                {' · '}
                <a href="#first-ten-minutes" className="text-primary-600 font-medium hover:text-primary-700">What to do after installing</a>
              </p>
            </div>
          ) : browserOnly ? (
            <div className="bg-white rounded-2xl border-2 border-primary-200 shadow-md p-8">
              <p className="text-sm font-semibold text-primary-600 uppercase tracking-wide mb-3">You&apos;re using {BROWSER_ONLY_DEVICES[device].withArticle}</p>
              <h2 className="text-2xl font-bold text-gray-900">You can use it from your {BROWSER_ONLY_DEVICES[device].name} in a browser</h2>
              <p className="mt-3 text-gray-600">
                Aquatic Sentinel itself runs on a Windows PC, a Macintosh, a Linux PC or an Android phone or tablet. Once it is running there,
                your {BROWSER_ONLY_DEVICES[device].name} can open it in any web browser, at home or away.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <a href="#browser-access" className={buttonClass}>How browser access works</a>
                <a href="#all-platforms" className="inline-flex items-center justify-center px-6 py-3 rounded-xl border border-gray-200 text-gray-700 font-semibold hover:bg-gray-50 transition-colors">
                  Choose where to install it
                </a>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border-2 border-primary-200 shadow-md p-8 text-center">
              <h2 className="text-2xl font-bold text-gray-900">Choose your platform</h2>
              <p className="mt-2 text-gray-600">Aquatic Sentinel runs on {platformSummary}.</p>
              <a href="#all-platforms" className={`${buttonClass} mt-5`}>See downloads</a>
            </div>
          )}
        </div>
      </section>

      {/* All platforms */}
      <section id="all-platforms" className="py-16 scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-gray-900 text-center">All platforms</h2>
          <p className="mt-3 text-gray-500 text-center max-w-2xl mx-auto">
            Choose the device you want to leave running, since that is the one that does the work: schedules, alarms and device control.
          </p>
          <div className="mt-10 grid grid-cols-1 lg:grid-cols-2 gap-6">
            {platforms.map((platform) => {
              const file = release.files[platform.id]
              return (
                <div
                  key={platform.id}
                  id={`install-${platform.id}`}
                  className={`scroll-mt-24 bg-white rounded-2xl border shadow-sm p-6 flex flex-col ${
                    platform.id === device ? 'border-primary-300 ring-2 ring-primary-100' : 'border-gray-100'
                  }`}
                >
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-11 h-11 rounded-xl bg-primary-100 text-primary-600 flex items-center justify-center">
                      <Icon name={platformIcon(platform.id)} />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">{platform.label}</h3>
                      <p className="text-xs text-gray-500">{platform.detail}</p>
                    </div>
                  </div>

                  <ul className="text-sm text-gray-600 space-y-1 mb-5 list-disc list-inside">
                    {platform.requirements.map((requirement) => (
                      <li key={requirement}>{requirement}</li>
                    ))}
                  </ul>

                  {platform.installers ? (
                    <>
                      <InstallerChoice platform={platform} files={release.files} />
                      <p className="mt-4 text-sm text-gray-600">
                        <strong className="font-semibold">Which one do I need?</strong> {platform.chooseFile}
                      </p>
                    </>
                  ) : (
                    <>
                      <DownloadButton platform={platform} file={file}>
                        Download{file?.size ? ` (${formatSize(file.size)})` : ''}
                      </DownloadButton>
                      <p className="mt-2 text-xs text-gray-400 break-all">{file ? file.name : platform.fileHint}</p>
                    </>
                  )}

                  <details className="mt-5 group">
                    <summary className="cursor-pointer text-sm font-semibold text-primary-600 hover:text-primary-700 select-none">
                      Install steps
                    </summary>
                    <ol className="mt-3 space-y-2 text-sm text-gray-600 list-decimal list-inside">
                      {platform.steps.map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ol>
                  </details>

                  {platform.note && <p className="mt-4 text-sm text-gray-500">{platform.note}</p>}
                  {platform.id === 'linux' && (
                    <a href={LINUX_SERVER_GUIDE_URL} target="_blank" rel="noopener noreferrer" className="mt-2 text-sm font-medium text-primary-600 hover:text-primary-700">
                      Read the Linux server guide (preview)
                    </a>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* iPhone / iPad / browser access */}
      <section id="browser-access" className="py-16 bg-gray-50/50 scroll-mt-24">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-gray-900 text-center">Use it from an iPhone, iPad or any browser</h2>
          <p className="mt-3 text-gray-500 text-center">
            iPhones and iPads can&apos;t run Aquatic Sentinel yet, but they can open it while a Windows, Macintosh, Linux or Android copy is running.
          </p>
          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                title: 'Turn on Remote Access',
                body: 'On the device running Aquatic Sentinel, go to Settings, System, Remote Access. It gives you a secure web address, with no port forwarding or router changes.',
              },
              {
                title: 'Open it at home or away',
                body: 'Open that address in any web browser. It works the same on your home Wi-Fi and everywhere else. For security, we recommend turning on "Require pairing for remote devices".',
              },
              {
                title: 'On your phone',
                body: 'Save the page to your home screen and it runs like an app, with the interface cached so it loads quickly.',
              },
            ].map((item) => (
              <div key={item.title} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                <h3 className="font-semibold text-gray-900 mb-2">{item.title}</h3>
                <p className="text-sm text-gray-600">{item.body}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 text-center text-sm text-gray-500">
            <a href={REMOTE_ACCESS_GUIDE_URL} target="_blank" rel="noopener noreferrer" className="text-primary-600 font-medium hover:text-primary-700">
              Read the remote access guide
            </a>
            {' · '}
            Want a native iPhone app?{' '}
            <Link to="/contact" className="text-primary-600 font-medium hover:text-primary-700">Let us know</Link>
          </p>
        </div>
      </section>

      {/* First 10 minutes */}
      <section id="first-ten-minutes" className="py-16 scroll-mt-24">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-gray-900 text-center">Your first 10 minutes</h2>
          <p className="mt-3 text-gray-500 text-center">From install to a tank that is being tracked.</p>
          <ol className="mt-10 space-y-5">
            {firstTenMinutes.map((step, index) => (
              <li key={step.title} className="flex gap-4">
                <span className="flex-shrink-0 w-9 h-9 rounded-full bg-primary-600 text-white font-semibold flex items-center justify-center">
                  {index + 1}
                </span>
                <div>
                  <h3 className="font-semibold text-gray-900">{step.title}</h3>
                  <p className="mt-1 text-sm text-gray-600">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-8 text-center text-sm text-gray-500">
            New to the hobby? Read{' '}
            <Link to="/blog/aquatic-sentinel-for-beginners" className="text-primary-600 font-medium hover:text-primary-700">
              Aquatic Sentinel for Beginners
            </Link>
            , or browse the{' '}
            <a href={MANUAL_URL} target="_blank" rel="noopener noreferrer" className="text-primary-600 font-medium hover:text-primary-700">
              full user manual
            </a>
            .
          </p>
        </div>
      </section>

      {/* Preview */}
      <section className="py-16 bg-gray-50/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-gray-900 text-center">Take a look before you install</h2>
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-6">
            {previewShots.map((shot) => (
              <figure key={shot.src} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="aspect-[16/10] overflow-hidden bg-gray-100">
                  <img src={shot.src} alt={shot.caption} loading="lazy" className="w-full h-full object-cover object-top" />
                </div>
                <figcaption className="px-4 py-3 text-sm text-gray-600">{shot.caption}</figcaption>
              </figure>
            ))}
          </div>
          <p className="mt-8 text-center">
            <Link to="/product/aquatic-sentinel" className="text-primary-600 font-semibold hover:text-primary-700">
              See all features and screenshots
            </Link>
          </p>
        </div>
      </section>

      {/* Other downloads + help */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {/* NetDiagnose */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div className="flex items-start gap-6">
                <div className="w-16 h-16 rounded-xl overflow-hidden flex-shrink-0 shadow-sm">
                  <img src="/images/app/netdiagnose-icon.png" alt="NetDiagnose icon" className="w-full h-full object-cover" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-1">NetDiagnose</h3>
                  <p className="text-sm text-gray-500 mb-2">Windows 10/11 · Free</p>
                  <p className="text-sm text-gray-600">
                    Why is your network slow and unreliable? NetDiagnose runs quietly in the background, watches your LAN and internet path continuously, and tells you what&apos;s actually wrong — whether that&apos;s your Wi-Fi, your router, or your ISP.
                  </p>
                </div>
              </div>
              <a
                href="https://github.com/Aquaman-TSH/netdiagnose-releases/releases"
                target="_blank"
                rel="noopener noreferrer"
                className="px-6 py-3 bg-primary-600 text-white font-semibold rounded-xl hover:bg-primary-700 transition-colors whitespace-nowrap"
              >
                Download Free
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { title: 'Beta community', body: 'Ask questions, request features and show off your tank on the beta Discord.', href: DISCORD_URL, label: 'Join the Discord', external: true },
              { title: 'User manual', body: 'A page-by-page guide to everything in the app, from installing it to automating your tank.', href: MANUAL_URL, label: 'Read the manual', external: true },
              { title: 'Need help?', body: 'Stuck on an install or found a bug? Check the FAQ or contact support.', href: '/support', label: 'Visit the support center' },
            ].map((card) => (
              <div key={card.title} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                <h3 className="font-semibold text-gray-900 mb-2">{card.title}</h3>
                <p className="text-sm text-gray-600 mb-4">{card.body}</p>
                {card.external ? (
                  <a href={card.href} target="_blank" rel="noopener noreferrer" className="text-primary-600 font-semibold text-sm hover:text-primary-700">
                    {card.label}
                  </a>
                ) : (
                  <Link to={card.href} className="text-primary-600 font-semibold text-sm hover:text-primary-700">
                    {card.label}
                  </Link>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
