import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import {
  NOT_YET_BELOW_PERCENT,
  NOT_YET_MIN_RED_FLAGS,
  POINTS_PER_QUESTION,
  READY_MAX_RED_FLAGS,
  READY_MIN_PERCENT,
  describeVerdict,
  isComplete,
  pickVerdict,
  questions,
  scoreQuiz,
  scoringRules,
  verdicts,
} from '../src/data/fishkeepingQuiz.js'
import {
  beginnerFish,
  evidence,
  failureReasons,
  keyRules,
  learningVideos,
  notForBeginners,
  reasonGroups,
  reasonsByPhase,
  successPlan,
  timeWindows,
  videoTopics,
  videoUrl,
} from '../src/data/fishkeepingGuide.js'
import { createSlugger, extractHeadings, slugifyHeading, splitWidgets, widgetNamesIn } from '../src/lib/blogContent.js'
import { blogWidgetNames } from '../src/data/blogWidgets.js'
import { getPostBySlug, posts } from '../src/data/blog.js'
import { products } from '../src/data/products.js'

const root = fileURLToPath(new URL('..', import.meta.url))
const fileExists = (publicPath) => existsSync(`${root}public${publicPath}`)

// Answers that give each question the stated number of points (one answer per question).
const answersWith = (pointsFor) =>
  Object.fromEntries(
    questions.map((q, i) => {
      const wanted = typeof pointsFor === 'function' ? pointsFor(q, i) : pointsFor
      const index = q.options.findIndex((option) => option.points === wanted)
      assert.notEqual(index, -1, `${q.id} has no ${wanted}-point option`)
      return [q.id, index]
    })
  )

// ---------------------------------------------------------------------------
// Quiz
// ---------------------------------------------------------------------------

test('every question has a unique id, 4 or 5 options covering 0, 1, 2 and 3 points, and advice', () => {
  const ids = new Set()
  for (const q of questions) {
    assert.ok(!ids.has(q.id), `duplicate id ${q.id}`)
    ids.add(q.id)
    assert.ok(q.question && q.why && q.fix && q.topic, `${q.id} is missing text`)
    assert.ok(q.options.length >= 4 && q.options.length <= 5, `${q.id} has ${q.options.length} options`)
    for (const wanted of [0, 1, 2, 3]) {
      assert.ok(q.options.some((o) => o.points === wanted), `${q.id} has no ${wanted}-point option`)
    }
    assert.ok(q.options.every((o) => [0, 1, 2, 3].includes(o.points)), `${q.id} has a score outside 0-3`)
    assert.equal(new Set(q.options.map((o) => o.label)).size, q.options.length, `${q.id} has duplicate option labels`)
  }
  assert.equal(questions.length, 10)
})

test('the best answers are spread across the first four positions, so "always pick the second one" does not work', () => {
  const counts = [0, 0, 0, 0, 0]
  for (const q of questions) q.options.forEach((o, i) => { if (o.points === POINTS_PER_QUESTION) counts[i]++ })
  assert.ok(counts.slice(0, 4).every((n) => n >= 1), `best-answer positions: ${counts}`)
  assert.ok(counts.every((n) => n <= 4), `best-answer positions: ${counts}`)
})

test('scoring needs every question answered, and ignores out-of-range answers', () => {
  assert.equal(scoreQuiz({}), null)
  assert.equal(scoreQuiz(undefined), null)
  const partial = answersWith(3)
  delete partial.time
  assert.equal(isComplete(partial), false)
  assert.equal(scoreQuiz(partial), null)
  assert.equal(scoreQuiz({ ...answersWith(3), time: 9 }), null)
  assert.equal(scoreQuiz({ ...answersWith(3), time: -1 }), null)
  assert.equal(scoreQuiz({ ...answersWith(3), time: '1' }), null)
})

test('best answers give full marks and a "ready" verdict with nothing to fix', () => {
  const result = scoreQuiz(answersWith(3))
  assert.equal(result.score, 30)
  assert.equal(result.max, 30)
  assert.equal(result.percent, 100)
  assert.equal(result.verdict, 'ready')
  assert.equal(result.workOn.length, 0)
  assert.equal(result.redFlags.length, 0)
  assert.equal(result.strengths.length, 10)
})

test('worst answers give zero and a "not yet" verdict, with every area listed to work on', () => {
  const result = scoreQuiz(answersWith(0))
  assert.equal(result.score, 0)
  assert.equal(result.verdict, 'notyet')
  assert.equal(result.workOn.length, 10)
  // Budget is advice, not a red flag, so 9 of the 10 zeros count as red flags.
  assert.equal(result.redFlags.length, 9)
})

test('a 0 on budget is advice, not a red flag: it is listed to work on but does not count toward the verdict', () => {
  const soft = questions.filter((q) => q.redFlag === false)
  assert.deepEqual(soft.map((q) => q.id), ['budget'])
  const budgetIndex = questions.findIndex((q) => q.id === 'budget')
  const result = scoreQuiz(answersWith((_, i) => (i === budgetIndex ? 0 : 3)))
  assert.equal(result.score, 27)
  assert.equal(result.redFlags.length, 0)
  assert.equal(result.verdict, 'ready')
  const item = result.workOn.find((r) => r.id === 'budget')
  assert.ok(item, 'budget should still be listed under areas to work on')
  assert.equal(item.redFlag, false)
  assert.match(item.fix, /small budget|secondhand/i)
  // The same zero on any other question is a red flag.
  const other = scoreQuiz(answersWith((_, i) => (i === 0 ? 0 : 3)))
  assert.equal(other.redFlags.length, 1)
  assert.equal(other.workOn[0].redFlag, true)
})

test('someone who always picks the second-best answer is told so honestly, not sent to "areas flagged below" that do not exist', () => {
  const result = scoreQuiz(answersWith(2))
  assert.equal(result.verdict, 'almost')
  assert.equal(result.workOn.length, 0)
  const copy = describeVerdict(result)
  assert.notEqual(copy.headline, verdicts.almost.headline)
  assert.doesNotMatch(copy.summary + copy.nextSteps.join(' '), /flagged below|a few of your answers/i)
  assert.ok(copy.tone && copy.nextSteps.length >= 2)
  // As soon as one answer is weak enough to list, the standard "homework first" copy comes back.
  const withWeakSpot = scoreQuiz(answersWith((_, i) => (i === 0 ? 1 : 2)))
  assert.equal(withWeakSpot.verdict, 'almost')
  assert.equal(describeVerdict(withWeakSpot).headline, verdicts.almost.headline)
  // The other verdicts are untouched.
  assert.equal(describeVerdict(scoreQuiz(answersWith(3))).headline, verdicts.ready.headline)
  assert.equal(describeVerdict(scoreQuiz(answersWith(0))).headline, verdicts.notyet.headline)
})

// Index of the option with this exact label, so a test can pick one specific answer.
const labelIndex = (questionId, label) => {
  const q = questions.find((x) => x.id === questionId)
  const index = q.options.findIndex((o) => o.label === label)
  assert.notEqual(index, -1, `${questionId} has no option "${label}"`)
  return index
}

test('time: "it will vary" is a red flag, with advice about fixed weekly care', () => {
  const label = 'It will vary and depends on my life schedule and activities'
  const answers = { ...answersWith(3), time: labelIndex('time', label) }
  const result = scoreQuiz(answers)
  assert.equal(questions.find((q) => q.id === 'time').options[answers.time].points, 0)
  assert.deepEqual(result.redFlags.map((r) => r.id), ['time'])
  assert.match(result.redFlags[0].fix, /same care every week/i)
})

test('testing: not knowing what a test kit is counts as a red flag (no way to know the water), and the advice explains the kit and the "I never test" claim', () => {
  const answers = { ...answersWith(3), testing: labelIndex('testing', 'What is a test kit and why do I need one?') }
  const result = scoreQuiz(answers)
  assert.equal(result.redFlags.length, 1)
  const item = result.redFlags[0]
  assert.equal(item.id, 'testing')
  assert.equal(item.points, 0)
  assert.match(item.fix, /measures the invisible things/i)
  assert.match(item.fix, /never test/i)
})

test('choosing fish: picking by looks alone is a red flag', () => {
  const label = 'Whatever fish I like the most (most colorful, ones I find most attractive)'
  const result = scoreQuiz({ ...answersWith(3), research: labelIndex('research', label) })
  assert.deepEqual(result.redFlags.map((r) => r.id), ['research'])
})

test('commitment: taking fish back to the shop is a plan but not a sure one, and the advice says to ask the shop first', () => {
  const result = scoreQuiz({ ...answersWith(3), commitment: labelIndex('commitment', 'Take them back to the fish store where I bought them') })
  const item = result.workOn.find((r) => r.id === 'commitment')
  assert.equal(item.points, 1)
  assert.equal(item.redFlag, false)
  assert.match(item.fix, /some shops do not take fish back, so ask before you buy/i)
})

test('time away: paying an experienced fish sitter is a best answer', () => {
  const label = 'Pay for an experienced and trusted fish keeper or pet sitter with fish experience'
  const result = scoreQuiz({ ...answersWith(3), away: labelIndex('away', label) })
  assert.equal(result.score, 30)
  assert.equal(result.verdict, 'ready')
  assert.equal(result.workOn.length, 0)
})

test('tank size: 20+ gallons is best, 10-19 is fine, 5-9 is listed with advice, and under 5 or a bowl is a red flag', () => {
  const sizeIndex = (label) => labelIndex('size', label)
  const score = (label) => scoreQuiz({ ...answersWith(3), size: sizeIndex(label) })
  assert.equal(score('20 gallons (76 L) or larger').workOn.length, 0)

  const tenToNineteen = score('10 to 19 gallons (38–72 L)')
  assert.equal(tenToNineteen.score, 29)
  assert.equal(tenToNineteen.workOn.length, 0)
  assert.equal(tenToNineteen.verdict, 'ready')

  const fiveToNine = score('5 to 9 gallons (19–34 L)')
  const item = fiveToNine.workOn.find((r) => r.id === 'size')
  assert.equal(item.points, 1)
  assert.equal(item.redFlag, false)

  const tiny = score('Under 5 gallons (19 L), or a bowl or vase with no filter')
  assert.deepEqual(tiny.redFlags.map((r) => r.id), ['size'])

  // The advice matches what the care guides say.
  const size = questions.find((q) => q.id === 'size')
  assert.match(size.fix, /10 gallons \(38 L\) as the minimum for most beginner fish/)
  assert.match(size.fix, /5 gallons \(19 L\) only for a single betta/)
  for (const fish of beginnerFish) {
    const gallons = Number(fish.minTank.match(/^(\d+) gallons/)[1])
    assert.ok(gallons >= 5, `${fish.id} needs at least 5 gallons in the guide, but the quiz treats under 5 as a red flag`)
  }
})

test('abandoning fish is covered: the worst commitment answer warns against releasing fish into the wild', () => {
  const q = questions.find((x) => x.id === 'commitment')
  assert.match(q.options.find((o) => o.points === 0).label, /release/i)
  assert.match(q.fix, /never release/i)
})

test('uniform middling answers land where you would expect', () => {
  assert.equal(scoreQuiz(answersWith(1)).verdict, 'notyet') // 10/30
  assert.equal(scoreQuiz(answersWith(2)).verdict, 'almost') // 20/30
})

// Builds answers worth `total` points with `zeros` red-flag answers (the rest 1-3 points each).
function answersTotalling(total, zeros) {
  const wanted = Array(questions.length).fill(0)
  let remaining = total
  const scoring = questions.length - zeros
  for (let i = 0; i < scoring; i++) {
    const left = scoring - i - 1
    const give = Math.min(3, Math.max(1, remaining - left)) // leave at least 1 point for each later question
    wanted[i] = give
    remaining -= give
  }
  assert.equal(remaining, 0, `cannot make ${total} points with ${zeros} zeros`)
  return answersWith((_, i) => wanted[i])
}

test('score thresholds: 75% is ready, 50% is not-yet territory, with the edges in the right place', () => {
  const max = questions.length * POINTS_PER_QUESTION
  const readyMin = Math.ceil((READY_MIN_PERCENT / 100) * max) // 23 of 30
  const notYetBelow = Math.ceil((NOT_YET_BELOW_PERCENT / 100) * max) // 15 of 30

  assert.equal(scoreQuiz(answersTotalling(readyMin, 0)).verdict, 'ready')
  assert.equal(scoreQuiz(answersTotalling(readyMin - 1, 0)).verdict, 'almost')
  assert.equal(scoreQuiz(answersTotalling(notYetBelow, 0)).verdict, 'almost')
  assert.equal(scoreQuiz(answersTotalling(notYetBelow - 1, 0)).verdict, 'notyet')
})

test('the scoring explanation shown with the result matches the real rules at every edge', () => {
  const rules = scoringRules()
  assert.equal(rules.total, 30)
  assert.deepEqual([rules.notYetMax, rules.homeworkMin, rules.homeworkMax, rules.readyMin], [14, 15, 22, 23])
  assert.equal(pickVerdict(rules.notYetMax, 0), 'notyet')
  assert.equal(pickVerdict(rules.homeworkMin, 0), 'almost')
  assert.equal(pickVerdict(rules.homeworkMax, 0), 'almost')
  assert.equal(pickVerdict(rules.readyMin, 0), 'ready')
  assert.equal(pickVerdict(rules.readyMin, rules.readyMaxRedFlags), 'ready')
  assert.equal(pickVerdict(rules.readyMin, rules.readyMaxRedFlags + 1), 'almost')
  assert.equal(pickVerdict(rules.total, rules.notYetMinRedFlags), 'notyet')
  assert.deepEqual(rules.softZeroTopics, ['Budget'])
})

test('the scoring rules are shown only with the result, not before or during the quiz', () => {
  const component = readFileSync(`${root}src/components/blog/FishkeepingQuiz.jsx`, 'utf8')
  const afterResult = component.slice(component.indexOf('{result && ('))
  assert.ok(afterResult.includes('<HowDecided'), 'HowDecided should be rendered inside the result view')
  assert.ok(!component.slice(0, component.indexOf('{result && (')).includes('<HowDecided'), 'HowDecided must not appear before the result')
  // Nothing else on the question screens (or in the article) spells out the pass marks.
  assert.doesNotMatch(post.content, /\b(23|15|22|14)\s+(to|or)\b[^.]{0,30}points/i)
})

test('red flags override a good score: one is tolerated, two block "ready", three mean "not yet"', () => {
  assert.equal(READY_MAX_RED_FLAGS, 1)
  assert.equal(NOT_YET_MIN_RED_FLAGS, 3)
  // 9 x 3 + 1 zero = 27 (90%)
  assert.equal(scoreQuiz(answersTotalling(27, 1)).verdict, 'ready')
  // 8 x 3 + 2 zeros = 24 (80%) but two red flags
  const two = scoreQuiz(answersTotalling(24, 2))
  assert.equal(two.percent, 80)
  assert.equal(two.redFlags.length, 2)
  assert.equal(two.verdict, 'almost')
  // 7 x 3 + 3 zeros = 21 (70%) with three red flags
  const three = scoreQuiz(answersTotalling(21, 3))
  assert.equal(three.redFlags.length, 3)
  assert.equal(three.verdict, 'notyet')
  // even 90% with three red flags is not-yet (impossible with 10 questions, so check the picker directly)
  assert.equal(pickVerdict(27, 3), 'notyet')
})

test('"work on" lists the weakest answers first and carries advice for each', () => {
  const result = scoreQuiz(answersWith((_, i) => [0, 1, 2, 3, 3, 3, 3, 3, 3, 3][i]))
  assert.deepEqual(result.workOn.map((r) => r.points), [0, 1])
  assert.ok(result.workOn.every((r) => r.fix.length > 20))
})

test('every verdict the scorer can return has copy to show', () => {
  for (const id of ['ready', 'almost', 'notyet']) {
    const v = verdicts[id]
    assert.equal(v.id, id)
    assert.ok(v.headline && v.summary && v.nextSteps.length >= 2, id)
    assert.ok(['success', 'caution', 'stop'].includes(v.tone), id)
  }
  const clean = verdicts.almost.whenNothingFlagged
  assert.ok(clean.headline && clean.summary && clean.nextSteps.length >= 2)
  assert.match(verdicts.notyet.summary, /not starting|not to start|suggest not starting/i)
})

// ---------------------------------------------------------------------------
// Guide data
// ---------------------------------------------------------------------------

test('failure reasons are complete, well-formed, and link to real posts', () => {
  assert.equal(failureReasons.length, 12)
  const ids = new Set()
  for (const r of failureReasons) {
    assert.ok(!ids.has(r.id), `duplicate ${r.id}`)
    ids.add(r.id)
    assert.ok(reasonGroups[r.group], `${r.id} has unknown group ${r.group}`)
    assert.ok(r.title && r.problem && r.effect && r.success, `${r.id} missing text`)
    assert.ok(r.fixes.length >= 2, `${r.id} needs at least two fixes`)
    for (const window of timeWindows) {
      assert.ok([0, 1, 2].includes(r.windows[window.id]), `${r.id}.${window.id}`)
    }
    assert.ok(Object.values(r.windows).some((level) => level > 0), `${r.id} never strikes?`)
    if (r.readMore) {
      assert.match(r.readMore.to, /^\/blog\//)
      assert.ok(getPostBySlug(r.readMore.to.replace('/blog/', '')), `${r.id} links to a missing post: ${r.readMore.to}`)
    }
  }
})

test('the chart shows different phases for different problems (not one flat pattern)', () => {
  for (const window of timeWindows) {
    assert.ok(failureReasons.some((r) => r.windows[window.id] === 2), `nothing peaks in ${window.label}`)
  }
})

test('success plan covers the first six months in order', () => {
  assert.deepEqual(
    successPlan.map((p) => p.id),
    ['plan', 'cycle', 'first-fish', 'routine', 'settle']
  )
  for (const phase of successPlan) assert.ok(phase.steps.length >= 3, phase.id)
})

test('videos: valid 11-character IDs, no duplicates, every topic covered, URLs point at YouTube', () => {
  const ids = new Set()
  for (const video of learningVideos) {
    assert.match(video.id, /^[A-Za-z0-9_-]{11}$/, video.title)
    assert.ok(!ids.has(video.id), `duplicate video ${video.id}`)
    ids.add(video.id)
    assert.ok(video.title.length > 10)
    assert.ok(video.channel && video.channel.length > 2, `${video.id} should record its channel`)
    assert.ok(videoTopics.some((t) => t.id === video.topic), `${video.id} has unknown topic`)
    assert.equal(videoUrl(video.id), `https://www.youtube.com/watch?v=${video.id}`)
  }
  for (const topic of videoTopics) {
    assert.ok(learningVideos.some((v) => v.topic === topic.id), `no video for ${topic.id}`)
  }
})

test('the People reason uses the author-approved wording', () => {
  const people = failureReasons.find((r) => r.group === 'people')
  assert.equal(people.title, 'Losing interest, lack of time or money, neglect')
  assert.equal(people.problem, 'Expecting an effortless tank, then running out of time, money or patience, being lazy or neglectful.')
})

test('the People reason deals with neglect in its fix and its details', () => {
  const people = failureReasons.find((r) => r.group === 'people')
  assert.match(people.effect, /neglect/i)
  assert.match(people.quickFix, /daily/i)
  assert.ok(people.fixes.some((fix) => /every day/i.test(fix) && /cover/i.test(fix)), 'a full fix covers the daily check and a backup person')
  assert.match(people.success, /every day/i)
  // The daily check agrees with the quiz, which describes the routine as a daily glance plus a weekly water change.
  assert.ok(questions.find((q) => q.id === 'time').options.some((o) => /daily glance/i.test(o.label)))
})

test('chart: every reason has a one-line fix that agrees with its full fix', () => {
  for (const reason of failureReasons) {
    assert.equal(typeof reason.quickFix, 'string', `${reason.id} needs a quickFix`)
    assert.ok(reason.quickFix.length >= 20 && reason.quickFix.length <= 80, `${reason.id} quickFix should be one short line (${reason.quickFix.length})`)
    assert.match(reason.quickFix, /[.]$/, `${reason.id} quickFix ends with a full stop`)
  }
  // Numbers in a one-line fix must also appear in that reason's full fix, so the two cannot disagree.
  for (const reason of failureReasons) {
    const full = reason.fixes.join(' ')
    for (const number of reason.quickFix.match(/\d+(?:[–-]\d+)?%?/g) ?? []) {
      assert.ok(full.includes(number), `${reason.id}: "${number}" in the one-line fix is not in the full fix`)
    }
  }
  assert.match(failureReasons.find((r) => r.id === 'uncycled').quickFix, /4–6 weeks/)
  assert.match(failureReasons.find((r) => r.id === 'disease').quickFix, /3–4 weeks/)
  assert.match(failureReasons.find((r) => r.id === 'no-routine').quickFix, /15–25%/)
  assert.match(failureReasons.find((r) => r.id === 'tiny-tank').quickFix, /20 gallons \(76 L\)/)
})

test('chart: reasons are grouped by the stage where each is most likely to strike', () => {
  const phases = reasonsByPhase()
  assert.deepEqual(phases.map((p) => p.label), ['Weeks 1–6', 'Months 2–3', 'Months 4–6', 'Any time'])
  // Every reason appears exactly once.
  const ids = phases.flatMap((p) => p.reasons.map((r) => r.id))
  assert.equal(ids.length, failureReasons.length)
  assert.equal(new Set(ids).size, failureReasons.length)
  const idsIn = (label) => phases.find((p) => p.label === label).reasons.map((r) => r.id)
  assert.deepEqual(idsIn('Weeks 1–6'), ['uncycled', 'tap-water', 'tiny-tank', 'acclimation'])
  assert.deepEqual(idsIn('Months 2–3'), ['overstocking', 'overfeeding', 'wrong-fish', 'disease'])
  assert.deepEqual(idsIn('Months 4–6'), ['no-routine', 'over-cleaning', 'quitting'])
  assert.deepEqual(idsIn('Any time'), ['equipment'])
  // A reason sits under a stage it is rated "most likely" in, and says so when it peaks twice.
  for (const phase of phases.filter((p) => p.id !== 'any-time')) {
    for (const reason of phase.reasons) assert.equal(reason.windows[phase.id], 2, `${reason.id} in ${phase.label}`)
  }
  const wrongFish = phases.flatMap((p) => p.reasons).find((r) => r.id === 'wrong-fish')
  assert.deepEqual(wrongFish.also.map((w) => w.label), ['Months 4–6'])
  // The reason with no "most likely" stage is the only one under "Any time".
  assert.ok(failureReasons.find((r) => r.id === 'equipment' && Object.values(r.windows).every((l) => l < 2)))
})

test('beginner fish: photos exist and the numbers match the Top 5 care guide', () => {
  assert.equal(beginnerFish.length, 5)
  for (const fish of [...beginnerFish, notForBeginners]) {
    assert.ok(fileExists(fish.image), `missing image ${fish.image}`)
    assert.ok(fish.alt.length > 10)
  }
  const careGuide = getPostBySlug('top-5-beginner-fish-care-guide').content
  assert.match(careGuide, /Tank size:\*\* 5 gallons minimum, 10 gallons preferred/) // betta
  assert.equal(beginnerFish.find((f) => f.id === 'betta').minTank.startsWith('5 gallons'), true)
  assert.ok(careGuide.includes('64-75°F') && beginnerFish.find((f) => f.id === 'zebra-danio').temperature.f === '64–75°F')
})

test('evidence section is honest: a sourced study, claims labelled anecdotal, no invented statistics', () => {
  assert.ok(evidence.checked)
  assert.ok(evidence.anecdotalClaims.length >= 2)
  for (const study of evidence.studies) {
    assert.match(study.url, /^https:\/\//)
    assert.ok(study.citation.includes('(20') && study.summary && study.takeaway)
  }
})

// ---------------------------------------------------------------------------
// Content helpers
// ---------------------------------------------------------------------------

test('splitWidgets separates text and widget lines, in order', () => {
  const content = 'Intro\n\n!widget[quiz]\n\nMiddle\n!widget[chart-1]\nEnd'
  assert.deepEqual(splitWidgets(content), [
    { type: 'markdown', text: 'Intro\n' },
    { type: 'widget', name: 'quiz' },
    { type: 'markdown', text: '\nMiddle' },
    { type: 'widget', name: 'chart-1' },
    { type: 'markdown', text: 'End' },
  ])
  assert.deepEqual(widgetNamesIn(content), ['quiz', 'chart-1'])
})

test('splitWidgets leaves ordinary content alone, so existing posts render as before', () => {
  assert.deepEqual(splitWidgets('Just text\n\n## Heading'), [{ type: 'markdown', text: 'Just text\n\n## Heading' }])
  assert.deepEqual(splitWidgets(''), [])
  assert.deepEqual(splitWidgets(undefined), [])
  // Lookalikes are text, not widgets
  assert.equal(splitWidgets('!widget[Bad Name]').every((s) => s.type === 'markdown'), true)
  assert.equal(splitWidgets('see !widget[quiz] inline').every((s) => s.type === 'markdown'), true)
  assert.equal(splitWidgets('![image](/x.png)').every((s) => s.type === 'markdown'), true)
})

test('heading ids are readable, strip markdown, and stay unique within a post', () => {
  assert.equal(slugifyHeading('Why beginners fail, and how to fix each reason'), 'why-beginners-fail-and-how-to-fix-each-reason')
  assert.equal(slugifyHeading('Fish & **Feeding** [guide](/x)'), 'fish-and-feeding-guide')
  assert.equal(slugifyHeading('???'), 'section')
  const slug = createSlugger()
  assert.deepEqual([slug('Tips'), slug('Tips'), slug('Tips')], ['tips', 'tips-2', 'tips-3'])
  const headings = extractHeadings('## One\ntext\n### Sub\n## One\n## Two')
  assert.deepEqual(headings, [
    { id: 'one', text: 'One' },
    { id: 'one-2', text: 'One' },
    { id: 'two', text: 'Two' },
  ])
})

test('every existing post still has unique heading ids', () => {
  for (const post of posts) {
    const ids = extractHeadings(post.content).map((h) => h.id)
    assert.equal(new Set(ids).size, ids.length, post.slug)
  }
})

// ---------------------------------------------------------------------------
// The article
// ---------------------------------------------------------------------------

const post = getPostBySlug('how-to-succeed-in-fish-keeping')

test('the article exists with the right title and metadata', () => {
  assert.ok(post)
  assert.equal(post.title, 'How to Succeed in Fish Keeping')
  assert.equal(post.author, 'Easy Aquatix Team')
  assert.equal(post.category, 'Getting Started')
  assert.match(post.date, /^\d{4}-\d{2}-\d{2}$/)
  assert.ok(fileExists(post.image), 'hero image exists')
  assert.ok(post.excerpt.length > 80 && post.excerpt.length < 300)
  assert.equal(new Set(posts.map((p) => p.id)).size, posts.length, 'post ids are unique')
  assert.equal(new Set(posts.map((p) => p.slug)).size, posts.length, 'post slugs are unique')
})

test('the "Is fish keeping for me?" quiz is the very first thing in the article', () => {
  const [first] = splitWidgets(post.content)
  assert.deepEqual(first, { type: 'widget', name: 'fishkeeping-quiz' })
})

test('every widget the article uses is registered, and every registered widget is wired up', () => {
  const used = widgetNamesIn(post.content)
  for (const name of used) assert.ok(blogWidgetNames.includes(name), `unknown widget ${name}`)
  for (const name of ['fishkeeping-quiz', 'key-rules', 'beginner-evidence', 'failure-chart', 'success-plan', 'beginner-fish', 'video-links']) {
    assert.ok(used.includes(name), `article does not use ${name}`)
  }
  const registry = readFileSync(`${root}src/components/blog/index.js`, 'utf8')
  for (const name of blogWidgetNames) {
    assert.ok(registry.includes(`'${name}':`) || registry.includes(`${name}:`), `${name} is not in the component registry`)
  }
})

test('every image in the article exists, with descriptive alt text', () => {
  const images = [...post.content.matchAll(/^!\[([^\]]*)\]\(([^)\s]+)\)$/gm)]
  assert.ok(images.length >= 4, 'the article should be visual')
  for (const [, alt, src] of images) {
    assert.ok(fileExists(src), `missing ${src}`)
    assert.ok(alt.length > 15, `alt text too short for ${src}`)
  }
})

test('every internal link in the article goes somewhere real', () => {
  // Links only: the (?<!!) skips images, which are checked separately.
  const links = [...post.content.matchAll(/(?<!!)\[[^\]]*\]\((\/[^)\s]*|#[^)\s]*)\)/g)].map((m) => m[1])
  assert.ok(links.length >= 6)
  const knownPaths = new Set(['/downloads', '/blog', '/tools', '/hardware', '/care-guides'])
  for (const link of links) {
    if (link.startsWith('#')) {
      assert.equal(link, '#is-fish-keeping-for-me', `unexpected anchor ${link}`)
    } else if (link.startsWith('/blog/')) {
      assert.ok(getPostBySlug(link.slice('/blog/'.length)), `missing post ${link}`)
    } else if (link.startsWith('/product/')) {
      assert.ok(products.some((p) => `/product/${p.slug}` === link), `missing product ${link}`)
    } else {
      assert.ok(knownPaths.has(link), `unknown path ${link}`)
    }
  }
})

test('the study is described the way its abstract describes it, and the figures are called anecdotal', () => {
  const study = evidence.studies[0]
  for (const text of [study.summary, post.content]) {
    assert.doesNotMatch(text, /questionnaire|surveyed aquarists/i, 'the paper used shop inspections and forum records, not a survey of aquarists')
  }
  assert.match(study.summary, /12 aquarium retailers/)
  assert.match(study.summary, /three internet forums/)
  assert.match(post.content, /12 Spanish aquarium shops/)
  assert.match(study.url, /pubmed\.ncbi\.nlm\.nih\.gov\/30628582/)
  assert.match(study.citation, /132\(2\): 157–162/)
  // The "how many beginners fail?" panel is what labels the quoted figures anecdotal and unverified;
  // the article text around it must not claim anything stronger or say we searched and found nothing.
  assert.match(post.content, /!widget\[beginner-evidence\]/)
  const panel = readFileSync(`${root}src/components/blog/EvidenceCheck.jsx`, 'utf8')
  assert.match(panel, /anecdotal/i)
  assert.doesNotMatch(post.content, /no reliable number|could not find one|went looking/i)
})

test('the opening of "The honest truth about beginner failure" is the author-approved wording', () => {
  const heading = '## The honest truth about beginner failure\n\n'
  const start = post.content.indexOf(heading) + heading.length
  const opening = post.content.slice(start, post.content.indexOf('\n', start))
  assert.equal(
    opening,
    'You may hear that most new fish keepers give up within the first year or two. Treat these statements as a sign that beginners struggle and fail. This does not have to be you if you educate yourself and practice what you learn.',
  )
  // Hearsay is framed as hearsay: no percentage is stated as fact anywhere in this section.
  assert.doesNotMatch(opening, /\d+\s*%/)
})

test('the honest-truth section says each thing once: the opening makes the point, the panel labels and promises', () => {
  const panel = readFileSync(`${root}src/components/blog/EvidenceCheck.jsx`, 'utf8').replace(/\s+/g, ' ')
  // The promise to update lives in the panel only, not again in the article text around it.
  assert.match(panel, /We will update this section if a study with real numbers is published/)
  assert.doesNotMatch(post.content, /We will add real figures|if a study measures them/i)
  // The panel does not repeat the opening's claim or its "treat it as a sign" advice.
  assert.doesNotMatch(panel, /give up within/i)
  assert.doesNotMatch(panel, /sign that beginners struggle/i)
  assert.match(panel, /anecdotal/i)
})

test('five habits: numbers match the rest of the guide', () => {
  assert.equal(keyRules.length, 5)
  assert.equal(new Set(keyRules.map((r) => r.id)).size, 5)
  const text = keyRules.map((r) => r.text).join(' ')
  for (const fact of ['4–6 weeks', '20 gallons (76 L)', '3–4 weeks', '15–25%', '30 minutes']) {
    assert.ok(text.includes(fact), `habits should mention ${fact}`)
  }
  for (const rule of keyRules) assert.ok(rule.title && rule.text && rule.icon, rule.id)
})

test('quiz result advice links to the guides it mentions, and every link goes to a real post', () => {
  const linked = questions.filter((q) => q.readMore)
  assert.ok(linked.length >= 6, `only ${linked.length} questions link to a guide`)
  for (const q of linked) {
    assert.match(q.readMore.to, /^\/blog\//)
    assert.ok(getPostBySlug(q.readMore.to.replace('/blog/', '')), `${q.id} links to a missing post ${q.readMore.to}`)
    assert.ok(q.readMore.label.length > 5)
  }
  // The link reaches the result page through scoring.
  const budget = scoreQuiz({ ...answersWith(3), budget: labelIndex('budget', 'Money is very tight, and I could not cover a surprise cost') })
  assert.equal(budget.workOn.find((r) => r.id === 'budget').readMore.to, '/blog/inexpensive-aquarium-hardware-beginners')
})

test('the quiz label and the article agree on how long the quiz takes', () => {
  const component = readFileSync(`${root}src/components/blog/FishkeepingQuiz.jsx`, 'utf8')
  const label = component.match(/(\w+)-minute self-check/i)
  assert.ok(label, 'the quiz should say how long it takes')
  assert.equal(label[1].toLowerCase(), 'one')
  assert.match(post.excerpt, /one-minute quiz/i)
  assert.match(post.content, /takes about a minute/i)
  assert.doesNotMatch(post.excerpt + post.content, /two[- ]minute quiz|quiz[^.]{0,40}two minutes/i)
})

test('the article does not state unsourced "X% of beginners quit/fail" statistics', () => {
  // The evidence widget deliberately shows these claims as unverified; the article text must not assert them.
  assert.ok(!/\d+\s?%\s+(of\s+)?(new|beginners|people|hobbyists|fish\s?keepers|aquarists)/i.test(post.content))
  assert.ok(!/(quit|fail|die|dead)[^.]{0,40}\d+\s?%/i.test(post.content))
  assert.ok(!/\bstudies (show|prove)\b/i.test(post.content))
})

test('the article has a table of contents worth showing', () => {
  const headings = extractHeadings(post.content)
  assert.ok(headings.length >= 6 && headings.length <= 14, `headings: ${headings.length}`)
})

test('quiz advice names sections that really exist in the article', () => {
  const headings = extractHeadings(post.content).map((h) => h.text)
  const everyNextStep = Object.values(verdicts).flatMap((v) => [...v.nextSteps, ...(v.whenNothingFlagged?.nextSteps ?? [])])
  for (const step of everyNextStep) {
    for (const [, quoted] of step.matchAll(/"([^"]+)"/g)) {
      assert.ok(headings.includes(quoted), `"${quoted}" is not a heading in the article`)
    }
  }
})
