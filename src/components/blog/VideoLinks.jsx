import { learningVideos, videoTopics, videoUrl } from '../../data/fishkeepingGuide'

export default function VideoLinks() {
  return (
    <section id="video-links" aria-labelledby="video-links-title" className="not-prose my-8 scroll-mt-24">
      <h3 id="video-links-title" className="text-xl font-bold text-gray-900 sm:text-2xl">
        Videos by topic
      </h3>
      <p className="mt-2 text-gray-600">Each link opens on YouTube in a new tab.</p>

      <div className="mt-5 space-y-6">
        {videoTopics.map((topic) => {
          const videos = learningVideos.filter((video) => video.topic === topic.id)
          if (videos.length === 0) return null
          return (
            <div key={topic.id}>
              <h4 className="text-sm font-semibold uppercase tracking-wide text-gray-700">{topic.label}</h4>
              <ul className="mt-2 grid gap-3 sm:grid-cols-2">
                {videos.map((video) => (
                  <li key={video.id}>
                    <a
                      href={videoUrl(video.id)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex h-full items-start gap-3 rounded-xl border border-gray-200 bg-white p-3 transition-colors hover:border-primary-300 hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
                    >
                      <span
                        className="flex h-10 w-14 flex-shrink-0 items-center justify-center rounded-lg bg-gray-900 text-white transition-colors group-hover:bg-primary-600"
                        aria-hidden="true"
                      >
                        <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M8 5.14v13.72a1 1 0 001.52.85l11-6.86a1 1 0 000-1.7l-11-6.86A1 1 0 008 5.14z" />
                        </svg>
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-gray-900 group-hover:text-primary-800">
                          {video.title}
                        </span>
                        <span className="mt-0.5 block text-xs text-gray-500">
                          Watch on YouTube<span className="sr-only"> (opens in a new tab)</span>
                        </span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>

      <p className="mt-5 rounded-xl bg-gray-50 p-4 text-sm text-gray-500">
        These videos are made by independent creators. Easy Aquatix is not affiliated with them and cannot vouch for
        every tip, so check advice against the needs of your own species and tank.
      </p>
    </section>
  )
}
