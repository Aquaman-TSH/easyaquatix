// The aquarium calculators: one page each at /tools/<slug>. Single source of truth for their
// names, search titles and text. The forms are in src/components/tools/, and every number in the
// tables below comes from the same code as the forms (src/services/aquariumTools.js).
//
// Keep this file free of JSX and extensionless relative imports so Node can load it.

import {
  FISH_PRESETS,
  LITERS_PER_US_GALLON,
  TANK_TYPES,
  calculateMedicationDose,
  calculateTankVolume,
  calculateWaterChange,
  round,
  toGallons,
} from '../services/aquariumTools.js'

const FISH_HEALTH = 'https://as.easyaquatix.com/problems'
const FRESH_WATER_LB_PER_GALLON = 8.34

const waterWeight = (gallons) => Math.round(gallons * FRESH_WATER_LB_PER_GALLON)
const liters = (gallons) => Math.round(gallons * LITERS_PER_US_GALLON)

// Outside sizes that US makers list for these tanks, rounded to a quarter inch.
const TANK_SIZES = [
  { name: '10 gallon', gallons: 10, size: '20¼ × 10½ × 12½ in' },
  { name: '20 gallon high', gallons: 20, size: '24¼ × 12½ × 16¾ in' },
  { name: '20 gallon long', gallons: 20, size: '30¼ × 12½ × 12¾ in' },
  { name: '29 gallon', gallons: 29, size: '30¼ × 12½ × 18¾ in' },
  { name: '40 gallon breeder', gallons: 40, size: '36¼ × 18¼ × 17 in' },
  { name: '55 gallon', gallons: 55, size: '48¼ × 12¾ × 21 in' },
  { name: '75 gallon', gallons: 75, size: '48½ × 18½ × 21¼ in' },
  { name: '90 gallon', gallons: 90, size: '48½ × 18½ × 25¼ in' },
  { name: '125 gallon', gallons: 125, size: '72½ × 18½ × 23¼ in' },
]

const sampleTank = calculateTankVolume({ length: 36, width: 18, height: 16, displacementPercent: 10 })

const changePercents = [10, 20, 25, 30, 50]
const changeRow = (gallons) => [
  `${gallons} gal (${liters(gallons)} L)`,
  ...changePercents.map((percent) => String(round(calculateWaterChange(gallons, percent), 1))),
]

// What to type in "Dose per US Gallon" for the wording found on labels.
const labelDoses = [
  { label: '5 ml per 10 US gallons', ml: 5, volume: 10, unit: 'gallons' },
  { label: '5 ml per 20 US gallons', ml: 5, volume: 20, unit: 'gallons' },
  { label: '1 ml per 2 US gallons', ml: 1, volume: 2, unit: 'gallons' },
  { label: '1 ml per 10 liters', ml: 1, volume: 10, unit: 'liters' },
  { label: '5 ml per 40 liters', ml: 5, volume: 40, unit: 'liters' },
]
const perGallon = ({ ml, volume, unit }) => round(ml / toGallons(volume, unit), 2)

const parameterRange = (parameter) => {
  if (parameter.warnAbove === 0) return `0 is best, ${parameter.max} at most`
  const range = `${parameter.min} to ${parameter.max}`
  return parameter.unit === parameter.label ? range : `${range} ${parameter.unit}`
}
const parameterTable = (type) => ({
  caption: type.label,
  columns: ['Reading', 'Broad range'],
  rows: type.parameters.map((parameter) => [parameter.label, parameterRange(parameter)]),
})

export const tools = [
  {
    slug: 'aquarium-volume-calculator',
    form: 'volume',
    label: 'Tank Volume',
    name: 'Aquarium Volume Calculator',
    title: 'Aquarium Volume Calculator: Gallons & Liters | Easy Aquatix',
    description:
      'Find out how many gallons or liters your fish tank holds from its length, width and height, less the room taken by gravel and decor. Includes a tank size chart.',
    intro: 'Enter the length, width and height of your fish tank to see how many gallons and liters it holds.',
    card: 'How many gallons or liters a tank holds, with an allowance for gravel, rock and wood.',
    sections: [
      {
        heading: 'How to measure your tank',
        list: [
          'Measure inside the glass if you can. Outside measurements include the glass and trim, so they make the tank look bigger than it is.',
          'For the height, measure from the bottom glass to the water line, not to the rim.',
          'Choose the displacement that matches your gravel, rock and wood. They take up room that water cannot.',
          'Use the estimated water volume, not the gross volume, when you work out a dose of medicine.',
        ],
      },
      {
        heading: 'How the calculation works',
        text: [
          'Multiply length, width and height in inches, then divide by 231 to get US gallons. In centimeters, divide by 1,000 to get liters. One US gallon is 3.785 liters.',
          `For example, a tank that measures 36 × 18 × 16 inches inside holds ${sampleTank.grossGallons} gallons (${sampleTank.grossLiters} liters) when it is full to the top. With 10% taken up by gravel and decor, about ${sampleTank.waterGallons} gallons of that is water.`,
          'This works for rectangular tanks. For a bow-front, corner or round tank, count the buckets the next time you fill it.',
        ],
      },
      {
        heading: 'Common fish tank sizes',
        table: {
          caption: 'Outside sizes of common US glass tanks (length × width × height). Makers differ slightly, so measure yours.',
          columns: ['Tank', 'Outside size', 'Liters', 'Weight of the water'],
          rows: TANK_SIZES.map((tank) => [tank.name, tank.size, `${liters(tank.gallons)} L`, `${waterWeight(tank.gallons)} lb`]),
        },
      },
    ],
    faqs: [
      {
        question: 'Why does my tank hold less than its name says?',
        answer:
          'The name is a rounded size, and you never fill a tank to the rim. Gravel, rock and equipment take up more room. A decorated tank often holds 10% to 20% less water than its name.',
      },
      {
        question: 'How much does a full fish tank weigh?',
        answer: `Fresh water weighs about 8.34 pounds per US gallon, so the water alone in a 55 gallon tank weighs about ${waterWeight(55)} pounds. Glass, gravel and rock add to that. Check that the stand and the floor can carry it.`,
      },
      {
        question: 'Are US gallons and imperial gallons the same?',
        answer:
          'No. An imperial gallon is about 20% larger: 4.546 liters, against 3.785 liters for a US gallon. Check which one a label means before you measure a dose.',
      },
    ],
    links: [
      { to: '/blog/nano-pico-tanks-small-space-setups', label: 'Nano and pico tanks: small-space setups' },
      { to: '/hardware', label: 'Recommended aquarium hardware' },
    ],
  },
  {
    slug: 'water-change-calculator',
    form: 'water-change',
    label: 'Water Change',
    name: 'Aquarium Water Change Calculator',
    title: 'Aquarium Water Change Calculator & Chart | Easy Aquatix',
    description:
      'Work out how many gallons or liters to change in your fish tank. Enter the tank size and a percentage, or read the amount off the chart for common tank sizes.',
    intro: 'Enter your tank size and the percentage you want to change to see how much water to take out and put back.',
    card: 'How much water to take out and put back, in gallons or liters.',
    sections: [
      {
        heading: 'Water change chart',
        table: {
          caption: 'How many US gallons to change',
          columns: ['Tank', ...changePercents.map((percent) => `${percent}%`)],
          rows: [10, 20, 29, 40, 55, 75, 90, 125].map(changeRow),
        },
      },
      {
        heading: 'How much water should you change?',
        text: [
          'For most tanks, 15% to 25% a week works well. Let your nitrate reading decide: if it keeps climbing between changes, change more water or do it more often.',
          'A water change lowers nitrate by the same share. Changing 25% of a tank that reads 40 ppm brings it down to about 30 ppm, as long as the new water has no nitrate in it.',
          'If ammonia or nitrite show up while fish are in the tank, do not wait for the weekly change. A larger change brings them down quickly.',
        ],
      },
      {
        heading: 'How to change the water safely',
        list: [
          'Unplug the heater and the filter if the water will drop below them.',
          'Treat tap water with a conditioner that removes chlorine and chloramine before it reaches the fish.',
          'Match the temperature of the new water to the tank within a degree or two.',
          'Rinse filter media in water from the tank, not under the tap. Chlorine kills the bacteria that keep the tank safe.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Can you change too much water at once?',
        answer:
          'Yes. A very large change can stress fish if the new water differs in temperature, pH or hardness. Several smaller changes are gentler, unless high ammonia or nitrite makes a large one urgent.',
      },
      {
        question: 'How often should I change the water?',
        answer:
          'Once a week suits most tanks. A tank with a lot of fish may need more, and a lightly stocked planted tank may need less. Test your nitrate to find out.',
      },
      {
        question: 'Is topping up the same as a water change?',
        answer:
          'No. Only water evaporates, so the waste and minerals stay behind. Topping up replaces the water but removes nothing.',
      },
    ],
    links: [
      { to: '/blog/10-minute-weekly-water-change-routine', label: 'The 10-minute weekly water change routine' },
      { href: `${FISH_HEALTH}/nitrate-poisoning-methemoglobinemia`, label: 'Nitrate poisoning: signs and treatment' },
    ],
  },
  {
    slug: 'fish-stocking-calculator',
    form: 'stocking',
    label: 'Stocking Check',
    name: 'Fish Stocking Calculator',
    title: 'Fish Stocking Calculator for Your Aquarium | Easy Aquatix',
    description:
      'How many fish can you keep in your tank? Add your fish and compare their adult size with two stocking guides, plus a warning when a tank is too small for a species.',
    intro: 'Add the fish you have, or the fish you want, to see how their adult size compares with your tank.',
    card: 'Whether the fish you want will fit your tank once they are fully grown.',
    sections: [
      {
        heading: 'How the check works',
        text: [
          'It adds up the adult length of every fish and compares the total with two limits. One inch of fish per US gallon is the old rule of thumb. Three quarters of an inch per gallon is a more careful target.',
          'It also warns you when a tank is smaller than a species usually needs, however few fish you have.',
        ],
      },
      {
        heading: 'Adult size and smallest tank for common fish',
        table: {
          caption: 'The sizes that this calculator uses',
          columns: ['Fish', 'Adult length', 'Smallest usual tank'],
          rows: FISH_PRESETS.filter((fish) => fish.lengthIn).map((fish) => [
            fish.name,
            `${fish.lengthIn} in`,
            `${fish.minTankGallons} gal`,
          ]),
        },
      },
      {
        heading: 'What an inch-per-gallon rule leaves out',
        list: [
          'Body shape: a 4 inch goldfish makes far more waste than four 1 inch tetras.',
          'Company: tetras, corydoras and other shoaling fish need a group, so plan for at least six.',
          'Temper: a single betta or a pair of cichlids can claim a whole tank.',
          'Swimming room: active fish need length, not only gallons.',
        ],
      },
    ],
    faqs: [
      {
        question: 'How many fish can I keep in a 10 gallon tank?',
        answer:
          'The careful target is 7.5 inches of adult fish. Six neon tetras come to exactly that. Larger or messier fish, such as goldfish, need a bigger tank.',
      },
      {
        question: 'How many fish can I keep in a 20 gallon tank?',
        answer:
          'The careful target is 15 inches of small adult fish. Choose the species first, by adult size and temper, and then check the total.',
      },
      {
        question: 'Does a bigger filter let me keep more fish?',
        answer:
          'Only a little. A bigger filter handles more waste, but it adds no swimming room and settles no fights. The nitrate it leaves behind still has to go out with water changes.',
      },
    ],
    links: [
      { to: '/blog/top-10-freshwater-fish-beginners', label: 'Top 10 freshwater fish for beginners' },
      { to: '/blog/10-common-beginner-fishkeeping-mistakes', label: '10 common beginner mistakes' },
    ],
  },
  {
    slug: 'aquarium-water-parameters',
    form: 'parameter',
    label: 'Water Parameters',
    name: 'Aquarium Water Parameters Chart and Checker',
    title: 'Aquarium Water Parameters Chart & Checker | Easy Aquatix',
    description:
      'Good ranges for pH, ammonia, nitrite, nitrate, temperature, hardness and salinity in freshwater, planted, reef and brackish tanks. Check your own test result too.',
    intro: 'Pick your tank type and type in a test result to see whether it is in range, or use the charts below.',
    card: 'Whether a pH, ammonia, nitrate or other test result is in range for your type of tank.',
    sections: [
      {
        heading: 'Water parameter charts by tank type',
        text: [
          'These are broad starting points. The fish, shrimp or corals you keep may need a narrower range, so check each species too.',
        ],
        tables: TANK_TYPES.map(parameterTable),
      },
      {
        heading: 'What each reading tells you',
        list: [
          'Ammonia and nitrite: poisonous to fish. Any amount in a running tank means that the filter is not keeping up.',
          'Nitrate: the end product of the filter. It builds up slowly, and water changes and plants take it out.',
          'pH: how acidic or alkaline the water is. A steady pH matters more than a perfect one.',
          'GH: the calcium and magnesium in the water, which fish, shrimp and snails need.',
          'KH: what holds the pH steady. When KH is very low, pH can drop suddenly.',
          'Specific gravity: how salty the water is, for reef, saltwater and brackish tanks.',
        ],
      },
    ],
    faqs: [
      {
        question: 'What should I test first when a fish looks ill?',
        answer:
          'Ammonia and nitrite, then nitrate, pH and temperature. Trouble with the water is a common cause, and medicine cannot fix it.',
      },
      {
        question: 'How often should I test aquarium water?',
        answer:
          'Daily for ammonia and nitrite while a new tank cycles, and once a week in a settled tank. Test again after you add fish, use medicine or change filter media.',
      },
      {
        question: 'Should I adjust my pH to match the chart?',
        answer:
          'Usually not. Most fish adapt to a steady pH a little outside the range, and a quick change is harder on them than the number itself. Look at KH first if your pH keeps moving.',
      },
    ],
    links: [
      { to: '/blog/understanding-water-parameters', label: 'Understanding water parameters' },
      { to: '/blog/gh-kh-water-hardness-explained', label: 'GH and KH: water hardness explained' },
      { to: '/blog/how-often-should-you-test-aquarium-water', label: 'How often should you test aquarium water?' },
    ],
  },
  {
    slug: 'aquarium-cycle-checker',
    form: 'cycle',
    label: 'Cycle Checker',
    name: 'Fish Tank Cycle Checker',
    title: 'Is My Fish Tank Cycled? Free Cycle Checker | Easy Aquatix',
    description:
      'Type in your ammonia, nitrite and nitrate readings to see where your new aquarium is in the nitrogen cycle, and whether it looks ready for fish.',
    intro: 'Is your fish tank cycled? Type in your latest test results to see how far your new tank has come and what to do next.',
    card: 'Where a new tank is in the nitrogen cycle, and what to do next.',
    sections: [
      {
        heading: 'The stages of the nitrogen cycle',
        table: {
          caption: 'What your test kit shows at each stage',
          columns: ['Stage', 'Ammonia', 'Nitrite', 'Nitrate', 'What to do'],
          rows: [
            ['Just started', 'Rising', '0', '0', 'Keep the filter running and test daily'],
            ['Halfway', 'Falling', 'Rising', 'First traces', 'Wait, and add no fish'],
            ['Nearly done', '0', 'Falling', 'Rising', 'Keep testing daily'],
            ['Cycled', '0', '0', 'Present', 'Confirm for a few days, then add fish slowly'],
          ],
        },
      },
      {
        heading: 'How to tell that a tank is cycled',
        text: [
          'The best proof is a small test: add ammonia to about 2 ppm and check again after 24 hours. If ammonia and nitrite are both back to 0 and nitrate has gone up, the filter is ready.',
          'Zero ammonia by itself proves nothing. A tank that was filled yesterday also reads zero, because nothing has made any ammonia yet.',
        ],
      },
    ],
    faqs: [
      {
        question: 'How long does it take to cycle a fish tank?',
        answer:
          'Usually four to six weeks without fish. Filter media from a healthy, running tank can shorten that to two or three weeks.',
      },
      {
        question: 'Can I add fish before the cycle is finished?',
        answer:
          'It is risky, because ammonia and nitrite harm fish. If fish are already in the tank, test every day and change part of the water whenever either one shows up.',
      },
      {
        question: 'Why has my nitrite been high for weeks?',
        answer:
          'The bacteria that remove nitrite grow more slowly than the ones that remove ammonia. Keep the filter running day and night, and check that the pH has not fallen below 6.5.',
      },
    ],
    links: [
      { to: '/blog/complete-guide-cycling-aquarium', label: 'The complete guide to cycling an aquarium' },
      { href: `${FISH_HEALTH}/ammonia-toxicity-ammonia-burn`, label: 'Ammonia poisoning: signs and treatment' },
      { href: `${FISH_HEALTH}/nitrite-toxicity-nitrite-burn`, label: 'Nitrite poisoning: signs and treatment' },
    ],
  },
  {
    slug: 'aquarium-medication-calculator',
    form: 'medication',
    label: 'Medication Dose',
    name: 'Aquarium Medication Calculator',
    title: 'Aquarium Medication Dosage Calculator | Easy Aquatix',
    description:
      'Turn the dose on a fish medicine label into the right amount for your tank, in US gallons, imperial gallons or liters. Includes a chart for common label wording.',
    intro: 'Enter your tank volume and the dose on the label to see how much liquid medicine the whole tank needs.',
    card: 'How much liquid medicine your tank needs, from the dose on the label.',
    sections: [
      {
        heading: 'Turn the label dose into ml per gallon',
        text: ['The calculator asks for the dose per US gallon. Find the wording on your label here, or divide the milliliters by the number of gallons.'],
        table: {
          caption: 'Label dose, what to enter, and the total for a 29 gallon tank',
          columns: ['The label says', 'Enter', 'Dose for 29 gallons'],
          rows: labelDoses.map((dose) => [
            dose.label,
            `${perGallon(dose)} ml per gallon`,
            `${round(calculateMedicationDose(29, 'gallons', perGallon(dose)), 1)} ml`,
          ]),
        },
      },
      {
        heading: 'Before you add any medicine',
        list: [
          'Test ammonia, nitrite, nitrate, pH and temperature first. Many signs of illness come from the water.',
          'Use the real water volume, not the name of the tank. Gravel and decor can take up 10% to 20%.',
          'Take out activated carbon, and switch off a UV light if the label says so. They remove or break down many medicines.',
          'Check the label for shrimp, snails and corals. Copper kills invertebrates.',
          'Do not mix medicines unless the label or an aquatic vet says that you can.',
        ],
      },
    ],
    faqs: [
      {
        question: 'How many ml is a teaspoon?',
        answer: 'About 5 ml. A dosing syringe is more accurate than a kitchen spoon, especially for a small tank.',
      },
      {
        question: 'Do I add medicine again after a water change?',
        answer:
          'Follow the label. If it tells you to dose again, work out the amount for the new water only, not for the whole tank.',
      },
      {
        question: 'Is a hospital tank better than treating the main tank?',
        answer:
          'Often, yes. It takes less medicine, and it keeps the medicine away from your filter bacteria, plants and healthy fish. Some illnesses spread through the whole tank, though, so check the advice for that illness.',
      },
    ],
    links: [
      { href: FISH_HEALTH, label: 'Fish disease guide: signs and treatment' },
      { to: '/blog/why-every-tank-needs-a-quarantine-tank', label: 'Why every tank needs a quarantine tank' },
    ],
  },
]

export const getToolBySlug = (slug) => tools.find((tool) => tool.slug === slug)

export const toolPath = (tool) => `/tools/${tool.slug}`
