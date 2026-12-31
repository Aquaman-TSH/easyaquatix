// How to read Aquatic Sentinel's diagnostic log. Used in the visitor's browser, so that the
// file itself never leaves their computer: see src/services/supportLog.js. What each event
// means and what to do about it is in evidence.js, which only the server has.

export const log = {
  // How a support report from the app begins.
  report: /^Aquatic Sentinel support report \d/,

  // Said when somebody presses "Add the report you copied" and copied something else.
  copyAgain: 'In the app, press Get Help, Run the check and Send to support, then come back here.',

  // Where names that people gave their things appear. The group's name says what it is, and
  // `id` is the device id next to it, so that both get the same label.
  names: [
    /\[LanFailover\] [⚠✓] (?<device>.+?) \((?<id>[^()\s]+)\) (?:at|back)/,
    /\[TuyaUDP\] .{0,4}healed "(?<device>[^"]+)"/,
    /\[TuyaUDP\] .{0,3}"(?<device>[^"]+)" also has/,
    /\[Scheduler\] Firing \([^)]*\): (?<schedule>.+?) → \S+ on (?<device>.+)$/,
    /\[Scheduler\] [✓✗] (?<schedule>.+?)(?: (?:fired|tested) successfully| failed:|: )/,
    /\[Scheduler\] Error firing (?<schedule>.+?):/,
    /\[Scheduler\] (?<schedule>.+?) (?:tested|fired) — simulated/,
    /\[AutomationEngine\] (?:Error in rule )?"(?<automation>[^"]+)"/,
    /\[AutomationEngine\] ✓ (?:brightness|colour) \S+ → (?<device>.+?) \(/,
    /\[BleRescue\] (?<device>.+?): (?:switched|Bluetooth|reachable|manual)/,
    /\[main\] BLE (?:discovered|auto-pick): (?<device>.+?) (?:id|mac):/,
    /\[Zigbee\] paired (?<device>.+?) \((?<id>[^()\s]+)\)/,
  ],

  // Never part of the extract: doors opening and closing, AI chats, and other private things
  // that have nothing to do with a fault.
  skip: /\[(?:ContactSensorWatch|GarageRelayWatch|personal|push|voice:[^\]]*|ai:chat|FamilyHealth|activityLog)\]/,

  // Written every minute and of no use as context.
  noise: /\[AutomationEngine\] (?:Tick at|Evaluating|Already running)|\[Local\] (?:Creating TuyAPI|Connected to|set\(\{)/,

  // The home address of a device, and the networks that the computer searched for devices.
  deviceAddress: /\[Local\] Creating TuyAPI device: id=(?<id>\S+) ip=(?<ip>\d+\.\d+\.\d+\.\d+)/,
  searched: /(?:\[LAN Scan\] Done .* across |\[FindDevice\] Ping sweep found \d+ live hosts on )(.+)$/,

  // Written when the app starts.
  started: /\[DebugLogger\] File logging started/,

  // What is counted, in this order: the first one that fits a line is the one that counts.
  events: [
    { id: 'lan-unreachable', label: 'Device is on the network but this computer cannot reach it, so the cloud is used', re: /\[LanFailover\] ⚠/, down: true },
    { id: 'lan-restored', label: 'Device can be reached on the home network again', re: /\[LanFailover\] ✓/ },
    { id: 'wrong-key', label: 'Device answered, but the key or protocol version did not fit', re: /\[(?:Local|LocalListener|Diagnose|Local Test)\].*(?:hmac|decrypt|key mismatch|unvalid|wrong key)/i },
    { id: 'device-refused', label: 'Device refused or dropped the connection', re: /\[Local\].*(?:ECONNREFUSED|ECONNRESET|EPIPE|socket hang up)/i, down: true },
    { id: 'no-route', label: 'No route to the device from this computer', re: /\[Local\].*(?:EHOSTUNREACH|ENETUNREACH|EHOSTDOWN|EADDRNOTAVAIL)/i, down: true },
    { id: 'device-timeout', label: 'Device did not answer in time', re: /\[Local\] (?:Status error|Device error|Command error).*(?:time(?:d)? ?out|ETIMEDOUT)/i, down: true },
    { id: 'lookup-failed', label: 'A web address could not be looked up (no internet, or DNS)', re: /ENOTFOUND|EAI_AGAIN|getaddrinfo/ },
    { id: 'internet-failed', label: 'A connection to the internet failed', re: /fetch failed|ENETDOWN|UND_ERR_CONNECT|ERR_INTERNET_DISCONNECTED|ERR_NETWORK_CHANGED/ },
    { id: 'port-taken', label: 'A network port the app needs is already in use', re: /EADDRINUSE|failed to bind port|Failed to start web server/ },
    { id: 'address-changed', label: "Device got a new address from the router; the app followed it", re: /\[TuyaUDP\].*healed "[^"]+": / },
    { id: 'address-clash', label: 'Two devices have the same address on file', re: /\[TuyaUDP\].*also has .* on file/ },
    { id: 'version-changed', label: "Device's protocol version was corrected", re: /\[TuyaUDP\].*healed "[^"]+" protocol/ },
    { id: 'schedule-failed', label: 'Schedule ran but the device did not switch', re: /\[Scheduler\] (?:✗|Error firing)/ },
    { id: 'schedule-ok', label: 'Schedule switched its device', re: /\[Scheduler\] ✓/ },
    { id: 'automation-error', label: 'Automation stopped with an error', re: /\[AutomationEngine\] (?:Error in rule|Tick error)/ },
    { id: 'signin-lost', label: 'The Tuya / Smart Life sign-in was refused or could not be opened', re: /sign-in cannot be opened|token (?:is )?invalid|token expired|sign invalid|permission deny/i },
    { id: 'tuya-allowance', label: 'The Tuya developer account ran out of its allowance or expired', re: /quota|28841\d{3}|trial.*expired|subscription.*expired/i },
    { id: 'kasa-account', label: 'Kasa device wants the TP-Link account', re: /\[Kasa\].*(?:NEEDS_ACCOUNT|WRONG_ACCOUNT)/ },
    { id: 'kasa-unreachable', label: 'Kasa device did not answer', re: /\[Kasa\].*(?:UNREACHABLE|TIMEOUT|ETIMEDOUT)/, down: true },
    { id: 'tunnel-failed', label: 'Remote access could not start or lost its connection', re: /\[Tunnel\].*(?:Auto-start failed|attempt \d+ (?:failed|timed out)|\bERR\b|failed to|context deadline|error code)/i },
    { id: 'tunnel-up', label: 'Remote access connected', re: /\[Tunnel\].*(?:Registered tunnel connection|URL:|Auto-started)/ },
    { id: 'save-failed', label: 'The database could not be saved or read', re: /Failed to save database|Database init error|IOERR|disk is full|ENOSPC|\[recovery\] (?:reload failed|no on-disk)/ },
    { id: 'usb-radio', label: 'Problem with the Zigbee USB stick', re: /\[Zigbee\].*(?:error|not started|failed|lost|unplugged)/i },
    { id: 'sensor-fault', label: 'Sensor gave readings that cannot be right', re: /\[SensorQA\] (?:FAULT|FROZEN|STUCK|[A-Z]+) / },
    { id: 'crash', label: 'The app hit an unexpected error', re: /uncaughtException:|unhandledRejection|window could not load/ },
  ],

  // Numbers that the app writes about the network. The newest one is shown.
  readings: [
    { label: 'Device broadcasts heard in 90 seconds', re: /\[TuyaUDP\] (?<packets>\d+) packets in 90s .*?(?<devices>\d+) distinct devices/, show: (g) => `${g.packets} packets from ${g.devices} devices` },
    { label: 'Last network scan', re: /\[LAN Scan\] Done\s+-\s+(?<n>\d+) Tuya device/, show: (g) => `${g.n} Tuya devices found` },
    { label: 'Last address sweep', re: /\[FindDevice\] Ping sweep found (?<n>\d+) live hosts/, show: (g) => `${g.n} things answered` },
  ],
}
