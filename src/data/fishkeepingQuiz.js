// "Is fish keeping for me?" self-check for the "How to Succeed in Fish Keeping" article.
// Pure data and scoring (no JSX, no browser APIs) so scripts/fishkeeping-guide.test.mjs
// can run it in Node. Nothing here is collected or sent anywhere.
//
// Every option is worth 0-3 points. A 0 is a "red flag": an answer that, on its own,
// makes a healthy tank hard to maintain. Options are deliberately not sorted by points.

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
      { label: 'An hour or more. I would enjoy the routine', points: 3 },
      { label: 'About 30 minutes: a daily glance and one weekly water change', points: 2 },
    ],
    fix: 'Put a fixed weekly slot in your calendar for the water change and water test. If you cannot find about 30 minutes a week, a tank will struggle to stay healthy.',
  },
  {
    id: 'patience',
    topic: 'Patience',
    question:
      'A new tank needs about 4–6 weeks to "cycle" (grow the bacteria that make fish waste safe) before it can hold a full set of fish. How does that sound?',
    why: 'Adding fish to an uncycled tank is the most common way beginners lose their first fish.',
    options: [
      { label: 'I already planned to cycle the tank before adding fish', points: 3 },
      { label: 'Way too long. I want fish the day I set it up', points: 0 },
      { label: 'Fine. I would use the time to read and plan', points: 2 },
      { label: 'Frustrating, but I would probably wait', points: 1 },
    ],
    fix: 'Read our cycling guide before you buy any fish. The wait is part of the hobby, and it is when you learn to use a test kit with nothing at risk.',
  },
  {
    id: 'testing',
    topic: 'Testing',
    question: 'Will you test your water with a test kit and learn what the numbers mean?',
    why: 'Ammonia and nitrite are invisible. Clear water can still be dangerous.',
    options: [
      { label: 'Clear water means clean water, so I would not test', points: 0 },
      { label: 'Weekly, once the tank is running', points: 2 },
      { label: 'Only if something looks wrong', points: 1 },
      { label: 'Daily while the tank cycles, then weekly, and I would keep a log', points: 3 },
    ],
    fix: 'Buy a liquid test kit (strips are less accurate) before you buy fish, and learn what ammonia, nitrite and nitrate readings mean. Our water parameters guide covers it.',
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
      { label: 'Whichever looks best on the day', points: 0 },
    ],
    fix: 'Choose your species before you go shopping, and check adult size, group size and temperature for each. Start with hardy beginner species. Our beginner fish guide has a short list.',
  },
  {
    id: 'size',
    topic: 'Tank size',
    question: 'What size tank are you planning?',
    why: 'More water makes the tank more forgiving. A small tank turns a small mistake into a crisis faster.',
    options: [
      { label: '5 to 19 gallons (19–72 L)', points: 2 },
      { label: 'A bowl or vase with no filter', points: 0 },
      { label: '20 gallons (76 L) or larger', points: 3 },
      { label: 'Under 5 gallons (19 L)', points: 1 },
    ],
    fix: 'If you can, start with 20 gallons (76 L) or more: mistakes get diluted instead of becoming emergencies. An unfiltered bowl is very hard to keep healthy.',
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
  },
  {
    id: 'budget',
    topic: 'Budget',
    question:
      'Setup is only part of the cost. Over time you will pay for food, water conditioner, test kits, filter media, electricity, and sometimes a replacement heater or filter. How do you feel about that?',
    why: 'Equipment fails. A tank with no money behind it can turn a broken heater into a lost tank.',
    options: [
      { label: 'I need to spend as little as possible and could not cover a surprise', points: 0 },
      { label: 'I can cover the basics, but a surprise cost would hurt', points: 1 },
      { label: 'I have budgeted for the setup and the ongoing supplies', points: 2 },
      { label: 'I have budgeted for setup, supplies and a small emergency fund', points: 3 },
    ],
    fix: 'List every cost: tank, stand, filter, heater, thermometer, test kit, conditioner, food and electricity. Keep a little aside for a heater or filter that fails.',
  },
  {
    id: 'commitment',
    topic: 'Commitment',
    question: 'Some fish live a few years. Others can live 10–20 years or more. How long do you see yourself doing this?',
    why: 'Fish are living animals. A tank you lose interest in is a problem for the fish, not just for you.',
    options: [
      { label: 'I am in for at least a couple of years', points: 2 },
      { label: 'It is a long-term hobby for me, and I would rehome fish responsibly if my life changed', points: 3 },
      { label: 'I will probably lose interest within a few months', points: 0 },
      { label: 'I am not sure how long I will want to do this', points: 1 },
    ],
    fix: 'Treat fish as a long-term responsibility. Start with a few hardy fish and see how the routine feels before you expand, and check how long each species lives before you buy it.',
  },
  {
    id: 'away',
    topic: 'Time away',
    question: 'How often are you away from home for a week or more?',
    why: 'Healthy adult fish can go a few days without food, but a failing filter or heater with nobody watching is a real risk.',
    options: [
      { label: 'Often, and there would be nobody to check the tank', points: 0 },
      { label: 'Occasionally, and a friend or relative could help', points: 2 },
      { label: 'Rarely, or I would arrange a trusted fish-sitter in advance', points: 3 },
      { label: 'Sometimes, and I have not thought about who would help', points: 1 },
    ],
    fix: 'Line up a trusted helper before you need one, and read our vacation care guide. Test everything is stable well before you leave.',
  },
  {
    id: 'space',
    topic: 'Space',
    question: 'Where will the tank live?',
    why: 'Water is heavy: about 8 lb per gallon (1 kg per litre). A 20-gallon tank is roughly 200 lb or more once it has glass, gravel and decor.',
    options: [
      { label: 'A sturdy stand or furniture made for the weight, level, near an outlet, out of direct sun', points: 3 },
      { label: 'Not sure yet. Wherever there is room', points: 1 },
      { label: 'A flat spot near an outlet, mostly out of direct sunlight', points: 2 },
      { label: 'Whatever furniture I have, even if it wobbles or sits in direct sun', points: 0 },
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
    return { id: q.id, topic: q.topic, question: q.question, answer: option.label, points: option.points, fix: q.fix }
  })

  const score = results.reduce((sum, r) => sum + r.points, 0)
  const max = questions.length * POINTS_PER_QUESTION
  const redFlags = results.filter((r) => r.points === 0)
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
