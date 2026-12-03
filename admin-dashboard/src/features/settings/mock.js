// Mock only: settings, answered from the shared in-memory database, with the server's keys, value shapes and rules.
import { db, me, myRole, stamp } from '@/lib/mock/db'
import { addAudit, diff } from '@/lib/mock/audit'

const awsBudgetValue = () => ({
  production_usd: db.awsBudgets.production.monthly, staging_usd: db.awsBudgets.staging.monthly, alert_percent: db.awsBudgets.production.alertPct,
})

export function getSettings() {
  const st = db.settings
  st.cards.aws_budget.value = awsBudgetValue() // the AWS Cost screen shares this budget
  const n = st.terms.notice
  if (n && !n.done) { // 1,500 a day: the first batch goes out at once
    n.sent = Math.min(n.total, 1500 * (1 + Math.floor((Date.now() - Date.parse(n.startedAt)) / 864e5)))
    n.done = n.sent === n.total
  }
  return st
}

const whole = (v, min, max, name) => {
  const n = Number(v)
  if (!Number.isInteger(n) || n < min || n > max) throw new Error(`${name} must be a whole number from ${min} to ${max}.`)
  return n
}
const ver = (v, name) => { if (!/^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(v.trim())) throw new Error(`${name} must look like 1.2.0.`); return v.trim() }
const cmp = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) { const d = x[i] - y[i]; if (d) return d } return 0 }
const link = (v, name) => { if (v && !v.trim().startsWith('https://')) throw new Error(`${name} must start with https://`); return v?.trim() || null }

// One checker per card: returns the cleaned value or throws a sentence the screen shows.
const checks = {
  app_version: (v) => {
    const out = {}
    for (const [k, label] of [['android', 'Android'], ['ios', 'iPhone']]) {
      const latest = ver(v[k].latest_version, `${label} newest version`), min = ver(v[k].min_version, `${label} oldest allowed`)
      if (cmp(min, latest) > 0) throw new Error(`${label}: the oldest allowed version can't be newer than the newest.`)
      out[k] = { latest_version: latest, min_version: min, store_url: link(v[k].store_url, `${label} store link`) }
    }
    return out
  },
  features: (v) => ({ report_message: !!v.report_message, voice_input: !!v.voice_input }),
  maintenance: (v) => ({ on: !!v.on }),
  share: (v) => {
    if (!v.message.includes('{link}')) throw new Error('The share text must contain {link}; it becomes the store link.')
    return { message: v.message.trim() }
  },
  support_email: (v) => {
    const email = (v ?? '').trim()
    if (email && !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(email)) throw new Error('That is not an email address.')
    return email || null
  },
  companion: (v) => {
    if (!v.name.trim() || !v.label.trim() || !v.about.trim()) throw new Error('Shree needs a name, a label and an about line.')
    return { ...v, name: v.name.trim(), label: v.label.trim(), about: v.about.trim(), hometown: v.hometown?.trim() || null }
  },
  messages_per_minute: (v) => whole(v, 1, 120, 'Messages per minute'),
  reply_wait_ms: (v, cards) => {
    const ms = whole(v, 500, 10000, 'Reply wait')
    if (ms > cards.reply_wait_cap_ms.value) throw new Error("The reply wait can't be longer than the longest wait.")
    return ms
  },
  reply_wait_cap_ms: (v, cards) => {
    const ms = whole(v, 1000, 30000, 'Longest wait')
    if (ms < cards.reply_wait_ms.value) throw new Error("The longest wait can't be shorter than the reply wait.")
    return ms
  },
  payments: (v) => ({ razorpay_on_android: !!v.razorpay_on_android }),
  aws_budget: (v) => ({
    production_usd: whole(v.production_usd, 1, 100000, 'Production budget'), staging_usd: whole(v.staging_usd, 1, 100000, 'Staging budget'),
    alert_percent: whole(v.alert_percent, 1, 100, 'Alert level'),
  }),
}

export function saveSetting(key, value, reason) {
  if (!reason || reason.trim().length < 5 || reason.trim().length > 500) throw new Error('A reason of 5 to 500 characters is required.')
  const st = db.settings
  const clean = checks[key](value, st.cards)
  if (key === 'aws_budget') st.cards.aws_budget.value = awsBudgetValue()
  const was = st.cards[key].value
  if (key === 'aws_budget') {
    db.awsBudgets.production = { monthly: clean.production_usd, alertPct: clean.alert_percent }
    db.awsBudgets.staging = { monthly: clean.staging_usd, alertPct: clean.alert_percent }
  }
  st.cards[key] = { ...st.cards[key], by: me(), at: stamp(), value: clean }
  addAudit('setting.change', { type: 'setting', id: key }, { changes: diff({ value: was }, { value: clean }), reason })
  return st.cards[key]
}

// Owners only. A published version is never changed; emailing everyone needs a summary of what changed.
export function publishTerms({ terms, privacy, reason, emailUsers, summary }) {
  if (myRole() !== 'owner') throw new Error('Only an owner can publish the Terms and Privacy.')
  if (!reason || reason.trim().length < 5) throw new Error('A reason of at least 5 characters is required.')
  if (!terms.trim() || !privacy.trim()) throw new Error('Both texts are needed.')
  if (emailUsers && !summary?.trim()) throw new Error('Say what changed: it goes in the email.')
  const t = db.settings.terms
  if (terms.trim() === t.current.terms.trim() && privacy.trim() === t.current.privacy.trim()) throw new Error('Nothing changed: edit the Terms or the Privacy Policy first.')
  const day = stamp().slice(0, 10)
  const n = [t.current, ...t.history].filter((h) => h.version.startsWith(day)).length
  t.history.unshift({ version: t.current.version, publishedBy: t.current.publishedBy, at: t.current.at })
  const oldVersion = t.current.version
  t.current = { version: n ? `${day}-${n + 1}` : day, publishedBy: me(), at: stamp(), terms: terms.trim(), privacy: privacy.trim() }
  t.notice = emailUsers ? { summary: summary.trim(), total: db.users.length * 330, sent: 1500, failed: 0, skipped: 0, done: false, startedAt: new Date().toISOString() } : null
  addAudit('legal.publish', { type: 'legal', id: t.current.version }, { changes: [{ field: 'version', before: oldVersion, after: t.current.version }], reason })
  return t
}

// The server checks and cleans the picture and answers its new path; the mock keeps the picture itself.
export const uploadPicture = (dataUrl) => dataUrl
