// Counters that keep the assistant affordable: how much was spent, and how much one visitor
// used today. They live in a small D1 database because its updates are atomic, so two
// messages at the same moment cannot both slip under a limit. Only counts are stored.

const TABLE = 'CREATE TABLE IF NOT EXISTS support_counters (key TEXT PRIMARY KEY, value INTEGER NOT NULL, expires INTEGER NOT NULL)'
const DAY_MS = 24 * 60 * 60 * 1000

export const VISITOR_LIMITS = { chatsPerDay: 6, messagesPerDay: 50 }

const dayOf = (now) => new Date(now).toISOString().slice(0, 10)

export class Limits {
  /** `monthlyCap` is in millionths of a dollar. One day may use a quarter of it. */
  constructor(db, { monthlyCap, now = Date.now() }) {
    this.db = db
    this.now = now
    this.day = dayOf(now)
    this.monthlyCap = monthlyCap
    this.dailyCap = Math.ceil(monthlyCap / 4)
  }

  async prepare() {
    await this.db.prepare(TABLE).run()
  }

  /** Adds to a counter only if it stays within `max`. Says whether it did. */
  async add(key, amount, max, keepDays) {
    const row = await this.db
      .prepare(
        `INSERT INTO support_counters (key, value, expires) SELECT ?1, ?2, ?3 WHERE ?2 <= ?4
         ON CONFLICT(key) DO UPDATE SET value = value + ?2 WHERE value + ?2 <= ?4
         RETURNING value`
      )
      .bind(key, amount, this.now + keepDays * DAY_MS, max)
      .first()
    return row !== null
  }

  async correct(key, difference) {
    await this.db
      .prepare('UPDATE support_counters SET value = MAX(0, value + ?2) WHERE key = ?1')
      .bind(key, difference)
      .run()
  }

  get spendKeys() {
    return { month: `spend:${this.day.slice(0, 7)}`, day: `spend:${this.day}` }
  }

  /** Sets money aside before a call to the AI. False when the month's or day's cap is used up. */
  async reserve(amount) {
    const { month, day } = this.spendKeys
    if (!(await this.add(month, amount, this.monthlyCap, 62))) return false
    if (await this.add(day, amount, this.dailyCap, 3)) return true
    await this.correct(month, -amount)
    return false
  }

  /** Replaces what was set aside with what the call really cost. */
  async settle(reserved, actual) {
    const { month, day } = this.spendKeys
    await this.correct(month, actual - reserved)
    await this.correct(day, actual - reserved)
  }

  /** True while there is money left for at least one more answer. */
  async hasBudget(needed) {
    const { month, day } = this.spendKeys
    const { results } = await this.db
      .prepare('SELECT key, value FROM support_counters WHERE key IN (?1, ?2)')
      .bind(month, day)
      .all()
    const used = Object.fromEntries(results.map((row) => [row.key, row.value]))
    return (used[month] ?? 0) + needed <= this.monthlyCap && (used[day] ?? 0) + needed <= this.dailyCap
  }

  async startChat(visitor) {
    await this.db.prepare('DELETE FROM support_counters WHERE expires < ?1').bind(this.now).run()
    return this.add(`chats:${this.day}:${visitor}`, 1, VISITOR_LIMITS.chatsPerDay, 2)
  }

  async countMessage(visitor) {
    return this.add(`messages:${this.day}:${visitor}`, 1, VISITOR_LIMITS.messagesPerDay, 2)
  }
}
