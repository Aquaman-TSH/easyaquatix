// Checks for Aquatic Sentinel itself and the programs people use with it. See support/checks.

export const checks = [
  {
    id: 'check:connection-report',
    title: 'Making a connection report in Aquatic Sentinel',
    topics: 'Get Help button, connection check, support report, devices offline, network problem',
    text: `The best evidence for anything about devices, the network or remote access. It is in newer versions only. The person does this in Aquatic Sentinel, on the computer that runs it, not through the remote link.

1. In the left menu, near the bottom, click Get Help. If it is not there, their version does not have it yet: use check:diagnostic-log instead, and mention that updating brings it.
2. Press Run the check. It takes up to a minute and switches nothing on or off.
3. Read what it says: every line is fine, a warning or a problem, in plain words. It may already name the cause.
4. Press Send to support. It copies the report and opens this support page in their browser. There they press "Analyze my report", and it comes to you at once. If the browser asks whether the page may see what was copied, they allow it; if it does not work, pressing Ctrl + V on the page (⌘ + V on a Macintosh) does the same.
   No Send to support button? Then press Save report, come back to this page, press "Add a log or report", choose the file and press "Analyze my report". Dragging the file onto this page works too.

If this chat is not on the page that opened, it opened in another browser: they can come back to this one and press "Analyze a copied report" here. To read what is sent before it goes, they press "Look at it first" on the page that opened. Names of devices and addresses are replaced by labels.

If they are writing to you from another device, such as a phone, the file is on the computer: they can open this page there and start a chat with the file, or send themselves the file.`,
  },
  {
    id: 'check:diagnostic-log',
    title: 'Getting the diagnostic log from Aquatic Sentinel',
    topics: 'debug log, Debug Logging, Open Folder, Download Log, aquasentinel-debug.log',
    text: `The log shows what the app did minute by minute. It is off until someone turns it on, so it only helps for things that happen after that.

1. In Aquatic Sentinel, on the computer that runs it, open Settings, then System, then Debug Logging.
2. Is "Write debug log to file" ticked? If not, tick it now. Then the problem has to happen once more, or make it happen: refresh the device that is offline, or wait for the next schedule.
3. Windows and Macintosh: press Open Folder. The file is aquasentinel-debug.log. Older parts end in .1, .2 and so on, with .1 the most recent of them.
   Linux server and Android: press Download Log, in the browser on that same machine. It is not offered through remote access.
4. Back on this page, press "Add a log or report" near the message box and choose the file, or drag the file from the folder onto this page. If they know when it went wrong, have them fill in that time: the extract is then about that moment.

The browser cleans the file on their own computer and shows what will be sent. They must not post the raw file anywhere public: it can contain their remote access link.

If they are writing to you from another device, such as a phone, the file is on the computer: they can open this page there and start a chat with the file.`,
  },
  {
    id: 'check:smart-life',
    title: 'Checking a device in the Smart Life or Tuya app',
    topics: 'Smart Life, Tuya Smart, device offline in the phone app, Wi-Fi signal, device information',
    text: `Goal: find out whether the device itself is online. This is the quickest way to split "the device is off the network" from "the computer cannot reach it".

1. On the phone, open Smart Life (or Tuya Smart) and find the device. Does its tile say Offline?
2. Open the device and tap the pencil or the three dots at the top right.
3. Under Device Information they can see its IP address. Ask for only the first three numbers.
4. Many devices have "Check device network" or "Device network" on the same page. It shows the Wi-Fi strength. Around -30 to -65 is good, weaker than -75 is a poor signal.
5. Close the app completely afterwards: swipe it away in the list of open apps. Leaving it open can cause conflicts with Aquatic Sentinel.

Only try switching something with a lamp on the plug, never a heater, filter, pump, CO2 or doser.

What it means:
- Offline there too: the device has lost Wi-Fi or power. Unplug it for 10 seconds if nothing important hangs on it. If it stays offline, it has to be connected to Wi-Fi again in Smart Life. They should not remove it from the account first.
- Online there, offline in Aquatic Sentinel: the way from the computer to the device is the problem. Continue with the connection report, or check:same-network.
- Online there, and the first three numbers differ from the computer's: two networks.`,
  },
  {
    id: 'check:device-form',
    title: "Checking a device's address and version in Aquatic Sentinel",
    topics: 'Diagnose button, protocol version, Smart Network Scan, Identify, connects but does nothing',
    text: `For one Tuya device that shows offline or connects without doing anything, while others work. On the computer that runs Aquatic Sentinel; these are blocked over remote access.

1. Open Devices. Press Smart Network Scan and wait for it to finish. Devices that were already added show greyed out.
2. Is the device in the list? If yes, the computer can see it. If no, continue with check:smart-life.
3. Open the device's form (edit), then Advanced, then press Diagnose. It tries each protocol version and picks the one that returns the most real data. Save.
4. Look at the card: it should no longer say offline.

Identify flashes a device so they can see which one it is. Do not use it on a plug that runs a heater, filter, pump, CO2 or doser: it may switch the plug off and on.`,
  },
  {
    id: 'check:water-readings',
    title: 'Checking water test results',
    topics: 'check my water parameters, water test, readings in range, ammonia, nitrite, nitrate, pH, temperature, KH, GH, salinity',
    text: `Goal: say which readings need attention and what to do next. You cannot see the readings in their app.

1. If they have not given any numbers yet, tell them both ways in two sentences, and add the boxes:
   - In the app, without typing: on the Parameters page they pick the tank, and every tile is green, amber or red. With an AI key set up, they can also open AI Assistant (it is in Advanced View), choose the tank, then AI Ideas, then "Analyze my water params". That one reads their saved readings by itself.
   - Here: they type the results into the boxes under your message. Use this line: [[fields: Type of tank | Temperature | pH | Ammonia (ppm) | Nitrite (ppm) | Nitrate (ppm) | KH (dKH) | Anything else]]
2. When you have numbers, open 21-reference#default-safe-ranges and compare each one with the column for their type of tank. The type decides, so ask for it if it is missing. They may have set ranges of their own in Settings, Water, and those win. 25 or so for a temperature is Celsius: convert it.
3. Answer with what is out of range first, then "the rest is fine". Do not list every reading.

What it means:
- Ammonia or nitrite above 0: urgent. Change part of the water now, with treated water of the same temperature, hold off feeding for a day, and test again tomorrow. Ask whether the tank is new or something died.
- Nitrate too high: a water change, and a look at feeding and the time since the last one.
- pH or KH out of range: test once more before doing anything. No quick corrections, because a sudden change harms animals more than a steady value. A low KH lets the pH drop.
- Temperature out of range: check it with a separate thermometer first. If a heater or chiller will not switch, that comes first.
- A value that cannot be right: test again, or check the probe's calibration.

If nothing is out of range but animals look unwell, follow the rule on animal health. Suggest that they log the test with + Manual Log on the Parameters page, so that the app watches it from now on.`,
  },
  {
    id: 'check:windows-setup',
    title: 'When Setup closes by itself on Windows',
    topics: 'installer crashes, installer disappears, will not install, Setup goes away, update does not install, Windows',
    text: `Setup shows for a moment, or not at all, and is gone without a message. The known cause is an earlier Setup that is still open, hidden or stuck: every new one then closes at once. Restarting the computer clears it, and that has fixed it. When Setup closes this early it has changed nothing, and installing over an existing version keeps tanks, devices and settings.

1. Restart the computer: Start, Power, Restart.
2. If Aquatic Sentinel starts by itself, quit it from its icon near the clock.
3. Run Setup once and give it a moment, because it is a large file. Look on the taskbar and behind other windows before starting it again.
4. "Windows protected your PC": More info, then Run anyway.
5. "Who should this application be installed for?": keep "Only for me". The other choice needs an administrator.
6. "AquaticSentinel is running": press OK, and Setup closes it.

If it still closes:
- Download the file again. It is about 200 MB, and an incomplete one does not run.
- Open Windows Security, then Virus & threat protection, then Protection history. If there is a line about Aquatic Sentinel or its Setup, do not have them allow it or switch anything off: put its exact words in a case for a person.
- Otherwise ask for the last window they saw and prepare a case.`,
  },
  {
    id: 'check:remote-access',
    title: 'Testing remote access step by step',
    topics: 'remote link not working, tunnel, trycloudflare, phone away from home, permanent address, cloudflared',
    text: `Goal: find which part of the way fails: the computer at home, the link, or the phone. They must not send you the link: whoever has it may be able to open their app.

1. At home, on the computer: is Aquatic Sentinel open, and does it work there? Remote access needs that computer awake and online. If it sleeps, use check:sleep.
2. Open Settings, then System, then Remote Access. What does it say: running, stopped, or an error? Read the error out.
3. A temporary link changes every time it starts. After a restart of the app or the computer, the old link and bookmark are dead: copy the new one.
4. On the phone, turn Wi-Fi off, and open the new link using mobile data.
5. If a pairing code is asked for, that is a security step, not a fault. Pairing is under Who Can Connect on the computer.

What it means:
- Works on mobile data but not on the home Wi-Fi: a filter at home blocks the address. See check:internet.
- "Could not start" or "timed out" on the computer: temporary links are a free Cloudflare service and are sometimes slow or unavailable. Try once more in ten minutes. A permanent address does not depend on it.
- It worked for days and stops: the computer slept or restarted.`,
  },
]
