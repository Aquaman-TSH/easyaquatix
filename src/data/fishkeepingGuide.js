// Data behind the interactive parts of "How to Succeed in Fish Keeping".
// Pure data (no JSX, no browser APIs) so scripts/fishkeeping-guide.test.mjs can check it in Node.
// Species numbers match our "Top 5 Beginner Fish" guide; cycle length, water-change size and
// quarantine length match our cycling, weekly routine and quarantine guides.

// ---------------------------------------------------------------------------
// What the evidence says about beginner failure
// ---------------------------------------------------------------------------

export const evidence = {
  // When this section was last reviewed. Update it, and replace the anecdotal figures below,
  // if a study with real numbers on beginner attrition is published.
  checked: 'December 2026',
  // Figures that circulate in the hobby. They are anecdotal: repeated on forums and blogs, with no
  // sample or method we can verify, and about quitting over roughly two years (or with no time
  // frame), not the first month or six months. The article labels them as anecdotal.
  anecdotalClaims: [
    '75% of new fish keepers quit within two years',
    'Up to 65% of people quit because their fish keep dying',
    '80% of people who enter the hobby are gone within two years',
  ],
  // The one published study we can point to. It is about disease arriving with new fish.
  // The details below come from its abstract.
  studies: [
    {
      id: 'maceda-veiga-cable-2019',
      citation:
        'Maceda-Veiga, A. and Cable, J. (2019). Diseased fish in the freshwater trade: from retailers to private aquarists. Diseases of Aquatic Organisms 132(2): 157–162. doi:10.3354/dao03310.',
      url: 'https://pubmed.ncbi.nlm.nih.gov/30628582/',
      summary:
        'Researchers visually inspected freshwater fish at 12 aquarium retailers in Spain in 2015 and 2016, and added disease records from three internet forums with more than 100,000 users. Of 312 species recorded, 22 were reported diseased, most of them live-bearers (the Poeciliidae family, which includes guppies and mollies). White spot (Ichthyophthirius), dropsy, and bacterial and monogenean (gill and skin fluke) infections were the most common diseases, and the unhealthy species at shops were popular with aquarists.',
      takeaway: 'Disease really does arrive with new fish. That is why quarantine matters.',
    },
  ],
}

// ---------------------------------------------------------------------------
// Five habits (the at-a-glance summary near the top of the article)
// Numbers match the cycling guide, the weekly routine and the quarantine guide.
// ---------------------------------------------------------------------------

export const keyRules = [
  { id: 'cycle', icon: 'cycle', title: 'Cycle before you add fish', text: 'Run the tank for 4–6 weeks with no fish, until ammonia and nitrite both read 0.' },
  { id: 'test', icon: 'test', title: 'Test, do not guess', text: 'Use a liquid test kit: daily while the tank cycles, then weekly.' },
  { id: 'size', icon: 'tank', title: 'Go as big as you can', text: 'Aim for 20 gallons (76 L) or more, with a filter. Never a bowl.' },
  { id: 'fish', icon: 'fish', title: 'Add a few fish at a time', text: 'Start with a few hardy fish, and quarantine new arrivals for 3–4 weeks.' },
  { id: 'routine', icon: 'routine', title: 'Keep a routine', text: 'Feed lightly and change 15–25% of the water every week. About 30 minutes a week.' },
]

// ---------------------------------------------------------------------------
// Why beginners fail, and the fixes (chart)
// ---------------------------------------------------------------------------

// How likely each problem is to bite in each phase of the first six months.
// 2 = most likely, 1 = possible, 0 = less likely. This is hobby experience, not measured data,
// and the chart says so.
export const timeWindows = [
  { id: 'cycle', label: 'Weeks 1–6', hint: 'Setting up and cycling' },
  { id: 'early', label: 'Months 2–3', hint: 'Adding fish' },
  { id: 'settle', label: 'Months 4–6', hint: 'Settling into a routine' },
]

export const reasonGroups = {
  setup: { label: 'Setup', color: 'teal' },
  stocking: { label: 'Fish and feeding', color: 'amber' },
  water: { label: 'Water care', color: 'sky' },
  health: { label: 'Fish health', color: 'rose' },
  people: { label: 'People', color: 'violet' },
}

// Each reason has: `quickFix` (the one-line fix shown on its card, condensed from `fixes`), `fixes` (the
// full list), `windows` (how likely it is in each time window: 2 most likely, 1 possible, 0 less likely).
export const failureReasons = [
  {
    id: 'uncycled',
    group: 'setup',
    title: 'Adding fish to an uncycled tank',
    problem: 'Fish go in on day one, before the filter has grown the bacteria that neutralize waste.',
    effect: 'Ammonia and then nitrite build up. Both are toxic and can harm or kill fish quickly.',
    fixes: [
      'Cycle the tank before adding fish. It usually takes 4–6 weeks.',
      'Feed the cycle with an ammonia source, or seed it with filter media from a healthy tank, and test until ammonia and nitrite both read 0 ppm.',
      'Then add a few hardy fish, not a full set.',
    ],
    success: 'A liquid test kit shows 0 ppm ammonia and 0 ppm nitrite, with some nitrate present.',
    quickFix: 'Cycle the tank for 4–6 weeks before you add fish.',
    windows: { cycle: 2, early: 1, settle: 0 },
    readMore: { to: '/blog/complete-guide-cycling-aquarium', label: 'The Complete Guide to Cycling' },
  },
  {
    id: 'tap-water',
    group: 'setup',
    title: 'Skipping water conditioner',
    problem: 'Tap water often contains chlorine or chloramine, which harm fish and filter bacteria.',
    effect: 'Damaged gills, stressed fish, and a stalled or wiped-out cycle.',
    fixes: [
      'Treat every drop of new water with a dechlorinator that also handles chloramine.',
      'Treat the replacement water in a bucket before it goes into the tank, and match the temperature.',
    ],
    success: 'Fish breathe normally after a water change and your test readings stay steady.',
    quickFix: 'Treat all new water with a dechlorinator that also handles chloramine.',
    windows: { cycle: 2, early: 1, settle: 1 },
    readMore: { to: '/blog/10-minute-weekly-water-change-routine', label: 'The 10-Minute Water Change Routine' },
  },
  {
    id: 'tiny-tank',
    group: 'setup',
    title: 'Starting with a tiny tank or a bowl',
    problem: 'A small volume of water has very little room for error.',
    effect: 'Waste, temperature and pH swing faster, so one slip becomes a crisis.',
    fixes: [
      'If you can, start with 20 gallons (76 L) or more.',
      'If you choose a small tank, pick species that suit it and test more often.',
      'Always use a filter. An unfiltered bowl is very hard to keep healthy.',
    ],
    success: 'Readings stay steady between weekly water changes.',
    quickFix: 'Start with 20 gallons (76 L) or more, and always use a filter.',
    windows: { cycle: 2, early: 1, settle: 1 },
    readMore: { to: '/blog/nano-pico-tanks-small-space-setups', label: 'Nano and Pico Tanks' },
  },
  {
    id: 'equipment',
    group: 'setup',
    title: 'Heater and equipment failures',
    problem: 'No thermometer, an undersized heater, or no plan for when equipment fails.',
    effect: 'Slow temperature drift or sudden swings stress fish and invite disease.',
    fixes: [
      'Use a thermometer and look at it every day.',
      'Size the heater to the tank and keep a spare.',
      'Set up alerts for temperature if you can, so a failure reaches you before it reaches the fish.',
    ],
    success: 'Temperature stays within about 2°F (1°C) of your target.',
    quickFix: 'Use a thermometer, check it daily, and keep a spare heater.',
    windows: { cycle: 1, early: 1, settle: 1 },
    readMore: { to: '/blog/5-parameter-alerts-save-fish-lives', label: '5 Parameter Alerts That Save Fish Lives' },
  },
  {
    id: 'overstocking',
    group: 'stocking',
    title: 'Too many fish, too fast',
    problem: 'Buying a full set of fish at once, or buying small fish that grow large.',
    effect: 'More waste than the filter bacteria can handle: ammonia spikes, low oxygen and aggression.',
    fixes: [
      'Plan for adult size, not the size in the shop tank.',
      'Add a few fish at a time and test ammonia and nitrite between batches.',
      'Treat "one inch of fish per gallon" as a rough starting point only.',
    ],
    success: 'Ammonia and nitrite stay at 0 ppm after each new batch of fish.',
    quickFix: 'Add a few fish at a time, and test between batches.',
    windows: { cycle: 1, early: 2, settle: 1 },
    readMore: { to: '/blog/10-common-beginner-fishkeeping-mistakes', label: '10 Common Beginner Mistakes' },
  },
  {
    id: 'overfeeding',
    group: 'stocking',
    title: 'Overfeeding',
    problem: 'Fish act hungry all the time, so the pinch of food becomes a handful.',
    effect: 'Uneaten food rots, ammonia rises and algae feeds on the excess.',
    fixes: [
      'Feed a small amount once or twice a day: what they finish in under a minute.',
      'Remove anything left over.',
      'If you are unsure, skip a feeding. Healthy adult fish cope fine.',
    ],
    success: 'No food reaches the bottom, and the water stays clearer.',
    quickFix: 'Feed only what they finish in under a minute.',
    windows: { cycle: 1, early: 2, settle: 1 },
    readMore: { to: '/blog/10-common-beginner-fishkeeping-mistakes', label: '10 Common Beginner Mistakes' },
  },
  {
    id: 'wrong-fish',
    group: 'stocking',
    title: 'Choosing the wrong fish',
    problem: 'Buying what looks good without checking adult size, temperament or water needs.',
    effect: 'Fish outgrow the tank, fight, or never thrive in your water.',
    fixes: [
      'Research before you shop: adult size, group size, temperament and temperature.',
      'Start with hardy beginner species.',
      'Check that every species is compatible before you add anything.',
    ],
    success: 'Fish are active, eating well, and not hiding or being chased.',
    quickFix: 'Research adult size and temperament before you buy.',
    windows: { cycle: 1, early: 2, settle: 2 },
    readMore: { to: '/blog/top-10-freshwater-fish-beginners', label: 'Top 10 Freshwater Fish for Beginners' },
  },
  {
    id: 'no-routine',
    group: 'water',
    title: 'No testing and no routine',
    problem: 'Judging the water by how it looks, and skipping water changes.',
    effect: 'Nitrate and other waste build up unseen, then something crashes.',
    fixes: [
      'Test weekly with a liquid test kit, and daily while cycling.',
      'Change 15–25% of the water every week.',
      'Write your results down, or let an app log them for you.',
    ],
    success: 'Nitrate stays under about 40 ppm, and you know what "normal" looks like for your tank.',
    quickFix: 'Test weekly, and change 15–25% of the water every week.',
    windows: { cycle: 0, early: 1, settle: 2 },
    readMore: { to: '/blog/how-often-should-you-test-aquarium-water', label: 'How Often to Test Your Water' },
  },
  {
    id: 'over-cleaning',
    group: 'water',
    title: 'Over-cleaning',
    problem: 'Scrubbing everything, or rinsing filter media under the tap.',
    effect: 'Kills the beneficial bacteria, so the tank effectively starts cycling again with fish inside.',
    fixes: [
      'Swish filter media gently in a bucket of old tank water, never under the tap.',
      'Do not replace all the filter media at once.',
      'Clean in stages, not all in one go.',
    ],
    success: 'Ammonia and nitrite still read 0 ppm after maintenance.',
    quickFix: 'Swish filter media in old tank water, never under the tap.',
    windows: { cycle: 0, early: 1, settle: 2 },
    readMore: { to: '/blog/deep-clean-your-aquarium-30-minute-refresh', label: 'The 30-Minute Deep Clean' },
  },
  {
    id: 'disease',
    group: 'health',
    title: 'Bringing disease home',
    problem: 'New fish can carry parasites and infections into your tank.',
    effect: 'White spot, dropsy and bacterial or parasitic infections can spread through the whole tank.',
    fixes: [
      'Buy from a store with clean tanks and active, healthy-looking fish.',
      'Quarantine new fish for 3–4 weeks before they join the main tank.',
      'Never pour the shop bag water into your tank.',
    ],
    success: 'After quarantine the new fish eat normally and show no spots, clamped fins or labored breathing.',
    quickFix: 'Quarantine new fish for 3–4 weeks before they join the tank.',
    windows: { cycle: 1, early: 2, settle: 1 },
    readMore: { to: '/blog/why-every-tank-needs-a-quarantine-tank', label: 'Why Every Tank Needs a Quarantine Tank' },
  },
  {
    id: 'acclimation',
    group: 'health',
    title: 'Rushed introductions',
    problem: 'Tipping fish straight into the tank from the bag.',
    effect: 'Shock from sudden changes in temperature and water chemistry.',
    fixes: [
      'Float the sealed bag for about 15–20 minutes to match the temperature.',
      'Slowly mix small amounts of tank water into the bag over 20–60 minutes (or use the drip method).',
      'Net the fish into the tank, leave the bag water behind, and keep the lights dim.',
    ],
    success: 'Fish settle in and are eating within a day.',
    quickFix: 'Float the bag, then mix in tank water slowly.',
    windows: { cycle: 2, early: 1, settle: 0 },
    readMore: null,
  },
  {
    id: 'quitting',
    group: 'people',
    title: 'Losing interest, lack of time or money, neglect',
    problem: 'Expecting an effortless tank, then running out of time, money or patience, being lazy or neglectful.',
    effect: 'Maintenance slips and the tank is neglected. Waste builds up, problems pile up and the tank is abandoned.',
    fixes: [
      'Pick a tank size and a stocking level you can keep up for years.',
      'Schedule one fixed weekly slot for the water change and test.',
      'Check the fish, thermometer and filter every day, and line up a trusted person to cover for you when you cannot.',
      'Expect some algae and a few setbacks. They are normal, not failure.',
      'Ask for help early. Local aquarium clubs and online communities are full of people who have been there.',
    ],
    success: 'Maintenance has become a habit instead of a chore, and the tank is checked every day.',
    quickFix: 'Pick a tank you can keep up, check it daily, and set a weekly slot.',
    windows: { cycle: 0, early: 1, settle: 2 },
    readMore: { to: '/blog/aquatic-sentinel-for-beginners', label: 'Aquatic Sentinel for Beginners' },
  },
]

// The reasons grouped by the stage of the first six months where each is most likely to strike (its
// first window rated 2). A reason with no window rated 2 has no single peak and goes under "Any time".
// `also` lists the other windows rated 2, so a reason that peaks twice says so.
export function reasonsByPhase(reasons = failureReasons, windows = timeWindows) {
  const bands = windows.map((w) => ({ id: w.id, label: w.label, hint: w.hint, reasons: [] }))
  const anyTime = { id: 'any-time', label: 'Any time', hint: 'No single peak. Watch for it throughout.', reasons: [] }
  for (const reason of reasons) {
    const peak = windows.find((w) => reason.windows[w.id] === 2)
    const band = peak ? bands.find((b) => b.id === peak.id) : anyTime
    const also = peak ? windows.filter((w) => w.id !== peak.id && reason.windows[w.id] === 2) : []
    band.reasons.push({ ...reason, also })
  }
  return [...bands, anyTime].filter((band) => band.reasons.length > 0)
}

// ---------------------------------------------------------------------------
// The first six months, step by step
// ---------------------------------------------------------------------------

export const successPlan = [
  {
    id: 'plan',
    when: 'Before you buy',
    title: 'Decide, plan and learn',
    color: 'teal',
    steps: [
      'Take the quiz above and fix anything it flags.',
      'Choose a tank of 20 gallons (76 L) or more if you can, and a stand made for the weight.',
      'Pick your fish from our beginner list before you shop.',
      'Buy the tank, stand, filter, heater, thermometer, liquid test kit and water conditioner.',
    ],
  },
  {
    id: 'cycle',
    when: 'Weeks 1–6',
    title: 'Set up and cycle, with no fish',
    color: 'sky',
    steps: [
      'Fill the tank, treat the water, and run the filter and heater.',
      'Start the cycle with an ammonia source, or seed it with filter media from a healthy tank.',
      'Test ammonia and nitrite daily and write the numbers down.',
      'The tank is ready when ammonia and nitrite both read 0 ppm within 24 hours of adding ammonia.',
    ],
  },
  {
    id: 'first-fish',
    when: 'Week 6 or later',
    title: 'Add your first few fish',
    color: 'emerald',
    steps: [
      'Add only a few hardy fish, not a full set.',
      'Acclimate them slowly: float the bag, then mix in tank water.',
      'Feed a small pinch once or twice a day.',
      'Test daily for the first two weeks.',
    ],
  },
  {
    id: 'routine',
    when: 'Months 2–3',
    title: 'Build the routine',
    color: 'amber',
    steps: [
      'Change 15–25% of the water weekly and test weekly.',
      'Add the next small group only when ammonia and nitrite stay at 0 ppm.',
      'Quarantine every new fish for 3–4 weeks first.',
    ],
  },
  {
    id: 'settle',
    when: 'Months 4–6',
    title: 'Make it effortless',
    color: 'violet',
    steps: [
      'Expect some algae. Keep the light on a steady 6–8 hour schedule.',
      'Swish filter media in old tank water about once a month.',
      'Review: is anyone crowded or bullied? Is the routine still easy?',
    ],
  },
]

// ---------------------------------------------------------------------------
// Beginner-friendly fish (numbers match our "Top 5 Beginner Fish" care guide)
// ---------------------------------------------------------------------------

export const beginnerFish = [
  {
    id: 'betta',
    name: 'Betta',
    image: '/images/blog/care-guide-betta-red.jpg',
    alt: 'A red betta with long flowing fins against a black background',
    minTank: '5 gallons (19\u00A0L) minimum, 10 preferred',
    temperature: { f: '76–82°F', c: '24–28°C' },
    note: 'Keep one male per tank. Needs a heated, filtered tank, not a bowl.',
  },
  {
    id: 'neon-tetra',
    name: 'Neon tetra',
    image: '/images/blog/care-guide-neon-tetra.jpg',
    alt: 'A neon tetra with a bright blue stripe and a red belly',
    minTank: '10 gallons (38\u00A0L) minimum',
    temperature: { f: '70–81°F', c: '21–27°C' },
    note: 'Keep them in a group. They react to water swings before most fish do.',
  },
  {
    id: 'corydoras',
    name: 'Corydoras',
    image: '/images/blog/care-guide-corydoras.jpg',
    alt: 'A corydoras catfish foraging along the bottom of a tank',
    minTank: '10 gallons (38\u00A0L) minimum',
    temperature: { f: '72–79°F', c: '22–26°C' },
    note: 'Bottom-dwellers that are happiest in a small group on soft substrate.',
  },
  {
    id: 'guppy',
    name: 'Guppy',
    image: '/images/blog/care-guide-guppy.jpg',
    alt: 'A guppy with a pale, spotted tail fin against a black background',
    minTank: '10 gallons (38\u00A0L) minimum',
    temperature: { f: '72–82°F', c: '22–28°C' },
    note: 'Adaptable and active, but they breed quickly. Plan for fry.',
  },
  {
    id: 'zebra-danio',
    name: 'Zebra danio',
    image: '/images/blog/care-guide-zebra-danio.jpg',
    alt: 'A zebra danio with blue and gold stripes',
    minTank: '10 gallons (38\u00A0L) minimum',
    temperature: { f: '64–75°F', c: '18–24°C' },
    note: 'Very hardy and fine at room temperature. Keep six or more.',
  },
]

// A beautiful fish that is not a beginner fish: used as a contrast in the article.
export const notForBeginners = {
  name: 'Discus',
  image: '/images/blog/cycling-guide.jpg',
  alt: 'A discus fish with orange and white patterning',
}

// ---------------------------------------------------------------------------
// Videos
// ---------------------------------------------------------------------------

// Independent creators on YouTube. We found these through search and have not reviewed every
// tip in them, so the page says so. `id` is the 11-character YouTube video ID. `channel` is the
// creator's name as YouTube reports it. On 2026-12-22 every ID was looked up with YouTube's oEmbed
// endpoint to confirm the video exists, is public and has this title and channel; that lookup
// cannot tell us whether the advice in a video is right, so a person still needs to watch them.
export const videoTopics = [
  { id: 'cycling', label: 'Understand the nitrogen cycle' },
  { id: 'setup', label: 'Set up your first tank' },
  { id: 'water-change', label: 'Water changes and gravel cleaning' },
  { id: 'introducing', label: 'Introducing new fish' },
  { id: 'mistakes', label: 'Beginner mistakes and feeding' },
]

export const learningVideos = [
  { topic: 'cycling', id: 'qtAIyZw5ElA', title: 'Cycling a New Aquarium (Nitrogen Cycle Demonstration)', channel: 'Betta World For Bettas' },
  { topic: 'cycling', id: 'Vm3iUY9PjKQ', title: 'How to Cycle a Fish Tank - The Nitrogen Cycle', channel: 'Super Scienced' },
  { topic: 'cycling', id: 'eiDpm5Gq7qo', title: 'Tutorial: Fishless Cycle', channel: 'J&R Aquatic Animal Rescue' },
  { topic: 'setup', id: '_cwB9z7unUY', title: 'How to Set Up Your First Freshwater Aquarium | Beginner Step-by-Step Guide', channel: 'FINZAVIA AQUATICS' },
  { topic: 'setup', id: 'jAK9OTQEriQ', title: 'Setting up Your First Fish Tank: Ultimate Aquarium Beginner Guide', channel: 'The Nerdy Fish Girl' },
  { topic: 'water-change', id: 'kjGs09VhVec', title: 'How to clean your aquarium with a vacuum gravel cleaner', channel: 'PetlandDiscounts' },
  { topic: 'water-change', id: '4pBc2P8C8-s', title: 'How to Clean Your Fish Tank - NEED to Know', channel: 'Chris with Palmer Aquatics' },
  { topic: 'introducing', id: 'gxjpEZeaYqg', title: 'The Drip Method: Introducing new fish to your aquarium', channel: 'Forge Wettlin' },
  { topic: 'introducing', id: '8wDDMBHvwVM', title: 'How to Acclimate New Fish by Drip Acclimating', channel: 'AquatikGuru' },
  { topic: 'mistakes', id: 'lMHhVFpmsls', title: 'You Can Kill Your Fish Without Knowing It: 10 Beginner Mistakes to Avoid', channel: 'Nature Pets & Aquariums' },
  { topic: 'mistakes', id: '3XDaAPLbu50', title: 'I Wish I Knew This YEARS Ago! 7 Common Mistakes That New Fish Keepers Should Avoid!', channel: 'KeepingFishSimple' },
  { topic: 'mistakes', id: 'V9f2b5S8VxQ', title: "3 Signs You're Feeding Your Fish Too Much! (And How to Fix It)", channel: 'Aquarium Fish Keepers' },
]

export const videoUrl = (id) => `https://www.youtube.com/watch?v=${id}`
