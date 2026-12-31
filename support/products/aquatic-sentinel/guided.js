// Step-by-step help for Aquatic Sentinel: the visitor answers with buttons, and no AI is used.
// This file is sent to the browser, so it holds public facts only, from the guide.
//
// How it works (see src/services/supportGuided.js): a check begins at its first step. A step
// has `text` (what to do), `ask` (the question) and `choices`, each a [button, next step].
// The next step is a step of the same check, "other-check/step", 'fixed' or 'help'. `did` is
// what the visitor has done after the step, for the assistant or person who takes over.
//
// The rules for checks apply (AGENTS.md): nothing that can do harm, and tests only on a lamp.
// Every name in **bold** has to be in the guide; the tests look it up. Names that belong to
// Windows, a phone or a router go in “quotes”.

const FIXED = ['Yes, that fixed it', 'fixed']

const urgent = {
  id: 'urgent',
  title: 'Something urgent',
  summary: 'Water on the floor, a burning smell, a heater, filter or CO2 out of control, or animals in trouble',
  steps: {
    what: {
      ask: 'What is happening?',
      choices: [
        ['A burning smell, smoke or a wet plug', 'electric'],
        ['Water on the floor, or a leak alarm', 'water'],
        ['The water is too warm or too cold, or a heater or chiller will not switch', 'heat'],
        ['A filter or air pump has stopped', 'filter'],
        ['CO2 or a doser keeps running', 'co2'],
        ['The animals look unwell', 'animals'],
      ],
    },
    electric: {
      text: 'If you see flames or a lot of smoke, get everyone out and call the emergency number.\n\nOtherwise:\n1. Switch off the breaker for that outlet first.\n2. Only then unplug it, with dry hands.\n3. Leave that plug and everything on it unplugged. Do not try it again.\n4. Run the filter, and a heater that has its own thermostat, from another wall outlet that is dry.',
      did: 'Switched off the power and unplugged it',
      ask: 'What would you like to do now?',
      choices: [['It is safe now, help me further', 'help'], ['It is solved', 'fixed']],
    },
    water: {
      text: '1. Keep out of the water if it touches a plug or a power strip. Switch off the breaker first.\n2. Stop where it comes from: unplug the pump or top-off with dry hands, and close the valve by hand.\n3. Look at the tank. If the water is low, unplug the heater, because a heater should not run dry.\n4. Do not rely on the app for this equipment until it is solved.',
      did: 'Stopped the water by hand',
      ask: 'What would you like to do now?',
      choices: [['It is safe now, help me further', 'help'], ['It is solved', 'fixed']],
    },
    heat: {
      text: '1. Check the temperature with a separate thermometer.\n2. Too warm: unplug the heater at the wall, with dry hands.\n3. Too cold: plug the heater straight into a wall outlet, but only if it has its own thermostat.\n4. Do not rely on the app for the heater or chiller until this is solved.',
      did: 'Checked the temperature with a separate thermometer and switched the heater by hand',
      ask: 'What would you like to do now?',
      choices: [
        ['The temperature is safe, help me further', 'help'],
        ['A device shows offline', 'devices-offline/count'],
        ['It is solved', 'fixed'],
      ],
    },
    filter: {
      text: '1. Plug the filter or air pump straight into a wall outlet, if the plug and your hands are dry.\n2. If it does not run there either, the equipment itself has stopped. Get air into the water another way, such as another air pump or a small pump that moves the surface.\n3. Do not rely on the app for it until this is solved.',
      did: 'Plugged it straight into a wall outlet',
      ask: 'What would you like to do now?',
      choices: [
        ['It runs again, help me further', 'help'],
        ['Its smart plug shows offline', 'devices-offline/count'],
        ['It is solved', 'fixed'],
      ],
    },
    co2: {
      text: '1. Unplug the CO2 valve or the doser at the wall, with dry hands, and close the valve on the CO2 bottle by hand.\n2. If CO2 ran on, let an air pump run so that more air gets into the water.\n3. Leave it unplugged until this is solved.',
      did: 'Unplugged it and closed the valve by hand',
      ask: 'What would you like to do now?',
      choices: [
        ['It has stopped, help me further', 'help'],
        ['Its smart plug shows offline', 'devices-offline/count'],
        ['It is solved', 'fixed'],
      ],
    },
    animals: {
      text: '1. Test ammonia, nitrite, nitrate, pH and temperature now.\n2. Check that the filter and the air pump are running.\n3. In the app, open **Problems & Diseases** and compare what you see.\n4. If it is getting worse quickly, call an aquatic vet. Software support cannot tell you what is wrong with an animal.',
      did: 'Tested the water and checked the filter and air pump',
      ask: 'What would you like to do now?',
      choices: [['Help me with the app', 'help'], ['It is solved', 'fixed']],
    },
  },
}

const devicesOffline = {
  id: 'devices-offline',
  title: 'My devices show offline',
  steps: {
    animals: {
      ask: 'Does an offline device run a heater, chiller, filter, pump, CO2 or a doser?',
      choices: [['Yes', 'safe'], ['No', 'count']],
    },
    safe: {
      text: 'Look after the animals first:\n- Check the water temperature with a separate thermometer.\n- Filter, pump or air pump: plug it straight into a wall outlet, with dry hands. Do the same for a heater or chiller that has its own thermostat.\n- CO2, doser or top-off: leave it unplugged.\n- Do not rely on the app for this equipment until it is solved.',
      did: 'Took care of the equipment by hand',
      ask: 'Is the equipment safe for now?',
      choices: [['Yes', 'count'], ['No, I need help now', 'help']],
    },
    count: {
      ask: 'How many devices show offline?',
      choices: [['One', 'kind'], ['Several, or all of them', 'phone-app']],
    },
    'phone-app': {
      text: 'Is the Smart Life or Tuya app open on a phone or tablet? Close it completely: swipe it away in the list of open apps. Leaving it open can cause conflicts.\n\nThen wait two minutes and look at the **Devices** page again.',
      did: 'Closed the Smart Life or Tuya app',
      ask: 'Are the devices back?',
      choices: [FIXED, ['No, or it was not open', 'internet']],
    },
    internet: {
      text: 'When several devices drop at once, it is almost never the devices.\n1. On the computer that runs Aquatic Sentinel, open any website.\n2. On a phone, turn off mobile data for a moment, so that it uses your Wi-Fi. Open any website there too.',
      did: 'Checked the internet',
      ask: 'Do websites open?',
      choices: [['On both', 'network'], ['Not on the computer', 'computer'], ['On neither of them', 'router']],
    },
    computer: {
      text: 'Only this computer has lost its connection.\n1. Check that it is connected to your home Wi-Fi, or that its network cable is in.\n2. If it is, restart the computer and open Aquatic Sentinel again.',
      did: 'Restarted the computer',
      ask: 'Are the devices back?',
      choices: [FIXED, ['No', 'network']],
    },
    router: {
      text: '1. Unplug the power of your router for 30 seconds. Everyone at home is offline meanwhile.\n2. Plug it in and wait three minutes.\n3. Look at your filter, heater and pumps, to see that they run as they should.',
      did: 'Restarted the router',
      ask: 'Are the devices back?',
      choices: [FIXED, ['No, but websites open again', 'network'], ['There is still no internet', 'provider']],
    },
    provider: {
      text: 'The internet connection itself is down, so this one is for your internet company.\n\nDevices in local mode keep working without internet. The ones that only work through the cloud, such as most leak sensors, come back when the internet does. Until then, do not count on them to warn you.',
      ask: 'What would you like to do?',
      choices: [['The internet is back, some devices are not', 'network'], ['I will wait for the internet', 'fixed'], ['I need more help', 'help']],
    },
    network: {
      text: 'The computer and the devices have to be on the same home network.\n1. On the computer, click the network symbol. It shows the name of the Wi-Fi, or that a cable is used.\n2. On the phone you set the devices up with, look up the name of the Wi-Fi in its settings.\n3. Compare the two. A name with “guest” in it is a separate network.',
      did: 'Compared the networks',
      ask: 'What do you see?',
      choices: [['The same name, or a cable', 'vpn'], ['Two different names', 'other-network'], ['I am not sure', 'vpn']],
    },
    'other-network': {
      text: 'That is probably the cause. Connect the computer to the network that your devices are on, and not to a guest network. Then wait two minutes and look at the **Devices** page.',
      did: 'Put the computer on the network of the devices',
      ask: 'Are the devices back?',
      choices: [FIXED, ['No', 'vpn']],
    },
    vpn: {
      text: 'A VPN can take the computer away from your home network. If one runs on the computer, for work or privacy, disconnect it for two minutes. On a work computer that may not be allowed; skip it then.\n\nLook at the **Devices** page while it is off, and connect the VPN again afterwards.',
      did: 'Tried it without a VPN',
      ask: 'What happened?',
      choices: [['The devices came back', 'vpn-found'], ['No difference', 'signed-in'], ['I have no VPN', 'signed-in']],
    },
    'vpn-found': {
      text: 'The VPN is the cause. In its settings, look for “allow local network access”, “LAN access” or “split tunneling”, and turn that on. Then you can use both.',
      did: 'Found that the VPN blocks the devices',
      ask: 'Do the devices stay online now?',
      choices: [FIXED, ['No', 'help']],
    },
    'signed-in': {
      text: 'On the computer that runs Aquatic Sentinel, open **Settings → Devices → Tuya / Smart Life Device Control**.',
      ask: 'What does it say?',
      guide: ['20-troubleshooting#devices', 'Devices that show offline'],
      choices: [
        ['Signed in', 'help'],
        ['An error, or not signed in', 'tuya-sign-in/again'],
        ['My devices are not Tuya or Smart Life', 'help'],
      ],
    },
    kind: {
      ask: 'What kind of device is it?',
      choices: [
        ['A battery sensor (leak, door, water tester)', 'battery'],
        ['A plug, power strip, light or other Tuya or Smart Life device', 'smart-life'],
        ['A Kasa plug', 'kasa'],
        ['Something else', 'power'],
      ],
    },
    battery: {
      text: 'Battery sensors sleep, and wake only now and then to report. A few minutes of delay is normal.\n\nOpen the Smart Life or Tuya app on your phone and look at the sensor there. Close the app completely afterwards.\n\nUntil the sensor is back, do not count on it to warn you.',
      did: 'Looked at the sensor in the Smart Life app',
      ask: 'Is it online in the phone app?',
      choices: [['Yes', 'signed-in'], ['No, offline there too', 'battery-empty'], ['I do not use that app', 'battery-empty']],
    },
    'battery-empty': {
      text: '1. Put in fresh batteries, or charge the sensor.\n2. Wait ten minutes.\n3. If it stays offline, connect it to your Wi-Fi again in its own phone app. Do not remove it from your account first.',
      did: 'Replaced the batteries and connected it to Wi-Fi again',
      ask: 'Is the sensor back?',
      choices: [FIXED, ['No', 'help']],
    },
    'smart-life': {
      text: 'This shows whether the device or the way to it is the problem.\n1. On your phone, open the Smart Life or Tuya app and find the device.\n2. See whether its tile says offline.\n3. Close the app completely afterwards: swipe it away. Leaving it open can cause conflicts.',
      did: 'Looked at the device in the Smart Life app',
      ask: 'What does the phone app say?',
      choices: [['Offline there too', 'power'], ['Online there', 'scan']],
    },
    power: {
      text: '1. Does the device have power? Look for its light.\n2. If nothing important runs on it, unplug it for 10 seconds and plug it in again. Never do this with a heater, filter or pump that has to keep running.\n3. Wait two minutes.',
      did: 'Checked its power and plugged it in again',
      ask: 'Is it back?',
      choices: [FIXED, ['No', 'wifi']],
    },
    wifi: {
      text: 'The device has probably lost your Wi-Fi, for example after a new router or a new Wi-Fi password.\n1. Connect it to your Wi-Fi again in its own phone app, such as Smart Life. Do not remove it from your account first.\n2. Most smart plugs only use 2.4 GHz Wi-Fi, so your router has to have that switched on.',
      did: 'Connected the device to Wi-Fi again',
      ask: 'Is it back?',
      choices: [FIXED, ['No', 'help']],
    },
    kasa: {
      text: 'Some Kasa plugs refuse other apps after an update (firmware 1.1.1).\n1. In the Kasa app, turn on **Me → Settings → Third-Party Compatibility**.\n2. Allow a few minutes. It does not work at once.\n\nTP-Link warns that this setting can reopen older weaknesses: anything on your home network can then switch the plug.',
      did: 'Turned on Third-Party Compatibility in the Kasa app',
      ask: 'Is the plug back?',
      guide: ['20-troubleshooting#devices', 'A Kasa plug that will not connect'],
      choices: [FIXED, ['No, or it was already on', 'power']],
    },
    scan: {
      text: 'So the device is fine, and the computer cannot reach it. On the computer that runs Aquatic Sentinel, not through the remote link:\n1. Open **Devices**.\n2. Press **Smart Network Scan** and wait until it is done. Devices you already added show greyed out.',
      did: 'Ran Smart Network Scan',
      ask: 'Is the device in the list?',
      choices: [['Yes', 'diagnose'], ['No', 'network']],
    },
    diagnose: {
      text: 'The computer can see the device, so the version setting may be wrong.\n1. On the card of the device, press **Edit**.\n2. Open **Advanced** and press **Diagnose**. It tries every version and picks the one that works best.\n3. Save, and look at the card.',
      did: 'Ran Diagnose and saved',
      ask: 'Is the device online now?',
      guide: ['09-devices#connecting-tuya', 'The Diagnose button'],
      choices: [FIXED, ['No', 'help']],
    },
  },
}

const scheduleMissed = {
  id: 'schedule-missed',
  title: 'A schedule or automation did not run',
  steps: {
    now: {
      text: 'If it should have switched a heater, filter, pump, CO2 or a doser, set that right by hand first, and check the tank.',
      did: 'Set the equipment right by hand',
      ask: 'Was Aquatic Sentinel open, and the computer or phone it runs on awake, at that time?',
      choices: [['Yes, all the time', 'which'], ['No, or not sure', 'where']],
    },
    where: {
      text: 'Schedules and automations run inside Aquatic Sentinel. When it is closed, or its computer sleeps, they cannot run.',
      ask: 'What does Aquatic Sentinel run on?',
      choices: [['Windows', 'windows'], ['Macintosh', 'macintosh'], ['Linux', 'linux'], ['Android phone or tablet', 'android']],
    },
    windows: {
      text: '1. In Aquatic Sentinel, open **Settings → System → Startup** and turn on **Start with Windows**.\n2. In the Windows settings, open “System”, then “Power”, then “Screen and sleep”. Set the computer to never sleep while it is plugged in. The screen may still turn off.\n3. On a laptop, press the Windows key, type “lid”, and choose that closing the lid does nothing while plugged in.',
      did: 'Set Windows so that it does not sleep, and the app to start with Windows',
      ask: 'Is that done?',
      choices: [['Yes', 'try'], ['It was already like that', 'which']],
    },
    macintosh: {
      text: '1. In Aquatic Sentinel, open **Settings → System → Startup** and turn on **Open at Login**. It is off until you turn it on.\n2. In the System Settings of the Macintosh, open “Energy”, or “Battery” and then “Options”. Turn on “Prevent automatic sleeping when the display is off”.\n3. Leave a laptop open. A closed one sleeps anyway.',
      did: 'Set the Macintosh so that it does not sleep, and the app to open at login',
      ask: 'Is that done?',
      choices: [['Yes', 'try'], ['It was already like that', 'which']],
    },
    linux: {
      text: '1. In Aquatic Sentinel, open **Settings → System → Startup** and turn on **Start with Linux**.\n2. In the settings of your desktop, open “Power” and turn “Automatic Suspend” off.',
      did: 'Set Linux so that it does not sleep, and the app to start with Linux',
      ask: 'Is that done?',
      choices: [['Yes', 'try'], ['It was already like that, or it is the Linux server', 'which']],
    },
    android: {
      text: '1. Keep the phone plugged in.\n2. In the Android settings, make sure that battery optimization is off for Aquatic Sentinel. If the app asks to ignore it, tap **Allow**.\n3. On a Samsung phone, open **Battery and device care → Battery → Background usage limits**, and make sure that Aquatic Sentinel is not among the apps that are put to sleep.',
      did: 'Set the phone so that it keeps the app awake',
      ask: 'Is that done?',
      guide: ['17-android#setup-tips-keep-it-alive-overnight', 'Keep it alive overnight'],
      choices: [['Yes', 'try'], ['It was already like that', 'which']],
    },
    try: {
      text: 'Now try it with a lamp, not with a heater, filter or pump. Make a schedule for the lamp that runs in five minutes, and leave the app open.',
      did: 'Tried a schedule with a lamp',
      ask: 'Did the lamp switch?',
      guide: ['11-scenes-schedules-timers#schedules', 'Schedules'],
      choices: [['Yes, it works', 'fixed'], ['No', 'which']],
    },
    which: {
      ask: 'What did not run?',
      choices: [['A schedule', 'row'], ['An automation', 'engine']],
    },
    row: {
      text: 'Open **Schedules** and find it in the list. If you do not see that page in the menu, choose **Show Advanced View** under the menu.',
      ask: 'What does it show under Next fire?',
      choices: [['Paused', 'paused'], ['Due now', 'due'], ['A day and time', 'history'], ['It is not in the list', 'help']],
    },
    paused: {
      text: 'The schedule is switched off. Turn on its **Active** switch.',
      did: 'Switched the schedule on',
      ask: 'Does it show a time under Next fire now?',
      choices: [['Yes, that was it', 'fixed'], ['No', 'help']],
    },
    due: {
      text: '**Due now** for more than a minute means that the schedule wants to run, but the computer cannot reach the device. It tries again every minute, for up to 6 hours. So the device is what needs help, not the schedule.',
      ask: 'Shall we look at the device?',
      choices: [['Yes', 'devices-offline/count'], ['It ran just now', 'fixed']],
    },
    history: {
      text: 'Press **History** at the top of the **Schedules** page, and look for the time when it should have run.',
      did: 'Looked at the history of the schedule',
      ask: 'What do you see?',
      choices: [
        ['It ran, but the device did not switch', 'locked'],
        ['It ran, and the device switched back later', 'other-rule'],
        ['There is no line for that time', 'settings'],
      ],
    },
    settings: {
      text: 'Press **Edit** on the schedule and look at:\n- **Repeat**: does it include that day?\n- **Time**: is AM or PM right?\n- **Active**: is it ticked?\n\nThen compare the clock of the computer with your phone. It has to be right as well.',
      did: 'Checked the day, time and clock',
      ask: 'What did you find?',
      choices: [['Something was wrong, I put it right', 'fixed'], ['All of it is right', 'scheduler']],
    },
    scheduler: {
      text: 'At the bottom of the **Schedules** page is a line such as **Background scheduler running · last checked 1:34 PM**. The time should be from the last minute or two.\n\nIf it is older, close Aquatic Sentinel completely, also by the clock, and open it again.',
      did: 'Looked at the background scheduler line, and restarted the app if it was behind',
      ask: 'Is the time up to date?',
      choices: [['It is now, after opening it again', 'fixed'], ['It was up to date already', 'help'], ['It is still old, or not there', 'help']],
    },
    locked: {
      text: 'Look at the card of the device on the **Devices** page. Is there a closed lock beside the outlet? A **locked outlet** ignores schedules, scenes and automations.\n\nUnlock it only if you want it to be switched.',
      did: 'Looked whether the outlet is locked',
      ask: 'What did you find?',
      choices: [['It was locked, that was it', 'fixed'], ['It is not locked', 'offline'], ['The device shows offline', 'devices-offline/count']],
    },
    offline: {
      text: 'Is the Smart Life or Tuya app open on a phone or tablet? Close it completely: swipe it away. Leaving it open can cause conflicts, and devices may then ignore a command.\n\nThen try again with a lamp, not with a heater, filter or pump.',
      did: 'Closed the Smart Life or Tuya app',
      ask: 'Does it work now?',
      choices: [FIXED, ['No, or it was not open', 'help']],
    },
    'other-rule': {
      text: 'Then something else switched it. Look for:\n- a second schedule for the same device. On the **Schedules** page, choose the device under **Show**\n- an automation for the same device, in the **Execution Log History** tab of the **Automations** page\n- a routine in Google Home, Smart Life or Tuya',
      did: 'Looked for another schedule, automation or routine for the same device',
      ask: 'Did you find it?',
      choices: [['Yes, that was it', 'fixed'], ['No', 'help']],
    },
    engine: {
      text: '1. Open **Settings → Automation** and check that **Enable Automation Engine** is on.\n2. Open **Automations** and check that the rule shows **ACTIVE**. If it is paused, press ⏸ on its card.',
      did: 'Checked that the automation engine and the rule are on',
      ask: 'What did you find?',
      choices: [['One of them was off, it is on now', 'fixed'], ['Both were on', 'sensor']],
    },
    sensor: {
      text: 'A rule that depends on a sensor acts only on fresh readings. When the sensor goes quiet, the rule pauses. The **Dashboard** then says so in a box called **Automation errors**.',
      did: 'Looked for automation errors on the Dashboard',
      ask: 'Is that box there?',
      choices: [['Yes, a sensor went quiet', 'devices-offline/kind'], ['No', 'rule-history']],
    },
    'rule-history': {
      text: 'Press **History** on the card of the rule, and look for the time when it should have run.',
      did: 'Looked at the history of the rule',
      ask: 'What do you see?',
      choices: [
        ['It ran, but the device did not switch', 'locked'],
        ['It ran, and the device switched back later', 'other-rule'],
        ['There is no line for that time', 'when'],
      ],
    },
    when: {
      text: 'Read the **WHEN** line on the card of the rule, for example “Temperature rises above 80”. Then look up the reading at that time on the **Parameters** page.',
      did: 'Compared the WHEN line with the readings',
      ask: 'Did it really reach that value?',
      guide: ['12-automations#reading-the-page', 'Reading the Automations page'],
      choices: [['No, so the rule was right not to run', 'fixed'], ['Yes', 'help']],
    },
  },
}

const remoteLink = {
  id: 'remote-link',
  title: 'My phone cannot open Aquatic Sentinel',
  steps: {
    address: {
      ask: 'How do you open it on your phone?',
      choices: [
        ['With a link or my own web address', 'shows'],
        ['With numbers, such as http://192.168.1.20:3480', 'numbers'],
        ['I have not set it up yet', 'start'],
      ],
    },
    numbers: {
      text: 'That is expected. Aquatic Sentinel answers at such an address only on the computer it runs on, and no firewall setting changes that. A phone needs **Remote Access**, at home as well.\n\nThe one exception is the Linux server with LAN access turned on.',
      ask: 'Which one is yours?',
      guide: ['20-troubleshooting#phone-and-remote-access', 'Phone and remote access'],
      choices: [['Help me set up Remote Access', 'start'], ['I use the Linux server', 'help']],
    },
    shows: {
      ask: 'What does the phone show?',
      choices: [
        ['An Aquatic Sentinel page that says the computer is off', 'asleep'],
        ['That this phone is not paired, or was turned away', 'pair'],
        ['An error, or nothing at all', 'computer'],
      ],
    },
    asleep: {
      text: 'The computer at home is off or asleep, or the app is closed.\n1. Wake the computer and open Aquatic Sentinel.\n2. Keep the page on your phone open. It loads the app by itself.\n\nTo keep it from happening again, set the computer to never sleep while it is plugged in.',
      did: 'Woke the computer and opened the app',
      ask: 'Does the phone show the app now?',
      choices: [FIXED, ['No', 'computer']],
    },
    pair: {
      text: 'Pairing is there to keep strangers out. Pair this phone again:\n1. On the computer, open **Settings → System → Who Can Connect**.\n2. Under **Your paired devices**, choose **Add a device**.\n3. Scan the QR code with the camera of the phone and tap **Pair this device**.',
      did: 'Paired the phone again',
      ask: 'Does it open now?',
      guide: ['16-remote-access#pairing-choosing-who-can-connect', 'Pairing'],
      choices: [FIXED, ['No', 'help']],
    },
    computer: {
      text: 'On the computer at home, check that Aquatic Sentinel is open and works there. Then open **Settings → System → Remote Access**.',
      did: 'Looked at the Remote Access page on the computer',
      ask: 'What does that page show?',
      choices: [
        ['It is running, with an address', 'new-link'],
        ['It is not running', 'start'],
        ['An error', 'error'],
      ],
    },
    start: {
      text: 'On the computer that runs Aquatic Sentinel:\n1. Open **Settings → System → Remote Access**.\n2. Press **Start temporary link**, or start your permanent address if you have one.\n3. If it says that cloudflared is not on this computer, press **Download it for me**, and then start again.\n4. Tick **Auto-start tunnel on app launch**, so that it comes back by itself.',
      did: 'Started Remote Access',
      ask: 'Does the page show an address?',
      guide: ['16-remote-access#from-anywhere-remote-access', 'Turning on Remote Access'],
      choices: [['Yes', 'new-link'], ['No, it shows an error', 'error']],
    },
    error: {
      text: 'Temporary links are a free service of Cloudflare, and sometimes slow or not available.\n1. Check that websites open on that computer.\n2. Wait ten minutes and start it once more.\n\nA permanent address does not depend on that free service.',
      did: 'Waited and started it once more',
      ask: 'Does the page show an address now?',
      guide: ['16-remote-access#permanent-or-temporary', 'Permanent or temporary?'],
      choices: [['Yes', 'new-link'], ['No', 'help']],
    },
    'new-link': {
      text: 'A temporary link changes every time it starts. After a restart of the app or the computer, the old link and your bookmark no longer work.\n\nCopy the address that the page shows now, and open that on your phone. Do not give the link to anyone you do not trust.',
      did: 'Opened the newest link on the phone',
      ask: 'Does it open?',
      choices: [FIXED, ['No', 'mobile']],
    },
    mobile: {
      text: 'On the phone, turn Wi-Fi off, so that it uses mobile data. Open the same address again. Turn Wi-Fi on again afterwards.',
      did: 'Tried mobile data instead of Wi-Fi',
      ask: 'What happens on mobile data?',
      choices: [['It works', 'filter'], ['It does not work there either', 'private'], ['I have no mobile data', 'private']],
    },
    filter: {
      text: 'So something in your home blocks the address. That is usually an ad blocker for the whole home, such as Pi-hole or AdGuard, or a security setting of the router.\n1. Switch it off for five minutes as a test.\n2. If the link opens, allow the address in that ad blocker or setting, and switch it on again.',
      did: 'Tried it without the ad blocker or router security',
      ask: 'Did that help?',
      choices: [FIXED, ['No, or I have nothing like that', 'help']],
    },
    private: {
      text: 'Open the address in a private or incognito tab on the phone. That leaves out old saved pages.',
      did: 'Tried a private tab',
      ask: 'Does it open there?',
      choices: [['Yes', 'saved-pages'], ['No', 'help']],
    },
    'saved-pages': {
      text: 'The browser on the phone keeps an old copy. In the settings of the browser, clear the saved data for this address. If you put Aquatic Sentinel on your Home Screen, remove that icon and add it again from the new address.',
      did: 'Cleared the saved data of the address',
      ask: 'Does it open normally now?',
      choices: [FIXED, ['No', 'help']],
    },
  },
}

const tuyaSignIn = {
  id: 'tuya-sign-in',
  title: 'Tuya or Smart Life sign-in does not work',
  steps: {
    where: {
      text: 'Signing in works only on the computer or phone that runs Aquatic Sentinel, not through the remote link. The place is **Settings → Devices → Tuya / Smart Life Device Control**.',
      ask: 'Where does it go wrong?',
      choices: [
        ['I cannot find the User Code', 'user-code'],
        ['There is no QR code', 'qr'],
        ['My phone does not accept the QR code', 'scan'],
        ['My phone asks about “Home Assistant”', 'home-assistant'],
        ['It worked before and now shows an error', 'again'],
        ['I am signed in, but devices are missing', 'missing'],
        ['I use a Tuya developer account', 'developer'],
      ],
    },
    'user-code': {
      text: 'The code is in the Smart Life or Tuya Smart app on your phone: open **Me**, tap ⚙ at the top, then **Account and Security → User Code**.\n\nIt is not your user name, and not the code of a device.',
      did: 'Looked up the User Code',
      ask: 'Did you find it?',
      guide: ['09-devices#connecting-tuya', 'Sign in with Smart Life'],
      choices: [['Yes, next step', 'qr'], ['No', 'help']],
    },
    qr: {
      text: 'Under **Tuya Sign in with Smart Life App (Recommended)**, type the **User Code** first. The button **Show QR code** works only after that.',
      did: 'Typed the User Code and pressed Show QR code',
      ask: 'Do you see a QR code?',
      choices: [['Yes, next step', 'scan'], ['No', 'clock']],
    },
    scan: {
      text: '1. Scan it with the scan button inside the Smart Life or Tuya Smart app, not with the camera app of the phone.\n2. Use the same app and account that the User Code came from.\n3. Confirm on the phone. It may ask about a sign-in for “Home Assistant”. That is Aquatic Sentinel, so go ahead.\n4. A QR code does not last long. If it is refused, press **Show QR code** for a fresh one.\n\nDoes Aquatic Sentinel run on this same phone? Then press **Save QR picture**, tap the scan button in the Smart Life app, and choose the saved picture.',
      did: 'Scanned a fresh QR code inside the Smart Life app',
      ask: 'Does the panel turn green and say Signed in?',
      choices: [['Yes', 'fixed'], ['No', 'clock']],
    },
    'home-assistant': {
      text: 'You can confirm that. “Home Assistant” is the name that the Tuya app shows for the kind of sign-in Aquatic Sentinel uses. It is this app that signs in.',
      did: 'Confirmed the sign-in on the phone',
      ask: 'Does the panel turn green and say Signed in?',
      choices: [['Yes', 'fixed'], ['No', 'clock']],
    },
    again: {
      text: 'Sign in afresh:\n1. In **Settings → Devices → Tuya / Smart Life Device Control**, press **Sign out**.\n2. In the Smart Life or Tuya Smart app, look up the code under **Me**, ⚙, **Account and Security → User Code**.\n3. Type the **User Code**, press **Show QR code**, and scan it with the scan button inside that app.',
      did: 'Signed out and signed in again with a fresh code',
      ask: 'Does the panel turn green and say Signed in?',
      guide: ['09-devices#connecting-tuya', 'Sign in with Smart Life'],
      choices: [['Yes', 'fixed'], ['No', 'clock']],
    },
    clock: {
      text: 'Two things on the computer can stop a sign-in:\n1. Its clock. Compare it with your phone. If it is more than a few minutes off, set it to the automatic time.\n2. Its internet. Check that websites open. A VPN or an ad blocker for the whole home can block Tuya, so switch it off for five minutes as a test.\n\nThen press **Show QR code** and try once more.',
      did: 'Checked the clock, internet, VPN and ad blocker',
      ask: 'Can you sign in now?',
      choices: [FIXED, ['No', 'help']],
    },
    missing: {
      text: 'Signing in does not add your devices by itself.\n1. Open **Devices** and choose **+ Add Device → Add Tuya**. The list shows the devices of your account.\n2. Pick one and press **Fetch Details**.\n\nOnly one Smart Life account at a time works. A device that is not in the list probably belongs to another account.',
      did: 'Opened Add Tuya',
      ask: 'Is your device in the list?',
      choices: [['Yes, that was it', 'fixed'], ['No', 'account']],
    },
    account: {
      text: 'Open the Smart Life or Tuya Smart app on the phone. Is the device there, under the same account that you signed in with? If it is in a different account, sign in with that one instead. Close the app completely afterwards.',
      did: 'Checked that the device is in the same account',
      ask: 'What did you find?',
      choices: [['It was another account, I will sign in with that', 'again'], ['It is the same account', 'help']],
    },
    developer: {
      text: 'The usual causes with a developer account:\n- Your Smart Life account is not linked to the project. On iot.tuya.com, open your project, then **Devices → Link Tuya App Account**.\n- The **UID** is not the one from the developer platform. It is not your user name.\n- The free trial of the project has run out. Devices that only work through the cloud then stop updating.\n\nThe Smart Life sign-in needs none of this, and is the recommended way.',
      did: 'Checked the link, the UID and the trial of the developer project',
      ask: 'What would you like to do?',
      choices: [['One of these was it', 'fixed'], ['Use the Smart Life sign-in instead', 'user-code'], ['Stay with the developer account', 'help']],
    },
  },
}

const pageMissing = {
  id: 'page-missing',
  title: 'A page is missing from the menu',
  steps: {
    which: {
      ask: 'What are you looking for?',
      choices: [
        ['Devices, Schedules, Scenes or Automations', 'simple-view'],
        ['Health, Journal, Power or PAR Mapping', 'simple-view'],
        ['AI Assistant, Research, DIY Corner or Price Scout', 'simple-view'],
        ['Home', 'home'],
        ['My garage door, door sensor or sprinklers', 'moved'],
        ['Another page', 'menu'],
      ],
    },
    'simple-view': {
      text: 'You are probably in **Simple View**, which leaves 12 pages out of the menu. Nothing was removed.\n\nChoose **Show Advanced View** under the menu, or change it in **Settings → Appearance → Menu view**.',
      did: 'Switched to Advanced View',
      ask: 'Is the page there now?',
      guide: ['01-getting-started#simple-view-and-advanced-view', 'Simple View and Advanced View'],
      choices: [FIXED, ['No', 'menu']],
    },
    home: {
      text: 'The Home page shows by itself only when you have a garage relay, a door or window sensor, a sprinkler timer or a radiator valve.\n\nTo see it anyway, open **Settings → Appearance → Home Page** and choose **Always show**.',
      did: 'Set the Home page to Always show',
      ask: 'Is it there now?',
      choices: [FIXED, ['No', 'menu']],
    },
    moved: {
      text: 'They moved from the Devices page to the **Home** page, which appears once you have such a device.\n\nTo have everything on Devices again, open **Settings → Appearance → Home Page** and choose **Hide it**.',
      did: 'Looked on the Home page',
      ask: 'Did you find them?',
      choices: [['Yes', 'fixed'], ['No', 'help']],
    },
    menu: {
      text: 'On a phone or in a small window, the menu is behind the **☰** button in the top left corner. The menu can also be longer than the screen, so scroll down in it.\n\nAn older version may not have the page yet. The version number is at the bottom of the menu, and the newest one is on the Downloads page of this website. Your data is kept when you update.',
      did: 'Opened the whole menu and checked the version',
      ask: 'Is the page there now?',
      choices: [FIXED, ['No', 'help']],
    },
  },
}

const willNotInstall = {
  id: 'will-not-install',
  title: 'Aquatic Sentinel will not install',
  steps: {
    system: {
      ask: 'What do you want to install it on?',
      choices: [['Windows', 'windows'], ['Macintosh', 'macintosh'], ['Linux', 'linux'], ['Android, or something else', 'help']],
    },
    windows: {
      ask: 'What happens?',
      choices: [
        ['Setup starts and goes away again', 'restart'],
        ['Windows says that it protected my PC', 'protected'],
        ['Something else', 'help'],
      ],
    },
    protected: {
      text: 'Click **More info**, then **Run anyway**. The warning appears because the installer is not code-signed yet, not because of anything Windows found in the file.',
      did: 'Clicked More info and Run anyway',
      ask: 'Did it install?',
      guide: ['01-getting-started#install-aquatic-sentinel', 'Installing Aquatic Sentinel'],
      choices: [FIXED, ['No, Setup goes away again', 'restart'], ['No, something else happens', 'help']],
    },
    restart: {
      text: 'An earlier Setup can still be open where you cannot see it, and then every new one closes at once.\n1. Restart the computer.\n2. If Aquatic Sentinel starts by itself, quit it from its icon near the clock.\n3. Run Setup once and give it a moment. Look on the taskbar and behind other windows before you start it again.\n\nIf you already use Aquatic Sentinel, your tanks, devices and settings are kept.',
      did: 'Restarted the computer and ran Setup once',
      ask: 'Did it install?',
      choices: [FIXED, ['No', 'download']],
    },
    download: {
      text: 'The file may be incomplete. Download the installer again from the Downloads page of this website. It is about 200 MB, so wait until the download has finished, and then run the new file.',
      did: 'Downloaded the installer again',
      ask: 'Did it install?',
      choices: [FIXED, ['No', 'help']],
    },
    macintosh: {
      text: '1. Open the .dmg file and drag **AquaticSentinel** to **Applications**.\n2. In **Applications**, right-click **AquaticSentinel**, choose **Open**, then **Open** again.\n3. If it is still blocked, open **System Settings → Privacy & Security**, scroll down, and choose **Open Anyway**.\n\nThis is needed once, because the app is not signed with Apple yet.',
      did: 'Allowed the app in the Macintosh settings',
      ask: 'Does it open now?',
      guide: ['20-troubleshooting#starting-the-app', 'Starting the app'],
      choices: [FIXED, ['No', 'help']],
    },
    linux: {
      text: '1. Right-click the file, choose **Properties**, and turn on **Allow executing file as program**.\n2. Open the file again.\n\nIf nothing happens, your system may be missing a small helper that AppImage files need. The guide below has the command for it.',
      did: 'Allowed the file to run as a program',
      ask: 'Does it open now?',
      guide: ['20-troubleshooting#starting-the-app', 'Starting the app'],
      choices: [FIXED, ['No', 'help']],
    },
  },
}

export const guided = { urgent, checks: [devicesOffline, scheduleMissed, remoteLink, tuyaSignIn, pageMissing, willNotInstall] }
