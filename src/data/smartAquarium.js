// Content of the /smart-aquarium guide.
//
// Every device claim here comes from the user manual in the releases repository
// (manual/09-devices.md, 12-automations.md, 24-home-assistant.md, 25-controller.md and
// controller.md). Check there before adding or changing one.

export const howItWorks = [
  {
    title: 'Sense',
    text: 'Connected probes and plugs report what is happening: water temperature, pH, TDS, ORP, a wet floor, or how many watts the heater is drawing.',
  },
  {
    title: 'Decide',
    text: 'Software compares each reading with the safe range for your fish. Your own rules say what should happen when something drifts.',
  },
  {
    title: 'Act',
    text: 'Smart plugs and lights carry it out: lights follow a schedule, a fan starts when the water gets warm, a pump is cut off when a leak sensor gets wet.',
  },
  {
    title: 'Alert',
    text: 'You hear about it at home or on your phone, while there is still time to fix it.',
  },
]

export const connectedDevices = [
  {
    device: 'Smart plugs and power strips',
    use: 'Schedule lights and pumps, measure power use, lock an outlet so a heater or filter is never switched off by accident',
    worksWith: 'Tuya / Smart Life, Kasa (TP-Link)',
  },
  {
    device: 'Aquarium lights and LED controllers',
    use: 'Photoperiods, sunrise and sunset, dimming',
    worksWith: 'Tuya / Smart Life, Magic Home, some Bluetooth lights',
  },
  {
    device: 'Water-quality monitors and probes',
    use: 'Log temperature, pH, TDS, EC, ORP or salinity without typing, depending on the probe',
    worksWith: 'Tuya monitors such as the PH-W218, the BLE-C600 Bluetooth pen, the ZG-109TDS Zigbee probe',
  },
  {
    device: 'Leak sensors',
    use: 'Sound an alarm and notify your phone when water reaches the floor',
    worksWith: 'Tuya / Smart Life, some Govee models',
  },
  {
    device: 'Dosing pump',
    use: 'See the reservoir, the next dose and the dose history',
    worksWith: 'Sentia (AquaVitro / Seachem)',
  },
  {
    device: 'DIY sensors and controllers',
    use: 'Build your own aquarium monitor on an ESP32 board',
    worksWith: 'ESPHome, the Aquatic Sentinel Controller',
  },
  {
    device: 'Your smart home',
    use: 'See tanks, readings and alerts beside the rest of the house',
    worksWith: 'Home Assistant, over MQTT',
  },
]

export const setupSteps = [
  {
    title: 'Start by logging, not buying',
    text: 'Record your water tests for a few weeks. You will learn what is normal for your tank, and that is what every later alert is measured against.',
  },
  {
    title: 'Put the light on a smart plug',
    text: 'It is the safest first automation: if it fails, nothing is harmed. A steady photoperiod also helps keep algae down.',
  },
  {
    title: 'Watch the temperature',
    text: 'A connected thermometer or water monitor catches a failed heater long before your fish show it.',
  },
  {
    title: 'Add a leak sensor',
    text: 'One small sensor under the stand or beside the sump can save a floor.',
  },
  {
    title: 'Then automate, one rule at a time',
    text: 'Add a rule, watch it for a week, then add the next. Always keep a heater that has its own thermostat, so no app is the only thing between your fish and hot water.',
  },
]

// Plain text on purpose, so each answer can be checked by a test and reads the same everywhere.
export const smartAquariumFaqs = [
  {
    question: 'What does IoT mean for an aquarium?',
    answer:
      'IoT is short for Internet of Things: everyday objects that can send readings and take commands over a network. In an aquarium, those objects are the plugs, lights, probes and leak sensors around the tank.',
  },
  {
    question: 'Is a smart aquarium worth it for a beginner?',
    answer:
      'Yes, if you start small. Tracking your water tests and getting a reminder for water changes helps more than any gadget in the first months. Add a smart plug and a temperature sensor when that routine feels easy.',
  },
  {
    question: 'How much does it cost to make a fish tank smart?',
    answer:
      'You can start with a single smart plug or leak sensor, and Aquatic Sentinel is free during the beta. Dedicated water-quality probes cost more, and you can add them later.',
  },
  {
    question: 'Will it keep working if my internet goes down?',
    answer:
      'Mostly. Aquatic Sentinel runs on your own computer and controls many devices directly over your home network. Devices that only talk to their maker’s cloud, along with the AI and weather features, need a connection.',
  },
  {
    question: 'Can a smart aquarium replace water changes and test kits?',
    answer:
      'No. Affordable probes do not measure ammonia, nitrite or nitrate, so you still need a test kit, and the fish still need fresh water. Smart gear tells you when to look and does the repetitive jobs.',
  },
  {
    question: 'Does this work for reef and saltwater tanks?',
    answer:
      'Yes. Aquatic Sentinel tracks salinity, calcium and magnesium as well as the freshwater basics, with separate safe ranges for freshwater, saltwater, reef, planted and brackish tanks.',
  },
]
