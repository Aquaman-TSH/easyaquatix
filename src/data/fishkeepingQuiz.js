// "Is fish keeping for me?" self-check for the "How to Succeed in Fish Keeping" article.
// Pure data and scoring (no JSX, no browser APIs) so scripts/fishkeeping-guide.test.mjs
// can run it in Node. Nothing here is collected or sent anywhere.
//
// Each question has 4-5 options worth 0-3 points, and always at least one of each score. A 0 is a "red flag": an answer that, on its own,
// makes a healthy tank hard to maintain. A question can set redFlag: false where a 0 is
// advice rather than a warning sign (budget: money is tight, which is not a reason not to
// start, but is worth planning for). Options are deliberately not sorted by points.

export const POINTS_PER_QUESTION = 3

export const questions = [
  {
    id: 'time',
    topic: 'Time',
    question: 'How much time can you realistically give a tank each week?',
    why: 'Fish keeping is a quick daily look plus a weekly routine. It is not set-and-forget.',
    options: [
      { label: 'Maybe 15 minutes, when I remember', points: 1 },
      { label: 'Almost none. I want to set it up and leave it alone', points: 0 },
      { label: '30 minutes a week: a daily glance and a weekly water change', points: 3 },
      { label: 'It will vary and depends on my life schedule and activities', points: 0 },
      { label: 'I could find 30 minutes most weeks, but some weeks would slip', points: 2 },
    ],
    fix: 'Fish need the same care every week, however busy the week is. Put a fixed weekly slot in your calendar for the water change and water test. If you cannot find about 30 minutes a week, a tank will struggle to stay healthy.',
    readMore: { to: '/blog/10-minute-weekly-water-change-routine', label: 'The 10-Minute Weekly Water Change Routine' },
  },
  {
    id: 'patience',
    topic: 'Patience',
    question:
      'A new tank needs about 4–6 weeks to "cycle" (grow the bacteria that make fish waste safe) before it can hold a full set of fish. How does that sound?',
    why: 'Adding fish to an uncycled tank is the most common way beginners lose their first fish.',
    options: [
      { label: 'Fine. I would use the time to read, plan and test the water', points: 3 },
      { label: 'Way too long. I want fish the day I set it up', points: 0 },
      { label: 'I would probably give in and add a few fish early', points: 1 },
      { label: 'Frustrating, but I would wait', points: 2 },
    ],
    fix: 'Read our cycling guide before you buy any fish. The wait is part of the hobby, and it is when you learn to use a test kit with nothing at risk.',
    readMore: { to: '/blog/complete-guide-cycling-aquarium', label: 'The Complete Guide to Cycling' },
  },
  {
    id: 'testing',
    topic: 'Testing',
    question: 'How often will you test your water with a test kit?',
    why: 'Ammonia and nitrite are invisible. Clear water can still be dangerous.',
    options: [
      { label: 'Clear water means clean water, so I would not test', points: 0 },
      { label: 'Weekly, once the tank is running', points: 2 },
      { label: 'Only if something looks wrong', points: 1 },
      { label: 'Daily while the tank cycles, then weekly', points: 3 },
      { label: 'What is a test kit and why do I need one?', points: 0 },
    ],
    fix: 'A test kit measures the invisible things that harm fish: ammonia, nitrite and nitrate. Buy a liquid test kit (strips are less accurate) before you buy fish, and learn what the readings mean. Our water parameters guide covers it. You may hear of keepers who never test. They are usually experienced, with established tanks. While a new tank cycles, a test kit is the only way to know when it is safe for fish.',
    readMore: { to: '/blog/understanding-water-parameters', label: 'Understanding Water Parameters' },
  },
  {
    id: 'research',
    topic: 'Choosing fish',
    question: 'How will you choose your fish?',
    why: 'Many deaths come from fish that outgrow the tank, fight, or need different water than you have.',
    options: [
      { label: 'Ask the store and buy what they suggest', points: 1 },
      { label: 'I will have a written plan: species, numbers, adult sizes, who gets along', points: 3 },
      { label: 'I will research adult size, temperament and water needs first', points: 2 },
      { label: 'Whatever fish I like the most (most colorful, ones I find most attractive)', points: 0 },
    ],
    fix: 'Choose your species before you go shopping, and check adult size, group size and temperature for each. Start with hardy beginner species. Our beginner fish guide has a short list.',
    readMore: { to: '/blog/top-5-beginner-fish-care-guide', label: 'Top 5 Beginner Fish' },
  },
  {
    id: 'size',
    topic: 'Tank size',
    question: 'What size tank are you planning?',
    why: 'More water makes the tank more forgiving. A small tank turns a small mistake into a crisis faster.',
    options: [
      { label: '10 to 19 gallons (38–72 L)', points: 2 },
      { label: 'Under 5 gallons (19 L), or a bowl or vase with no filter', points: 0 },
      { label: '20 gallons (76 L) or larger', points: 3 },
      { label: '5 to 9 gallons (19–34 L)', points: 1 },
    ],
    fix: 'If you can, start with 20 gallons (76 L) or more: mistakes get diluted instead of becoming emergencies. Our care guides give 10 gallons (38 L) as the minimum for most beginner fish, and 5 gallons (19 L) only for a single betta. Under 5 gallons, only shrimp and snails really fit, and an unfiltered bowl is very hard to keep healthy.',
    readMore: { to: '/blog/nano-pico-tanks-small-space-setups', label: 'Nano and Pico Tanks' },
  },
  {
    id: 'problem',
    topic: 'Problem solving',
    question: 'Your water turns cloudy and a fish looks unwell. What is your first move?',
    why: 'Every tank has a bad day. What matters is whether you respond calmly and in order.',
    options: [
      { label: 'Test the water, do a partial water change, and look up the symptoms', points: 3 },
      { label: 'Wait and see if it fixes itself', points: 0 },
      { label: 'Do a partial water change, then ask for help', points: 2 },
      { label: 'Change all the water and add every treatment the store sells', points: 1 },
    ],
    fix: 'Test first, then change one thing at a time and write down what you did. Big changes, like a 100% water change or stacking several treatments, often swap one problem for another.',
    readMore: { to: '/blog/10-common-beginner-fishkeeping-mistakes', label: '10 Common Beginner Fishkeeping Mistakes' },
  },
  {
    id: 'budget',
    topic: 'Budget',
    redFlag: false,
    question:
      'Setup is only part of the cost. Food, conditioner, test kits, filter media, electricity and the odd replacement heater or filter add up. How does that fit your budget?',
    why: 'Equipment fails. A tank with no money behind it can turn a broken heater into a lost tank.',
    options: [
      { label: 'I can cover the basics, but a surprise cost would hurt', points: 1 },
      { label: 'I have budgeted for setup, supplies and a small emergency fund', points: 3 },
      { label: 'Money is very tight, and I could not cover a surprise cost', points: 0 },
      { label: 'I have budgeted for the setup and the ongoing supplies', points: 2 },
    ],
    fix: 'Fish keeping can be done on a small budget: buy secondhand equipment, start with a few hardy fish, and list every cost before you buy (tank, stand, filter, heater, thermometer, test kit, conditioner, food, electricity). Keep a little aside for a heater or filter that fails.',
    readMore: { to: '/blog/inexpensive-aquarium-hardware-beginners', label: 'Inexpensive Aquarium Hardware for Beginners' },
  },
  {
    id: 'commitment',
    topic: 'Commitment',
    question:
      'Some fish live a few years. Others can live 10–20 years or more. If you lost interest or your life changed, what would you do with your fish?',
    why: 'Fish are living animals. A tank you lose interest in is a problem for the fish, not just for you.',
    options: [
      { label: 'Keep caring for them, but the tank would probably get less attention', points: 2 },
      { label: 'Care for them while I can, and find them a good home if I cannot', points: 3 },
      { label: 'Let the tank go, or release them somewhere', points: 0 },
      { label: 'Take them back to the fish store where I bought them', points: 1 },
      { label: 'I have not thought about it', points: 1 },
    ],
    fix: 'Treat fish as a long-term responsibility, and check how long each species lives before you buy it. Plan a home for them first: local aquarium clubs and other hobbyists often take fish, and some shops do, but some shops do not take fish back, so ask before you buy. Never release aquarium fish or plants into rivers, ponds or drains, because they can spread disease and harm local wildlife.',
  },
  {
    id: 'away',
    topic: 'Time away',
    question: 'If you were away for a week, who would check on the tank?',
    why: 'Healthy adult fish can go a few days without food, but a failing filter or heater with nobody watching is a real risk.',
    options: [
      { label: 'Nobody, and I am often away for a week or more', points: 0 },
      { label: 'A friend or relative could look in, but they know nothing about fish', points: 2 },
      { label: 'A trusted person who knows the basics, arranged in advance', points: 3 },
      { label: 'Pay for an experienced and trusted fish keeper or pet sitter with fish experience', points: 3 },
      { label: 'I have not thought about it yet', points: 1 },
    ],
    fix: 'Line up a trusted helper before you need one, and read our vacation care guide. Test everything is stable well before you leave.',
    readMore: { to: '/blog/vacation-care-keeping-aquarium-safe-while-away', label: 'Vacation Care Guide' },
  },
  {
    id: 'space',
    topic: 'Space',
    question: 'What will the tank sit on?',
    why: 'Water is heavy: about 8 lb per gallon (1 kg per litre). A 20-gallon tank is roughly 200 lb or more once it has glass, gravel and decor.',
    options: [
      { label: 'An aquarium stand, or furniture I know can take the weight', points: 3 },
      { label: 'I have not decided yet', points: 1 },
      { label: 'Sturdy furniture, but I have not checked the weight', points: 2 },
      { label: 'Whatever is handy, even if it wobbles', points: 0 },
    ],
    fix: 'Put the tank on a stand made for its weight, on a level floor, near an outlet and away from direct sun. Sunlight feeds algae and heats the water.',
  },
]

// Thresholds are exported so the tests and the UI use the same numbers.
export const READY_MIN_PERCENT = 75
export const READY_MAX_RED_FLAGS = 1
export const NOT_YET_BELOW_PERCENT = 50
export const NOT_YET_MIN_RED_FLAGS = 3

export const verdicts = {
  ready: {
    id: 'ready',
    tone: 'success',
    headline: 'You are set up to succeed',
    summary:
      'Your answers show the habits that keep a tank healthy: patience, a plan, and a willingness to test and maintain. Keep doing what you are doing, follow the plan below, and your first tank has a good chance of thriving.',
    nextSteps: [
      'Read "Why beginners fail, and how to fix each reason" so you know what to watch for.',
      'Follow the first-six-months plan below, in order.',
      'Do not skip the cycle. Even well-prepared beginners are tempted to.',
    ],
  },
  almost: {
    id: 'almost',
    tone: 'caution',
    headline: 'You can do this, with some homework first',
    summary:
      'Fish keeping looks like a reasonable fit, but a few of your answers are the kind that cause problems later. None of them are dealbreakers if you deal with them before you buy fish.',
    nextSteps: [
      'Work through the areas flagged below before you buy a tank.',
      'Retake the quiz once you have changed those answers.',
      'Read "Why beginners fail, and how to fix each reason" below.',
    ],
    // Shown instead when no answer was weak enough to list under "Areas to work on"
    // (for example, someone who picked the second-best answer every time).
    whenNothingFlagged: {
      headline: 'You are close: a little more preparation will do it',
      summary:
        'None of your answers are warning signs, but none of them are strong across the board either. A little more reading and planning before you buy fish will put you in a good position.',
      nextSteps: [
        'Read "Why beginners fail, and how to fix each reason" so you know what to watch for.',
        'Follow the first-six-months plan below, in order.',
        'Retake the quiz after reading, and see which answers you would now change.',
      ],
    },
  },
  notyet: {
    id: 'notyet',
    tone: 'stop',
    headline: 'Fish keeping probably is not right for you yet',
    summary:
      'Based on your answers, we would suggest not starting for now. That is not a judgement of you: tanks run by people who cannot give them the time, money or patience usually end badly for the fish. Waiting, or changing a few things, is the kinder choice for both of you.',
    nextSteps: [
      'Do not buy fish yet. A tank on its own is easy to pause. Living fish are not.',
      'Look at the areas flagged below and ask which ones you could realistically change.',
      'Retake the quiz when your situation changes, or visit a local aquarium club or public aquarium to see what the routine really involves.',
    ],
  },
}

// The scoring rules in plain numbers, for the "How your result was decided" part of the result
// screen. Derived from the thresholds above, so the explanation always matches pickVerdict.
export function scoringRules() {
  const total = questions.length * POINTS_PER_QUESTION
  const readyMin = Math.ceil((READY_MIN_PERCENT / 100) * total)
  const notYetMax = Math.ceil((NOT_YET_BELOW_PERCENT / 100) * total) - 1
  return {
    total,
    readyMin,
    notYetMax,
    homeworkMin: notYetMax + 1,
    homeworkMax: readyMin - 1,
    readyMaxRedFlags: READY_MAX_RED_FLAGS,
    notYetMinRedFlags: NOT_YET_MIN_RED_FLAGS,
    // Topics where a 0 is advice, not a red flag.
    softZeroTopics: questions.filter((q) => q.redFlag === false).map((q) => q.topic),
  }
}

// answers: { [questionId]: index into that question's options }
export function isComplete(answers) {
  return questions.every((q) => {
    const index = answers?.[q.id]
    return Number.isInteger(index) && index >= 0 && index < q.options.length
  })
}

export function pickVerdict(score, redFlagCount) {
  const max = questions.length * POINTS_PER_QUESTION
  const percent = (score / max) * 100
  if (percent < NOT_YET_BELOW_PERCENT || redFlagCount >= NOT_YET_MIN_RED_FLAGS) return 'notyet'
  if (percent >= READY_MIN_PERCENT && redFlagCount <= READY_MAX_RED_FLAGS) return 'ready'
  return 'almost'
}

// Returns null until every question is answered.
export function scoreQuiz(answers) {
  if (!isComplete(answers)) return null

  const results = questions.map((q) => {
    const option = q.options[answers[q.id]]
    return {
      id: q.id,
      topic: q.topic,
      question: q.question,
      answer: option.label,
      points: option.points,
      // A 0 is a red flag unless the question says it is advice only (redFlag: false).
      redFlag: option.points === 0 && q.redFlag !== false,
      fix: q.fix,
      readMore: q.readMore ?? null,
    }
  })

  const score = results.reduce((sum, r) => sum + r.points, 0)
  const max = questions.length * POINTS_PER_QUESTION
  const redFlags = results.filter((r) => r.redFlag)
  const verdict = pickVerdict(score, redFlags.length)

  return {
    score,
    max,
    percent: Math.round((score / max) * 100),
    verdict,
    redFlags,
    // Weakest first: these are the areas worth fixing.
    workOn: results.filter((r) => r.points <= 1).sort((a, b) => a.points - b.points),
    strengths: results.filter((r) => r.points === POINTS_PER_QUESTION),
    results,
  }
}

// The copy to show for a result. Almost always verdicts[result.verdict]; the exception is the
// "almost" verdict when nothing is listed under "Areas to work on", where telling someone to
// work through the areas flagged below would point at nothing.
export function describeVerdict(result) {
  const base = verdicts[result.verdict]
  const { whenNothingFlagged, ...rest } = base
  if (result.verdict === 'almost' && result.workOn.length === 0 && whenNothingFlagged) return { ...rest, ...whenNothingFlagged }
  return rest
}
