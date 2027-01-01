// Goes through the support page in a real browser, on a desktop and a phone size, with a stand-in
// assistant: nothing reaches Claude, the person check or Formspree. Needs Playwright with Chromium,
// which is not a dependency of this site, so it is not part of `npm test`.
//
//   npm run build && npx vite preview --port 4311 --strictPort   (in a second terminal)
//   NODE_PATH=$(npm root -g) node scripts/support-page.browser.cjs
//
// Options: --base https://easyaquatix.com (the live page), --only onePress,look, --shots <folder>
const { chromium, devices } = require('playwright')
const option = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : '' }
const BASE = option('--base') || 'http://localhost:4311', SHOTS = option('--shots'), ONLY = option('--only').split(',').filter(Boolean)
const LINK = `${BASE}/support?product=aquatic-sentinel&version=1.6.0-beta.3.85.2&platform=windows&report=copied`
// A report as the app makes it, from a made-up home.
const SAMPLE = `Aquatic Sentinel support report 1
Version: 1.6.0-beta.3.85.2
Runs on: Windows 11, x64
Made: 2027-01-01 18:23 (UTC+00:00)
Device control: local

== What this points to
[problem] None of your devices answer this computer. When all of them are silent at once, the cause is rarely the devices. Look at the firewall on this computer, if it has one. Then look in the router for a setting such as AP isolation or client isolation, which keeps devices apart. Guest Wi-Fi often has it on.
[problem] Something on your network seems to block Tuya's cloud. Allow its addresses in the filter (tuyaus.com, tuyaeu.com, iotbing.com), or turn the filter off for a moment and run the check again.

== Internet
[ok] The internet answers.
[ok] Website names can be looked up (DNS).
[warning] A secure connection to a well-known website could not be made.

== Tuya's cloud
[problem] The address of Tuya's cloud cannot be found, while other websites can. A filter, such as Pi-hole, a parental control or a security setting in the router, may be blocking it.

== Devices
[warning] device-1: something answers at its address (net-A.44) but does not accept a connection. Close the Smart Life app on every phone and run the check again. The address may also belong to something else now.
[warning] device-2: something answers at its address (net-A.46) but does not accept a connection. Close the Smart Life app on every phone and run the check again. The address may also belong to something else now.

== Remote access
[info] Remote access is off.

== Recent activity
2027-01-01T18:22:54.796Z [LOG] [Scheduler] Starting...
2027-01-01T18:22:55.257Z [LOG] [main] Web server started on port 3480
2027-01-01T18:22:55.263Z [LOG] [TuyaUDP:6666] listening for Tuya device broadcasts
2027-01-01T18:22:59.716Z [LOG] [AutomationEngine] Started - polling every 60s

== Names
device-1 = Heater Plug
net-A = 192.168.77.x
device-2 = Old Skimmer
`
const REPORT = SAMPLE.replace(/\n/g, '\r\n') // as Windows hands it over
const stub = "window.turnstile={render(el,o){setTimeout(()=>o.callback('tok'),50);return 'w'},remove(){},reset(){}};const u=new URL(document.currentScript.src);const cb=u.searchParams.get('onload');if(cb&&window[cb])window[cb]();"
let failed = 0
const check = (n, ok, x = '') => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${n} ${x}`) }
const PRIVATE = /Heater Plug|Old Skimmer|192\.168/
async function open(b, opts, { allow = true, available = true, tokenMs = 50, fail = 0 } = {}) {
  const ctx = await b.newContext(opts), sent = [], mails = [], errors = []
  if (allow) await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE })
  await ctx.route('**/api/support/status', (r) => r.fulfill({ json: { available, siteKey: 'k' } }))
  await ctx.route('**/api/support/start', (r) => r.fulfill({ json: { ok: true, chat: 'c1' } }))
  await ctx.route('**/api/support/message', (r) => { sent.push(r.request().postDataJSON()); if (sent.length <= fail) return r.fulfill({ status: 503, json: { error: 'busy' } }); setTimeout(() => r.fulfill({ body: JSON.stringify({ reply: { text: 'I see that device-1 does not answer.', choices: [], fields: [] }, chat: 'c2', left: 20 }) + '\n' }), 300) })
  await ctx.route('https://formspree.io/**', (r) => { mails.push(r.request().postDataJSON()); r.fulfill({ json: { ok: true } }) })
  await ctx.route('https://challenges.cloudflare.com/**', (r) => r.fulfill({ contentType: 'text/javascript', body: stub.replace('50', String(tokenMs)) }))
  await ctx.route(/googleapis|gstatic/, (r) => r.abort())
  const p = await ctx.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', (e) => errors.push(e.message))
  // The clipboard as this page sees it: a stand-in, so that runs side by side do not share one.
  await ctx.addInitScript(({ allow }) => { navigator.clipboard.readText = async () => { if (!allow) throw new DOMException('no', 'NotAllowedError'); return window.name.startsWith('CLIP') ? window.name.slice(4) : '' } }, { allow })
  const copy = (t) => p.evaluate((t) => { window.name = 'CLIP' + t }, t)
  const press = (x) => p.getByRole('button', { name: x, exact: true }).click()
  const paste = (sel, t) => p.evaluate(({ sel, t }) => { const d = new DataTransfer(); d.setData('text/plain', t); return !(sel ? document.querySelector(sel) : document.body).dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })) }, { sel, t })
  const drop = (name, t) => p.evaluate(({ name, t }) => { const d = new DataTransfer(); d.items.add(new File([t], name)); const go = (type) => !document.querySelector('footer').dispatchEvent(new DragEvent(type, { dataTransfer: d, bubbles: true, cancelable: true })); return [go('dragover'), go('drop')] }, { name, t })
  const shot = async (n) => { if (SHOTS) await p.locator('main section').nth(1).screenshot({ path: `${SHOTS}/${n}.png` }) }
  return { ctx, p, sent, mails, errors, copy, press, paste, drop, shot }
}
const ANSWER = 'I see that Heater Plug does not answer'
const flows = {
  async onePress(b, name, opts) {
    const o = await open(b, opts), { p } = o
    await p.goto(LINK); await p.getByText('Your report is ready').waitFor(); await p.waitForTimeout(400); await o.shot(name + '-n1-ready')
    check(`${name}: one main button in sight, no second way to send`, !(await p.getByRole('button', { name: 'Get help', exact: true }).count()) && !(await p.getByText('Not sent yet').count()) && !(await p.locator('#support-version').count()))
    check(`${name}: the button is on the first screen`, await p.getByRole('button', { name: 'Analyze my report' }).evaluate((e) => { const c = e.closest('div.rounded-2xl').getBoundingClientRect(), r = e.getBoundingClientRect(); return r.bottom - c.top < innerHeight }))
    check(`${name}: no sideways scrolling`, (await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0)
    await o.copy('hunter22 my password'); await o.press('Analyze my report'); await p.getByText('is not a report from Aquatic Sentinel').waitFor()
    check(`${name}: anything else is refused, not shown and not sent`, !(await p.content()).includes('hunter22') && !o.sent.length)
    await o.copy(REPORT); await o.press('Analyze my report'); await p.getByText('Going through your report').waitFor(); await o.shot(name + '-n2-working'); await p.getByText(ANSWER).waitFor()
    const [m] = o.sent
    check(`${name}: one press sent it, cleaned`, o.sent.length === 1 && m.text === 'Please analyze my report.' && m.file.kind === 'report' && m.file.text.includes('device-1') && !PRIVATE.test(m.file.text), m.text)
    await p.getByText('See what was sent').click(); const shown = await p.locator('pre').innerText()
    check(`${name}: what was sent can be read in the chat`, shown.replace(/\s+/g, ' ').trim() === m.file.text.replace(/\s+/g, ' ').trim()); await o.shot(name + '-n3-chat')
    check(`${name}: the link no longer asks for it, and the chat goes on`, !p.url().includes('report=') && await p.getByRole('button', { name: 'Analyze a copied report' }).isVisible() && await p.getByRole('button', { name: 'Add a log or report' }).isVisible() && await p.getByRole('button', { name: 'Send', exact: true }).isVisible())
    // A second report while this chat is open, now with words of their own
    await p.goto(LINK); await p.getByText('Here is your chat from before').waitFor(); await o.copy(REPORT); await p.locator('#support-question').fill('Now the heater plug is back'); await p.keyboard.press('Enter'); await p.waitForTimeout(200)
    check(`${name}: Enter does not send the words without the report`, o.sent.length === 1)
    await o.press('Analyze my report'); await p.getByText(ANSWER).nth(1).waitFor()
    check(`${name}: a second report goes on with the chat, with their words`, o.sent.length === 2 && o.sent[1].chat === 'c2' && o.sent[1].text.startsWith('Now the heater plug is back') && o.sent[1].file.kind === 'report'); await o.shot(name + '-n4-second')
    // Asked for in the chat
    await o.copy(REPORT); await o.press('Analyze a copied report'); await p.getByText(ANSWER).nth(2).waitFor(); check(`${name}: in the chat one press is enough too`, o.sent.length === 3)
    check(`${name}: no page errors`, !o.errors.length, o.errors.join('|').slice(0, 300))
  },
  async look(b, name, opts) {
    const o = await open(b, opts), { p } = o
    await p.goto(LINK); await o.copy(REPORT); await o.press('Look at it first'); await p.getByText('Report from Aquatic Sentinel').waitFor(); await p.waitForTimeout(500)
    await p.getByText('See exactly what will be sent').click(); const shown = await p.locator('pre').innerText(); await o.shot(name + '-n5-look')
    check(`${name}: looking sends nothing`, !o.sent.length && shown.includes('device-1') && !PRIVATE.test(shown))
    check(`${name}: and there is one clear button`, await p.getByRole('button', { name: 'Analyze my report', exact: true }).count() === 1)
    await o.press('Analyze my report'); await p.getByText(ANSWER).waitFor(); check(`${name}: exactly that was sent`, o.sent[0].file.text.replace(/\s+/g, ' ').trim() === shown.replace(/\s+/g, ' ').trim())
    check(`${name}: no page errors`, !o.errors.length, o.errors.join('|').slice(0, 300))
  },
  async slow(b, name, opts) { // the check for people takes its time, and the first try fails
    const o = await open(b, opts, { tokenMs: 2500, fail: 1 }), { p } = o
    await p.goto(LINK); await o.copy(REPORT); await o.press('Analyze my report'); await p.getByText('One moment, it is about to go').waitFor(); await o.shot(name + '-n6-wait')
    check(`${name}: it waits for the check`, !o.sent.length); await p.getByText('The assistant is busy').waitFor(); await o.shot(name + '-n7-busy')
    check(`${name}: after a failure the report is still there`, await p.getByText('Report from Aquatic Sentinel').isVisible() && (await p.locator('#support-question').inputValue()) === '')
    await p.waitForTimeout(2800); check(`${name}: and it does not go again by itself`, o.sent.length === 1)
    await o.press('Analyze my report'); await p.getByText(ANSWER).waitFor(); check(`${name}: trying again works`, o.sent.length === 2)
    check(`${name}: no page errors`, !o.errors.length, o.errors.join('|').slice(0, 300))
  },
  async refused(b, name, opts) {
    const o = await open(b, opts, { allow: false }), { p } = o
    await p.goto(LINK); await o.press('Analyze my report'); await p.locator('#report-paste').waitFor()
    check(`${name}: refused, so the box to paste in has the focus`, await p.evaluate(() => document.activeElement.id === 'report-paste')); await o.shot(name + '-n8-paste')
    check(`${name}: other text in that box is refused`, await o.paste('#report-paste', 'hello') && await p.getByText('is not a report').isVisible())
    check(`${name}: ordinary pasting in the question is left alone`, !(await o.paste('#support-question', 'my heater')))
    await o.paste('#report-paste', REPORT); await p.getByText(ANSWER).waitFor(); check(`${name}: pasting sends it`, o.sent.length === 1)
    const q = await open(b, opts, { allow: false }); await q.p.goto(LINK); await q.press('Look at it first'); await q.p.locator('#report-paste').waitFor(); await q.paste('#report-paste', REPORT); await q.p.getByText('See exactly what will be sent').waitFor(); await q.p.waitForTimeout(500)
    check(`${name}: pasting after "Look at it first" does not send`, !q.sent.length)
    check(`${name}: no page errors`, !o.errors.length && !q.errors.length, [...o.errors, ...q.errors].join('|').slice(0, 300))
  },
  async saved(b, name, opts) {
    const o = await open(b, opts), { p } = o
    await p.goto(LINK.replace('=copied', '=saved')); await p.getByText('Your report is saved on your computer').waitFor(); await o.shot(name + '-n9-saved')
    await o.drop('notes.txt', 'just some notes\nabout fish\n'); await p.getByText('notes.txt').waitFor(); await p.waitForTimeout(500)
    check(`${name}: another file is not sent by itself`, !o.sent.length && await p.getByRole('button', { name: 'Analyze this file' }).isVisible()); await o.press('Remove')
    const [c0] = await Promise.all([p.waitForEvent('filechooser'), o.press('Look at it first')]); await c0.setFiles({ name: 'mine.txt', mimeType: 'text/plain', buffer: Buffer.from(REPORT) }); await p.getByText('See exactly what will be sent').waitFor(); await p.waitForTimeout(500)
    check(`${name}: a saved report can be looked at first`, !o.sent.length); await o.press('Remove')
    await o.drop('aquatic-sentinel-support-report.txt', REPORT); await p.getByText(ANSWER).waitFor(); check(`${name}: the saved report goes right away`, o.sent.length === 1 && o.sent[0].file.kind === 'report')
    const [chooser] = await Promise.all([p.waitForEvent('filechooser'), o.press('Add a log or report')]); await chooser.setFiles({ name: 'report2.txt', mimeType: 'text/plain', buffer: Buffer.from(REPORT) }); await p.getByText('report2.txt').waitFor(); await p.waitForTimeout(500)
    check(`${name}: a file chosen in the chat waits for the button`, o.sent.length === 1); await o.press('Analyze my report'); await p.getByText(ANSWER).nth(1).waitFor(); check(`${name}: and then goes`, o.sent.length === 2)
    check(`${name}: no page errors`, !o.errors.length, o.errors.join('|').slice(0, 300))
  },
  async person(b, name, opts) {
    const o = await open(b, opts), { p } = o
    await p.goto(LINK); await o.press('Send it to a person instead'); await o.copy(REPORT); await o.press('Add the report you copied'); await p.getByText('It has the names of your devices').waitFor(); await p.waitForTimeout(400)
    check(`${name}: on the form nothing goes before Send`, !o.sent.length && !o.mails.length); await o.shot(name + '-n10-person')
    await p.locator('#case-title').fill('Offline'); await p.locator('#case-problem').fill('Heater offline'); await p.locator('#case-email').fill('a@example.com'); await o.press('Send'); await p.getByText('Your reference is').waitFor()
    check(`${name}: the person gets the report`, /support report:/.test(o.mails[0].message) && o.mails[0].message.includes('device-1 = Heater Plug'))
    const q = await open(b, opts, { available: false }); await q.p.goto(LINK); await q.copy(REPORT); await q.press('Add the report you copied'); await q.p.getByText('Report from Aquatic Sentinel').waitFor(); check(`${name}: also with the assistant off`, true)
    check(`${name}: no page errors`, !o.errors.length && !q.errors.length, [...o.errors, ...q.errors].join('|').slice(0, 300))
  },
  async ordinary(b, name, opts) {
    const o = await open(b, opts), { p } = o
    await p.goto(BASE + '/support?product=aquatic-sentinel'); await o.press('Something else'); await o.shot(name + '-n11-ordinary')
    check(`${name}: an ordinary visit is as it was`, !(await p.getByRole('button', { name: 'Analyze my report' }).count()) && await p.getByRole('button', { name: 'Add a log or report' }).isVisible() && await p.locator('#support-version').isVisible() && await p.getByRole('button', { name: 'Get help', exact: true }).isVisible())
    await p.locator('#support-question').fill('My plug is offline'); await o.press('Get help'); await p.getByText(/device-1 does not answer/).waitFor(); check(`${name}: and a question goes without a file`, !o.sent[0].file && o.sent[0].text === 'My plug is offline')
    await p.locator('#support-question').fill('still'); await p.keyboard.press('Enter'); await p.getByText(/device-1 does not answer/).nth(1).waitFor(); check(`${name}: Enter sends in the chat`, o.sent.length === 2)
    const q = await open(b, opts); await q.p.goto(BASE + '/support?product=aquatic-sentinel'); await q.press('Give it to the assistant'); await q.shot(name + '-n12-any'); await q.copy(REPORT); await q.press('Analyze my report'); await q.p.getByText(ANSWER).waitFor(); check(`${name}: who says they have one gets the same button`, q.sent.length === 1)
    check(`${name}: no page errors`, !o.errors.length && !q.errors.length, [...o.errors, ...q.errors].join('|').slice(0, 300))
  },
}
;(async () => {
  const b = await chromium.launch(), jobs = []
  for (const [n, opts] of [['desktop', { viewport: { width: 1280, height: 900 } }], ['phone', { ...devices['Pixel 7'] }]]) for (const f of Object.keys(flows).filter((k) => !ONLY.length || ONLY.includes(k))) jobs.push(flows[f](b, n, opts).catch((e) => { failed++; console.log('FAIL', n, f, e.message.slice(0, 500)) }))
  await Promise.all(jobs); await b.close(); console.log(`${failed} failed`); process.exit(failed ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
