import test from 'node:test'
import assert from 'node:assert/strict'
import {
  FALLBACK_PILL_LABEL,
  RELEASES_PAGE_URL,
  releasePillLabel,
  versionFromTag
} from '../src/services/versionService.js'

test('versionFromTag extracts the release version from a beta tag', () => {
  assert.equal(versionFromTag('v1.6.0-beta.3.83'), '3.83')
})

test('versionFromTag keeps multi-part release versions', () => {
  assert.equal(versionFromTag('v1.6.0-beta.3.82.21'), '3.82.21')
})

test('versionFromTag handles a plain version tag', () => {
  assert.equal(versionFromTag('v2.4.0'), '2.4.0')
})

test('versionFromTag falls back safely for an empty tag', () => {
  assert.equal(versionFromTag(''), '')
})

test('releasePillLabel uses the extracted version', () => {
  assert.equal(
    releasePillLabel('v1.6.0-beta.3.83'),
    'New: Aquatic Sentinel 3.83 is now available'
  )
})

test('releasePillLabel falls back when there is no version', () => {
  assert.equal(releasePillLabel(''), FALLBACK_PILL_LABEL)
})

test('release pill points at the GitHub releases page', () => {
  assert.equal(
    RELEASES_PAGE_URL,
    'https://github.com/Aquaman-TSH/aquasentinel-releases/releases/'
  )
})
