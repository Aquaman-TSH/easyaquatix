const RELEASES_API = 'https://api.github.com/repos/Aquaman-TSH/aquasentinel-releases/releases'
export const RELEASES_PAGE_URL = 'https://github.com/Aquaman-TSH/aquasentinel-releases/releases/'
const CACHE_DURATION = 10 * 60 * 1000

export const FALLBACK_PILL_LABEL = 'Aquatic Sentinel — latest release'

let cachedLabel = null
let cacheTime = 0

export function versionFromTag(tagName) {
  if (typeof tagName !== 'string') return ''
  const match = tagName.match(/(\d+\.\d+(?:\.\d+)*)\s*$/)
  return match ? match[1] : tagName.replace(/^v/i, '')
}

export function releasePillLabel(tagName) {
  const version = versionFromTag(tagName)
  return version ? `New: Aquatic Sentinel ${version} is now available` : FALLBACK_PILL_LABEL
}

async function fetchLatestPillLabel() {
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

  return releasePillLabel(releases[0].tag_name)
}

export async function getLatestReleasePillLabel() {
  const now = Date.now()
  if (cachedLabel && now - cacheTime < CACHE_DURATION) {
    return cachedLabel
  }

  try {
    cachedLabel = await fetchLatestPillLabel()
    cacheTime = now
    return cachedLabel
  } catch (error) {
    console.warn('[versionService] Could not load latest release:', error)
    return FALLBACK_PILL_LABEL
  }
}
