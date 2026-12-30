// What the counted events in an extract (see log.js) and the lines of a connection report mean,
// and what to do next. Given to the assistant only when someone added a file.

export const evidence = `How to read it:

Start with Patterns and with the lines marked [problem]. One cause usually explains many lines, so look for what the failures share: the same moment, the same network, the same device, the same service.

- Several devices stop at the same moment: not the devices. Think of the router, the computer changing network, a VPN, or sleep. If "device broadcasts heard" also fell to 0, the computer itself lost contact with the home network.
- This computer is on another network than the devices: that is the cause until shown otherwise. Usually guest Wi-Fi, a second router or a VPN. Next: check:same-network.
- Nothing was written, then it went on without a restart: the computer slept. Everything scheduled in that time was missed or came late, and remote access was down. Next: check:sleep.
- One device times out while others on the same network are fine: that device. Its power or Wi-Fi, or a new address. Next: check:smart-life.
- lan-unreachable: the device is alive and Tuya's cloud reaches it, but this computer gets no answer at home. The app goes through the cloud by itself, so it keeps working, more slowly and only with internet. Unplugging that device for 10 seconds usually clears it (not a heater, filter or pump without a plan for the minutes it is off). If it keeps coming back, look in the router for client isolation, or give the device a reserved address: check:router.
- wrong-key: the device answers, but the key or protocol version is not right. Often after it was added again in Smart Life, which makes a new key. Next: sign in with Smart Life again, then check:device-form.
- device-refused: the device takes few connections at a time. Close Smart Life on every phone, and stop other programs that control it.
- no-route: the computer has no way to that address: other network, VPN, or Wi-Fi off. Next: check:windows-network or check:vpn.
- lookup-failed or internet-failed: no internet at that moment, or a filter. A few in ten days are normal. Next: check:internet.
- port-taken: a second copy of the app, or another program, holds the port. Have them quit the app everywhere and restart the computer.
- address-changed: normal, the app repaired it. Many a day point to a restless router: a reserved address helps.
- address-clash: one of two devices has an old address on file. Smart Network Scan sorts that out.
- schedule-failed: read the reason after the colon. It is nearly always the same as the device's own problem, so solve that first.
- signin-lost: sign out and in again under Settings, Devices, Tuya / Smart Life Device Control. If it comes back at once, check:clock.
- tuya-allowance: the developer account's free allowance. The Smart Life sign-in does not need it.
- kasa-account: enter the TP-Link account in the app's Kasa settings, and see the guide about Third-Party Compatibility.
- tunnel-failed: some failures and then "connected" is normal. Only failures: check:remote-access.
- save-failed: serious. Make sure the disk is not full, have them make a backup now, and prepare a case.
- crash, automation-error, sensor-fault: prepare a case if it happens again; the time and the exact text belong in it.
- "benign network noise" is harmless.
- "Two reported events a minute apart" is weak evidence; a hundred is strong. Say how sure you are.

A line that is not explained here: say what it literally says, and that you do not know more. Do not make up a meaning. What is missing from the file is evidence too: no failures in the hour they complain about means the app did not notice a problem then.`
