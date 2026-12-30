// Checks that the assistant can lead someone through, one step at a time, in programs other
// than ours: Windows, Macintosh, Linux, a phone, a router. They are the same for every product.
// Server side only. A product adds its own in support/products/<id>/checks.js.
//
// Keep to what is the same for years. Menus move, so each check also says what the person is
// looking for, which lets the assistant help when a name is different on their screen.
// `title` is shown to the visitor while the assistant reads. Last checked: December 2026.

export const commonChecks = [
  {
    id: 'check:same-network',
    title: 'Checking that everything is on one network',
    topics: 'guest Wi-Fi, two routers, extender or mesh, devices found on phone but not on computer',
    text: `Goal: find out whether the computer and the devices are on the same home network. If not, the computer cannot reach them directly, whatever else is right.

1. On the computer, see which network it is on.
   - Windows: click the network icon by the clock. It says the Wi-Fi name, or Ethernet for a cable.
   - Macintosh: click the Wi-Fi symbol in the menu bar.
2. On the phone they set the devices up with, open Settings, then Wi-Fi, and read the network name.
3. Compare the two.

What it means:
- One name has "guest" in it: guest networks are walled off on purpose. Move the computer to the normal network, or the devices.
- Two different names: they may be two routers (the internet company's box and their own). A second router makes a second network. Continue with check:router.
- Same name, or the computer uses a cable: compare addresses with check:windows-network. If the first three numbers match, it is one network, and the router may still keep Wi-Fi devices apart (client isolation, in check:router).
- Most smart plugs only use 2.4 GHz Wi-Fi. The computer may be on 5 GHz: that is fine as long as both belong to the same router and network.`,
  },
  {
    id: 'check:windows-network',
    title: "Reading the Windows computer's network address",
    topics: 'ipconfig, IP address, default gateway, 169.254, several adapters, ping, Windows',
    text: `Goal: see whether Windows has a proper home address, and whether it reaches the router and the device.

1. Press the Windows key, type cmd, press Enter. A black window opens.
2. Type ipconfig and press Enter.
3. Find the block that has a "Default Gateway" with numbers behind it. That is the connection in use. Ask for only the first three numbers of "IPv4 Address" in that block, for example 192.168.1, and whether there is more than one block with a Default Gateway.
4. Reach the router: type ping, a space and the Default Gateway address, Enter. Four "Reply from" lines are good.
5. Reach the device: ping its address the same way (the device's card or form in the app shows it).

What it means:
- An address starting with 169.254: the computer got no address from the router. Restart the router, then turn Wi-Fi off and on, or replug the cable.
- First three numbers differ from the device's: two networks. Go to check:same-network.
- The router answers but the device does not: the device is off, on another network, kept apart by the router, or asleep. Some devices never answer ping although they work, so this alone proves nothing.
- The router does not answer: the problem is between this computer and the router.
- Two blocks with a gateway, or names like VPN, Tailscale, vEthernet, VirtualBox, Hyper-V: go to check:vpn.`,
  },
  {
    id: 'check:windows-firewall',
    title: 'Checking the Windows firewall',
    topics: 'firewall, blocked app, private or public network, devices not found, phone cannot connect',
    text: `Goal: make sure Windows lets the app talk to devices in the home. Never have them turn the firewall off.

1. First the network type. Open Settings, then Network & internet. For Wi-Fi: Wi-Fi, then the properties of the connected network. For a cable: Ethernet.
2. Look at "Network profile type". At home it should be Private network. Public makes Windows hide the computer from other devices. Only choose Private on a network they trust, never in a café or hotel.
3. Then the app. Press the Windows key, type "Allow an app through Windows Firewall", press Enter.
4. Press Change settings (it needs an administrator), find the app in the list, and tick the box under Private. Press OK.
5. Close the app completely and open it again.

If the app is not in the list: press "Allow another app", then Browse, and choose the app's program file.
A security program such as Norton, McAfee or Bitdefender has its own firewall, and then the Windows list has no effect: look for its "app rules" or "firewall" page.`,
  },
  {
    id: 'check:macos-network',
    title: 'Checking the network settings on a Macintosh',
    topics: 'Macintosh, macOS, Local Network permission, IP address, firewall',
    text: `Goal: make sure macOS allows the app to talk to devices in the home. Since macOS 15 every app needs a permission for that, and a "no" looks exactly like devices being offline.

1. Open the Apple menu, then System Settings.
2. Open Privacy & Security, then Local Network. Find the app and switch it on. If it is already on, switch it off and on again.
3. Quit the app completely (Command and Q) and open it again.
4. The address: System Settings, then Network, then Wi-Fi (or Ethernet), then Details, then TCP/IP. Ask for only the first three numbers of the IP address.
5. Firewall: System Settings, then Network, then Firewall, then Options. "Block all incoming connections" should be off.

What it means:
- The app was off or missing under Local Network: that was very likely the cause.
- An address starting with 169.254: the Macintosh got no address from the router.
- No Local Network entry in the settings: it is an older macOS that does not have this permission.`,
  },
  {
    id: 'check:linux-network',
    title: 'Checking the network on a Linux computer',
    topics: 'Linux, Raspberry Pi, server, ip addr, ping, ufw, journalctl',
    text: `Goal: see the address, whether the router answers, and whether a firewall is in the way.

1. Open a terminal and run: ip -4 addr
   Look at the entry of the cable (often eth0 or enp…) or Wi-Fi (wlan0 or wlp…). Ask for only the first three numbers.
2. Run: ip route
   The line that starts with "default via" shows the router's address.
3. Run: ping -c 4 and the router's address. "0% packet loss" is good.
4. Run: ping -c 4 and the device's address. Some devices never answer although they work.
5. If a firewall is used, run: sudo ufw status

What it means:
- docker0, br-…, tailscale0 or wg0 in step 1 are extra networks. They are normal, but an app can pick the wrong one.
- The server is on a cable and the devices are on Wi-Fi: normal, unless the router keeps the two apart (client isolation, in check:router).`,
  },
  {
    id: 'check:phone-network',
    title: "Checking the phone's connection",
    topics: 'iPhone, iPad, Android, mobile data, Private Relay, private DNS, page will not load on phone',
    text: `Goal: find out whether the phone or the thing it connects to is at fault.

1. On the phone, open any well-known website. If it does not load, the phone has no internet: fix that first.
2. Turn off any VPN app for the test.
3. Try the other way of connecting: if the phone is on Wi-Fi, turn Wi-Fi off and use mobile data. If it uses mobile data, use Wi-Fi.
4. Try the address in a private or incognito tab. That leaves out old saved pages.

What it means:
- Works on mobile data but not on home Wi-Fi: the home network or its filter blocks the address.
- Works on Wi-Fi only: the phone was using a home address, which only works at home.
- Works in a private tab only: clear the saved data of that site in the browser.
- Fails everywhere, on every device: the problem is at the other end, not in the phone.`,
  },
  {
    id: 'check:vpn',
    title: 'Checking for a VPN or an extra network',
    topics: 'VPN, NordVPN, Tailscale, work laptop, Hyper-V, VirtualBox, WSL, wrong adapter',
    text: `Goal: rule out that a VPN or a virtual network takes the traffic away from the home network.

1. Ask whether a VPN runs on the computer, for work or privacy. It often sits by the clock (Windows) or in the menu bar (Macintosh).
2. Disconnect it for two minutes, not just close its window. On a work computer it may not be allowed: do not push.
3. In the app, press refresh on a device or run the search again.
4. Connect the VPN again after the test.

What it means:
- It works while the VPN is off: look in the VPN's settings for "allow local network access", "LAN access" or "split tunneling", and turn that on.
- No difference: the VPN is not the cause. Say so and move on.
- Adapters named vEthernet, Hyper-V, WSL or VirtualBox belong to virtual machines. They are harmless, but the app may search the wrong network; restarting the app after the home connection is up can help.`,
  },
  {
    id: 'check:router',
    title: 'Looking at the router',
    topics: 'router page, connected devices, 2.4 GHz, guest network, client isolation, reserved address, restart router, mesh',
    text: `Goal: see whether the router knows the device and lets the computer reach it. Every maker uses other names, so ask for the make or for what they see, and describe what to look for. Never suggest a factory reset of the router, and have them note a setting before they change it.

The gentle first step is a restart: unplug the router's power for 30 seconds, plug it in, wait 3 minutes. Everyone in the home is offline meanwhile. Heaters, filters and pumps on smart plugs normally keep the state they are in, but have them look at the equipment afterwards.

To look inside:
1. Many routers have a phone app (eero, Google Home, Deco, Orbi, Xfinity, UniFi): that is the easiest way. Otherwise open a browser on the computer and enter the router's address, which is the Default Gateway in check:windows-network. The sign-in is often on a sticker on the router. They must not send you that password.
2. Find the list of connected devices ("Clients", "Devices", "DHCP list"). Is the device in it? Is the computer?
3. Look for a setting called AP isolation, client isolation, wireless isolation or "devices can see each other". It should let devices reach each other.
4. Check that 2.4 GHz is on, and that Wi-Fi security allows WPA2. Some smart devices cannot join a network that only allows WPA3.

What it means:
- Device missing from the list: it is not on the Wi-Fi at all. Check its power and light; it may need to be added to Wi-Fi again in its own app.
- Device there, but with other first numbers than the computer: two networks.
- Isolation was on: turning it off is very likely the fix.
- Devices keep getting new addresses: a reserved address ("address reservation", "static lease") for each device keeps it steady.
- Mesh or extender: some do not pass on the messages devices use to announce themselves. As a test, connect the computer to the same access point as the device.`,
  },
  {
    id: 'check:internet',
    title: 'Checking the internet connection and website lookups',
    topics: 'no internet, DNS, website lookup, service down, ad blocker, Pi-hole, flushdns',
    text: `Goal: tell "no internet", "lookups fail" and "one service is blocked or down" apart.

1. On the same computer, open two different well-known websites.
2. Neither opens: try another device on the same Wi-Fi. If that fails too, it is the router or the internet company. If only this computer fails, restart it.
3. Websites open but the app says it cannot find or reach a service: ask about an ad blocker for the whole home (Pi-hole, AdGuard, eero or router "advanced security"). Switch it off for five minutes as a test.
4. On Windows, clear old lookups: press the Windows key, type cmd, Enter, then type ipconfig /flushdns and press Enter.

What it means:
- "ENOTFOUND" or "getaddrinfo" in a log is a failed lookup: no internet at that moment, or something filters lookups.
- It fails for a few minutes a day at different times: an unstable connection. Restarting the router is worth one try; after that it is a question for the internet company.
- Everything opens and only one service fails, on every device: that service has a problem. Waiting is the honest advice.`,
  },
  {
    id: 'check:clock',
    title: "Checking the computer's clock",
    topics: 'time wrong, sign-in refused, schedules at the wrong time, time zone, sign invalid',
    text: `Goal: a clock that is more than a few minutes off makes sign-ins fail and schedules run at the wrong time.

1. Compare the computer's clock with a phone's.
2. Windows: Settings, then Time & language, then Date & time. "Set time automatically" on, time zone right, then press Sync now.
   Macintosh: System Settings, then General, then Date & Time. "Set time and date automatically" on.
   Linux: run timedatectl. "System clock synchronized" should say yes.
3. Close the app completely and open it again.

A computer that loses the time whenever it is unplugged usually needs a new battery on its mainboard.`,
  },
  {
    id: 'check:sleep',
    title: 'Checking whether the computer goes to sleep',
    topics: 'sleep, hibernate, laptop lid, schedules missed at night, power settings, updates restarting',
    text: `Goal: an app cannot switch or watch anything while its computer sleeps.

Windows:
1. Settings, then System, then Power & battery (or Power), then Screen and sleep.
2. Set "make my device sleep after" to Never while plugged in. The screen may still turn off.
3. Laptop: press the Windows key, type "lid", open "Change what closing the lid does", and choose Do nothing while plugged in.
4. Updates can restart the computer at night: Settings, then Windows Update, then Advanced options, shows Active hours.

Macintosh: System Settings, then Energy (desktop) or Battery, then Options (laptop). Turn on "Prevent automatic sleeping when the display is off". A closed laptop sleeps anyway.

Linux desktop: Settings, then Power, then Automatic Suspend off.

Afterwards, let it run one night and look whether the schedule worked. Use a lamp for the first test.`,
  },
  {
    id: 'check:security-software',
    title: 'Checking antivirus and Protection history',
    topics: 'antivirus, quarantine, app disappeared, file missing, will not start, Norton, McAfee, Defender',
    text: `Goal: see whether a security program removed or blocked part of the app.

1. Windows: press the Windows key, type "Windows Security", Enter. Open Virus & threat protection, then Protection history.
2. Look for an entry with the app's name around the time the trouble began. Ask them to read out what it says. Do not tell them to allow anything before you know what it is.
3. Another security program (Norton, McAfee, Avast, Bitdefender): open it and look for "history" or "quarantine".

What it means:
- A file of the app is listed and the app came from the official download page: allow it, then install the app again over the old one. Their data stays.
- It did not come from the official page: remove it and download it from there.
- Nothing listed: security software is not the cause.`,
  },
  {
    id: 'check:windows-crash',
    title: 'Looking up a crash in Windows',
    topics: 'app closes by itself, crash, freezes, will not open, Reliability Monitor, Task Manager',
    text: `Goal: find out what Windows wrote down when the app closed or froze.

If the app will not open: press Ctrl, Shift and Esc together for Task Manager. If the app is in the list although no window shows, first look for its symbol by the clock (it may be hidden behind the ^ arrow) and quit it there. Only if that fails, select it in Task Manager and press End task. Then open it again.

To look up a crash:
1. Press the Windows key, type "Reliability", open "View reliability history".
2. Click the day it happened. Look under Critical events for the app's name.
3. Double-click it. Useful are "Problem Event Name", "Faulting module" or "Exception code", and the time.

What it means:
- "Stopped responding" several times on one day: look at memory and disk space in Task Manager, Performance.
- "Windows was not properly shut down" at that time: power or the computer itself, not the app.
- An entry for the app with an exception code: this is one for a person. Put the code and the time into the case.`,
  },
]
