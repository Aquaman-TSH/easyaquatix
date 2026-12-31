// Single source of truth for where Aquatic Sentinel runs and how to install it.
// Used by the Downloads page, the product page and the SEO generator.
//
// Facts here come from the official user manual in the releases repository
// (manual/01-getting-started.md, 16-remote-access.md, 17-android.md, 23-linux-server.md).
// When a release changes the installers or requirements, update this file.
//
// Keep this free of JSX and extensionless relative imports so Node can load it.

import { RELEASES_PAGE_URL } from '../services/versionService.js'

const MANUAL_BASE = 'https://github.com/Aquaman-TSH/aquasentinel-releases/blob/main'

export const APP_NAME = 'Aquatic Sentinel'
// The app's own site: features, integrations, live demo, fish disease guide.
export const APP_SITE_URL = 'https://as.easyaquatix.com'
export const MANUAL_URL = `${MANUAL_BASE}/manual/README.md`
export const REMOTE_ACCESS_GUIDE_URL = `${MANUAL_BASE}/manual/16-remote-access.md`
export const LINUX_SERVER_GUIDE_URL = `${MANUAL_BASE}/linux-server.md`
export const CONTROLLER_GUIDE_URL = `${MANUAL_BASE}/controller.md`
export const DISCORD_URL = 'https://discord.gg/AhDD86t4m2'
export { RELEASES_PAGE_URL }

// Platforms that can run the app itself (the "server" that does the work).
// assetPattern matches the file name of that platform's installer in a GitHub release.
// A platform with more than one installer lists them under `installers` instead.
export const platforms = [
  {
    id: 'windows',
    label: 'Windows',
    detail: 'Windows 10 or 11 (64-bit)',
    fileHint: 'AquaSentinel-Setup-<version>.exe',
    assetPattern: /^AquaSentinel-Setup-.+\.exe$/i,
    requirements: ['Windows 10 or 11 (64-bit)', '4 GB of memory (8 GB recommended)', 'About 750 MB of disk space'],
    steps: [
      'Download the installer and run it.',
      'If Windows shows "Windows protected your PC", click More info, then Run anyway. It appears because beta installers are not code-signed yet, not because Windows found a problem with the file.',
      'If Setup opens and goes away again, restart your computer and run it once more. An earlier Setup may still be open where you cannot see it.',
      'Choose an install folder (the default is fine). The installer adds a desktop shortcut and a Start Menu entry.',
      'Start Aquatic Sentinel. After this first install, updates install themselves and your data is kept.',
    ],
  },
  {
    id: 'mac',
    label: 'Macintosh',
    detail: 'macOS 13 or newer, Intel or Apple Silicon',
    // A browser can't reliably tell which chip a Mac has, so the page offers both files.
    installers: [
      {
        id: 'mac-x64',
        label: 'Intel',
        fileHint: 'AquaSentinel-<version>-x64.dmg',
        assetPattern: /^AquaSentinel-.+-x64\.dmg$/i,
      },
      {
        id: 'mac-arm64',
        label: 'Apple Silicon',
        fileHint: 'AquaSentinel-<version>-arm64.dmg',
        assetPattern: /^AquaSentinel-.+-arm64\.dmg$/i,
      },
    ],
    chooseFile:
      'Open the Apple menu and choose About This Mac. If it lists an Apple chip, such as M1 or M2, download Apple Silicon. If it lists an Intel processor, download Intel.',
    requirements: ['macOS 13 or newer', 'Intel or Apple Silicon'],
    steps: [
      'Open the .dmg file and drag AquaticSentinel to Applications.',
      'In Applications, right-click AquaticSentinel and choose Open, then Open again. The app is not signed with Apple yet, so macOS asks you to allow it. You only need to do this once.',
      'If macOS still blocks it, open System Settings, Privacy & Security, scroll down and choose Open Anyway.',
      'If macOS says the app is damaged, it is only reacting to the missing signature. Open Terminal, run xattr -cr /Applications/AquaticSentinel.app and open the app again.',
      'To update later, download the newer .dmg and install it.',
    ],
    note: 'This is our first Macintosh version, and we would love your feedback, especially on Apple Silicon, which we have not tested yet.',
  },
  {
    id: 'linux',
    label: 'Linux',
    detail: '64-bit Intel/AMD, Ubuntu 22.04 or newer',
    fileHint: 'AquaSentinel-<version>-x86_64.AppImage',
    assetPattern: /^AquaSentinel-.+-x86_64\.AppImage$/i,
    requirements: ['64-bit Intel or AMD', 'Ubuntu 22.04 or newer, or a distribution built on it'],
    steps: [
      'Download the AppImage file.',
      'Make it executable: right-click, Properties, then "Allow executing file as program" (or run chmod +x in a terminal). Then double-click it.',
      'Keep the file somewhere you own, such as ~/Applications. The app updates itself by replacing that file.',
    ],
    note: 'Want it on an always-on machine with no screen, like a mini PC or Raspberry Pi? There is also a Linux server preview you open from a browser.',
  },
  {
    id: 'android',
    label: 'Android',
    detail: 'Android 9 or newer',
    fileHint: 'AquaSentinel-android-<version>.apk',
    assetPattern: /^AquaSentinel-android-.+\.apk$/i,
    requirements: ['Android 9 or newer', 'About 130 MB of space'],
    steps: [
      'Download the APK and open it. Android will ask you to allow "install unknown apps" for your browser or file manager, because the app is not in an app store.',
      'Open Aquatic Sentinel, tap START SERVER, then tap Open Graphical Application.',
      'To keep it running overnight, allow it to ignore battery optimisation and leave the phone plugged in.',
    ],
    note: 'An old phone or tablet makes a good always-on tank controller. Installing through the free Obtainium app keeps it up to date automatically.',
  },
]

// Counts stated in the user manual (releases repository, manual/); update them when a release
// changes them.
export const appFacts = { parameters: 13, species: 424 }

// Devices that cannot run the app but can open it in a browser while one of the
// platforms above is running.
export const browserOnlyDevices = ['ios']

export const platformLabels = platforms.map((platform) => platform.label)
// "Windows, Macintosh, Linux and Android"
export const platformSummary = `${platformLabels.slice(0, -1).join(', ')} and ${platformLabels.at(-1)}`

export const firstTenMinutes = [
  {
    title: 'Install and open it',
    body: 'Pick your platform above. On Windows, Macintosh, Linux and Android the app runs on that device; everything else can use it from a browser.',
  },
  {
    title: 'Run the setup wizard',
    body: 'On first launch it asks for a tank name, the tank type (freshwater, saltwater, reef, planted or brackish) and its volume. Connecting a device is optional; you can skip it.',
  },
  {
    title: 'Log your first water test',
    body: 'Enter your temperature, pH, ammonia, nitrite and nitrate readings (Ctrl+L on a computer). The app shows where they sit against safe ranges for your tank type.',
  },
  {
    title: 'Add a weekly water-change reminder',
    body: 'Create a maintenance task so the app does the remembering (Ctrl+M on a computer).',
  },
  {
    title: 'Add your fish',
    body: 'Look species up in the built-in encyclopedia and add them to your tank, so health checks account for what you actually keep.',
  },
  {
    title: 'Optional: add an AI key and open it on your phone',
    body: 'The AI features use your own key; a free Google Gemini key covers all of them. To check your tank from your phone, at home or away, turn on Remote Access.',
  },
]
