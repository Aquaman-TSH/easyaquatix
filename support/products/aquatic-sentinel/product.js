import { log } from './log.js'

const MANUAL = 'https://github.com/Aquaman-TSH/aquasentinel-releases/blob/main/manual'

export const aquaticSentinel = {
  id: 'aquatic-sentinel',
  name: 'Aquatic Sentinel',
  // Starts the reference number of a case, e.g. AS-7K3F2.
  casePrefix: 'AS',
  tagline: 'The aquarium app, its Linux server and the touchscreen controller',
  icon: '/images/app/aquatic-sentinel-icon.png',
  // What "Which device?" offers. `id` is what a link may carry as ?platform=.
  platforms: [
    { id: 'windows', label: 'Windows' },
    { id: 'macos', label: 'Macintosh' },
    { id: 'linux', label: 'Linux' },
    { id: 'linux-server', label: 'Linux server' },
    { id: 'android', label: 'Android' },
    { id: 'browser', label: 'Web browser (phone, iPad or remote access)' },
    { id: 'controller', label: 'Aquatic Sentinel Controller' },
  ],
  // Common reasons to write, offered as a first sentence.
  starters: [
    'My devices show offline.',
    'A schedule or automation did not run.',
    'Remote access from my phone does not work.',
    'Please check my computer and network with me.',
  ],
  versionHint: 'At the bottom of the left menu, for example 3.85.2',
  manualUrl: `${MANUAL}/README.md`,
  // How to read a diagnostic log that a visitor hands over.
  log,
  troubleshootingUrl: `${MANUAL}/20-troubleshooting.md`,
  // Where scripts/support-guide.mjs reads the manual from. Public repositories only.
  manual: {
    repo: 'Aquaman-TSH/aquasentinel-releases',
    branch: 'main',
    index: 'manual/README.md',
    versionPattern: /\*\*For version ([\w.-]+)\*\*/,
    extraFiles: ['controller.md', 'linux-server.md'],
  },
}
