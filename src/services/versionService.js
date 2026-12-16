const RELEASES_API = 'https://api.github.com/repos/Aquaman-TSH/aquasentinel-releases/releases'
export const RELEASES_PAGE_URL = 'https://github.com/Aquaman-TSH/aquasentinel-releases/releases/'
const CACHE_DURATION = 10 * 60 * 1000

export const FALLBACK_PILL_LABEL = 'Aquatic Sentinel — latest release'

let cachedRelease = null
let cacheTime = 0
let inflight = null

export function versionFromTag(tagName) {
  if (typeof tagName !== 'string') return ''
  const match = tagName.match(/(\d+\.\d+(?:\.\d+)*)\s*$/)
  return match ? match[1] : tagName.replace(/^v/i, '')
}

export function releasePillLabel(tagName) {
  const version = versionFromTag(tagName)
  return version ? `New: Aquatic Sentinel ${version} is now available` : FALLBACK_PILL_LABEL
}

async function fetchLatestRelease() {
  const response = await fetch(RELEASES_API, {
    headers: { Accept: 'application/vnd.github+json' },
    cache: 'no-cache'
  })

  if (!response.ok) {
    throw new Error(`GitHub API returned ${response.status}`)
  }

  const releases = await response.json()
  if (!Array.isArray(releases) || releases.length === 0) {
    throw new Error('No releases found')
  }

  // Beta builds are all published as prereleases, so /releases/latest is empty;
  // the newest entry in the list is the current release.
  return releases[0]
}

// The newest release (tag, publish date and downloadable assets), cached for ten
// minutes and shared by everything on the page. Rejects if GitHub cannot be reached.
export async function getLatestRelease() {
  const now = Date.now()
  if (cachedRelease && now - cacheTime < CACHE_DURATION) {
    return cachedRelease
  }

  if (!inflight) {
    inflight = fetchLatestRelease()
      .then((release) => {
        cachedRelease = release
        cacheTime = Date.now()
        return release
      })
      .finally(() => {
        inflight = null
      })
  }
  return inflight
}

export async function getLatestReleasePillLabel() {
  try {
    const release = await getLatestRelease()
    return releasePillLabel(release.tag_name)
  } catch (error) {
    console.warn('[versionService] Could not load latest release:', error)
    return FALLBACK_PILL_LABEL
  }
}
