import { Fragment, useEffect, useState } from 'react'
import { usePageMeta } from '../hooks/usePageMeta'

const PAGES = [
  { src: '/images/humor/AIFK-ep1-pg1.jpg', alt: 'Fishkeeping 101, Episode 1 — Page 1' },
  { src: '/images/humor/AIFK-ep1-pg2.jpg', alt: 'Fishkeeping 101, Episode 1 — Page 2' },
  { src: '/images/humor/AIFK-ep1-pg3.jpg', alt: 'Fishkeeping 101, Episode 1 — Page 3' },
  { src: '/images/humor/AIFK-ep1-pg4.jpg', alt: 'Fishkeeping 101, Episode 1 — Page 4' },
  { src: '/images/humor/AIFK-ep1-pg5.jpg', alt: 'Fishkeeping 101, Episode 1 — Page 5' },
  { src: '/images/humor/AIFK-ep1-pg6.jpg', alt: 'Fishkeeping 101, Episode 1 — Page 6' },
  { src: '/images/humor/AIFK-ep1-pg7.jpg', alt: 'Fishkeeping 101, Episode 1 — Page 7' },
]

const PDF_URL = '/images/humor/AIFK-Episode-1.pdf'

export default function Humor() {
  usePageMeta({
    title: 'Humor | Easy Aquatix',
    description: 'Fishkeeping with a smile — comics, stories, and lighthearted takes on the aquarium hobby.',
  })

  const [lightbox, setLightbox] = useState(null)

  const openLightbox = (index) => setLightbox(index)
  const closeLightbox = () => setLightbox(null)

  const prevPage = () => setLightbox((i) => (i === 0 ? PAGES.length - 1 : i - 1))
  const nextPage = () => setLightbox((i) => (i === PAGES.length - 1 ? 0 : i + 1))

  useEffect(() => {
    if (lightbox === null) return
    const onKey = (e) => {
      if (e.key === 'Escape') closeLightbox()
      if (e.key === 'ArrowLeft') prevPage()
      if (e.key === 'ArrowRight') nextPage()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightbox])

  return (
    <div>
      <section className="bg-gradient-to-br from-[#0a1628] via-[#0e2a4a] to-[#0f3a5a] text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">Humor</h1>
          <p className="mt-4 text-lg text-primary-100 max-w-2xl mx-auto">
            Fishkeeping with a smile
          </p>
        </div>
      </section>

      <section className="py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Episode header */}
          <div className="text-center mb-10">
            <span className="inline-block px-3 py-1 rounded-full bg-primary-100 text-primary-700 text-xs font-semibold mb-4">
              Fishkeeping 101 · Comic Series
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-3">
              Episode 1 — The Starter Death Trap
            </h2>
            <p className="text-gray-600 leading-relaxed max-w-2xl mx-auto">
              Barnaby bought a fish tank because a friend told him it practically takes care of
              itself. It did not. Watch as several starter fish descend into a three-gallon nightmare
              — and learn the hobby's most important lesson the funny way.
            </p>
          </div>

          {/* Comic pages */}
          <div className="space-y-8">
            {PAGES.map((page, index) => (
              <Fragment key={index}>
                <figure>
                  <button
                    type="button"
                    onClick={() => openLightbox(index)}
                    className="w-full block group cursor-zoom-in"
                    aria-label={`${page.alt} — click to enlarge`}
                  >
                    <img
                      src={page.src}
                      alt={page.alt}
                      loading={index === 0 ? 'eager' : 'lazy'}
                      className="w-full rounded-2xl border border-gray-100 shadow-sm group-hover:shadow-lg transition-shadow duration-300"
                    />
                  </button>
                  <figcaption className="text-center text-sm text-gray-400 mt-2">
                    Page {index + 1} of {PAGES.length} · click to enlarge
                  </figcaption>
                </figure>
                {index < PAGES.length - 1 && (
                  <hr className="border-t border-gray-200" />
                )}
              </Fragment>
            ))}
          </div>

          {/* Download / note */}
          <div className="mt-12 text-center space-y-6">
            <a
              href={PDF_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-primary-600 text-white font-semibold text-sm hover:bg-primary-700 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                />
              </svg>
              Download PDF
            </a>
            <p className="text-sm text-gray-400">
              More episodes coming soon.
            </p>
          </div>
        </div>
      </section>

      {/* Lightbox */}
      {lightbox !== null && (
        <div
          className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-4"
          onClick={closeLightbox}
          role="dialog"
          aria-modal="true"
          aria-label="Comic page viewer"
        >
          <button
            onClick={closeLightbox}
            aria-label="Close comic viewer"
            className="absolute top-5 right-5 w-11 h-11 flex items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation()
              prevPage()
            }}
            aria-label="Previous page"
            className="absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <div className="max-w-5xl w-full" onClick={(e) => e.stopPropagation()}>
            <img
              src={PAGES[lightbox].src}
              alt={PAGES[lightbox].alt}
              className="w-full max-h-[85vh] object-contain rounded-xl"
            />
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation()
              nextPage()
            }}
            aria-label="Next page"
            className="absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>

          <p className="absolute bottom-5 inset-x-0 text-center text-white/80 text-sm">
            Page {lightbox + 1} of {PAGES.length} · use ← → keys to flip
          </p>
        </div>
      )}
    </div>
  )
}