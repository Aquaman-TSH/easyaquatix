// Helpers for the Downloads page: work out which platform a visitor is on and pick the
// matching installer out of a GitHub release. Pure functions, no browser APIs, so they
// can be unit tested (scripts/downloads.test.mjs).

import { versionFromTag } from './versionService.js'

// Direct download links are only trusted if they point into our own releases repo.
const TRUSTED_DOWNLOAD_PREFIX = 'https://github.com/Aquaman-TSH/aquasentinel-releases/releases/download/'

/**
 * Returns 'windows' | 'linux' | 'android' | 'mac' | 'ios' | 'unknown'.
 * Pass navigator.userAgent and navigator.maxTouchPoints.
 */
export function detectPlatform({ userAgent = '', maxTouchPoints = 0 } = {}) {
  const ua = String(userAgent)
  // Android user agents also say "Linux", so check it first.
  if (/android/i.test(ua)) return 'android'
  if (/iphone|ipad|ipod/i.test(ua)) return 'ios'
  // iPadOS 13+ pretends to be a Mac; only the touch screen gives it away.
  if (/macintosh|mac os x/i.test(ua)) return maxTouchPoints > 1 ? 'ios' : 'mac'
  if (/windows/i.test(ua)) return 'windows'
  if (/cros/i.test(ua)) return 'unknown'
  if (/linux|x11/i.test(ua)) {
    // The desktop AppImage is Intel/AMD only.
    return /aarch64|armv\d/i.test(ua) ? 'unknown' : 'linux'
  }
  return 'unknown'
}

export function formatSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return ''
  const mb = bytes / (1024 * 1024)
  return mb >= 10 ? `${Math.round(mb)} MB` : `${mb.toFixed(1)} MB`
}

/**
 * Match a release's files against the platform list.
 * Returns { version, tag, publishedAt, files } where files[platformId] is
 * { name, url, size } or null when the release has no installer for that platform.
 * A platform with several installers gets one entry per installer id instead.
 */
export function resolveRelease(release, platforms) {
  const assets = Array.isArray(release?.assets) ? release.assets : []
  const files = {}
  for (const installer of platforms.flatMap((platform) => platform.installers ?? [platform])) {
    const asset = assets.find(
      (candidate) =>
        installer.assetPattern.test(candidate?.name ?? '') &&
        typeof candidate.browser_download_url === 'string' &&
        candidate.browser_download_url.startsWith(TRUSTED_DOWNLOAD_PREFIX)
    )
    files[installer.id] = asset
      ? { name: asset.name, url: asset.browser_download_url, size: asset.size }
      : null
  }
  return {
    version: versionFromTag(release?.tag_name),
    tag: release?.tag_name ?? '',
    publishedAt: release?.published_at ?? '',
    files,
  }
}
