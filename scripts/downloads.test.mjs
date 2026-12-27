import test from 'node:test'
import assert from 'node:assert/strict'
import { detectPlatform, formatSize, resolveRelease } from '../src/services/downloadService.js'
import { platforms, platformSummary, firstTenMinutes } from '../src/data/downloads.js'

const UA = {
  windowsChrome: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  androidChrome: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
  iphoneSafari: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  macSafari: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15',
  linuxFirefox: 'Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:127.0) Gecko/20100101 Firefox/127.0',
  linuxArm: 'Mozilla/5.0 (X11; Linux aarch64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  chromeOs: 'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
}

test('detectPlatform recognises each supported and browser-only platform', () => {
  assert.equal(detectPlatform({ userAgent: UA.windowsChrome }), 'windows')
  assert.equal(detectPlatform({ userAgent: UA.androidChrome }), 'android')
  assert.equal(detectPlatform({ userAgent: UA.linuxFirefox }), 'linux')
  assert.equal(detectPlatform({ userAgent: UA.iphoneSafari }), 'ios')
  assert.equal(detectPlatform({ userAgent: UA.macSafari, maxTouchPoints: 0 }), 'mac')
})

test('detectPlatform: an iPad posing as a Mac is spotted by its touch screen', () => {
  assert.equal(detectPlatform({ userAgent: UA.macSafari, maxTouchPoints: 5 }), 'ios')
})

test('detectPlatform does not recommend the Intel AppImage to ARM Linux or ChromeOS', () => {
  assert.equal(detectPlatform({ userAgent: UA.linuxArm }), 'unknown')
  assert.equal(detectPlatform({ userAgent: UA.chromeOs }), 'unknown')
})

test('detectPlatform falls back to unknown for empty input', () => {
  assert.equal(detectPlatform(), 'unknown')
  assert.equal(detectPlatform({ userAgent: '' }), 'unknown')
})

const BASE = 'https://github.com/Aquaman-TSH/aquasentinel-releases/releases/download/v1.6.0-beta.3.84.5'
const asset = (name, size = 1024 * 1024 * 80) => ({ name, size, browser_download_url: `${BASE}/${name}` })

const release = {
  tag_name: 'v1.6.0-beta.3.84.5',
  published_at: '2026-12-02T10:00:00Z',
  assets: [
    asset('AquaSentinel-Setup-3.84.5.exe', 90 * 1024 * 1024),
    asset('AquaSentinel-Setup-3.84.5.exe.blockmap', 90000),
    asset('latest.yml', 400),
    asset('AquaSentinel-3.84.5-x86_64.AppImage', 110 * 1024 * 1024),
    asset('AquaSentinel-3.84.5-arm64.dmg', 230 * 1024 * 1024),
    asset('AquaSentinel-3.84.5-arm64.zip', 220 * 1024 * 1024),
    asset('AquaSentinel-3.84.5-x64.dmg', 235 * 1024 * 1024),
    asset('AquaSentinel-3.84.5-x64.dmg.blockmap', 90000),
    asset('AquaSentinel-android-3.84.5.apk', 130 * 1024 * 1024),
    asset('aquasentinel-server_3.84.5_amd64.deb'),
    asset('aquasentinel-server_3.84.5_amd64.deb.sha256', 100),
  ],
}

test('resolveRelease picks each platform installer and ignores look-alike files', () => {
  const { files, version, tag } = resolveRelease(release, platforms)
  assert.equal(version, '3.84.5')
  assert.equal(tag, 'v1.6.0-beta.3.84.5')
  assert.equal(files.windows.name, 'AquaSentinel-Setup-3.84.5.exe')
  assert.equal(files.linux.name, 'AquaSentinel-3.84.5-x86_64.AppImage')
  assert.equal(files.android.name, 'AquaSentinel-android-3.84.5.apk')
  assert.equal(files['mac-x64'].name, 'AquaSentinel-3.84.5-x64.dmg')
  assert.equal(files['mac-arm64'].name, 'AquaSentinel-3.84.5-arm64.dmg')
  assert.equal(files.windows.url, `${BASE}/AquaSentinel-Setup-3.84.5.exe`)
})

test('resolveRelease returns null for a platform the release has no installer for', () => {
  const noAndroid = { ...release, assets: release.assets.filter((a) => !a.name.endsWith('.apk')) }
  const { files } = resolveRelease(noAndroid, platforms)
  assert.equal(files.android, null)
  assert.ok(files.windows && files.linux)
})

test('resolveRelease never returns a link outside the releases repository', () => {
  const tampered = {
    ...release,
    assets: [{ name: 'AquaSentinel-Setup-9.9.9.exe', size: 1, browser_download_url: 'https://evil.example/AquaSentinel-Setup-9.9.9.exe' }],
  }
  assert.equal(resolveRelease(tampered, platforms).files.windows, null)
})

test('resolveRelease tolerates empty or malformed releases', () => {
  for (const bad of [undefined, null, {}, { assets: 'nope' }, { assets: [null, {}] }]) {
    const { files, version } = resolveRelease(bad, platforms)
    assert.equal(version, '')
    assert.deepEqual(files, { windows: null, 'mac-x64': null, 'mac-arm64': null, linux: null, android: null })
  }
})

test('formatSize', () => {
  assert.equal(formatSize(90 * 1024 * 1024), '90 MB')
  assert.equal(formatSize(5.5 * 1024 * 1024), '5.5 MB')
  assert.equal(formatSize(0), '')
  assert.equal(formatSize(undefined), '')
})

test('platform data is complete and consistent', () => {
  assert.equal(platformSummary, 'Windows, Macintosh, Linux and Android')
  assert.deepEqual(platforms.map((p) => p.id), ['windows', 'mac', 'linux', 'android'])
  for (const platform of platforms) {
    assert.ok(platform.steps.length >= 3, `${platform.id} has install steps`)
    assert.ok(platform.requirements.length >= 1, `${platform.id} has requirements`)
    for (const installer of platform.installers ?? [platform]) {
      assert.ok(installer.assetPattern.test(installer.fileHint.replace('<version>', '1.2.3')), `${installer.id} fileHint matches its own pattern`)
    }
    if (platform.installers) assert.ok(platform.chooseFile, `${platform.id} says which file to choose`)
  }
  assert.ok(firstTenMinutes.length >= 5 && firstTenMinutes.every((step) => step.title && step.body))
})
