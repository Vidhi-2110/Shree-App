// Mock only: settings, answered from the shared in-memory database. Each card saves on its own, with a reason.
import { db, me, stamp } from '@/lib/mock/db'
import { addAudit, diff } from '@/lib/mock/audit'

const awsBudgetValue = () => ({ production: db.awsBudgets.production.monthly, staging: db.awsBudgets.staging.monthly, alertPct: db.awsBudgets.production.alertPct })

export function getSettings() {
  const st = db.settings
  st.cards.awsBudget.value = awsBudgetValue() // the AWS Cost screen shares this budget
  if (st.terms.emailJob) {
    const j = st.terms.emailJob // 1,500 a day: the first batch goes out at once
    j.sent = Math.min(j.total, 1500 * (1 + Math.floor((Date.now() - Date.parse(j.startedAt)) / 864e5)))
  }
  return st
}

const whole = (v, min, max, name) => {
  const n = Number(v)
  if (!Number.isInteger(n) || n < min || n > max) throw new Error(`${name} must be a whole number from ${min} to ${max}.`)
  return n
}
const ver = (v, name) => { if (!/^\d+(\.\d+){1,2}$/.test(v.trim())) throw new Error(`${name} must look like 1.2.0.`); return v.trim() }
const cmp = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) { const d = (x[i] ?? 0) - (y[i] ?? 0); if (d) return d } return 0 }
const link = (v, name) => { if (v && !v.trim().startsWith('https://')) throw new Error(`${name} must start with https://`); return (v ?? '').trim() }

// One checker per card: returns the cleaned value or throws a sentence the screen shows.
const checks = {
  appVersion: (v) => {
    const out = {}
    for (const [k, label] of [['android', 'Android'], ['ios', 'iPhone']]) {
      const newest = ver(v[k].newest, `${label} newest version`), oldest = ver(v[k].oldest, `${label} oldest allowed`)
      if (cmp(oldest, newest) > 0) throw new Error(`${label}: the oldest allowed version can't be newer than the newest.`)
      out[k] = { newest, oldest, storeLink: link(v[k].storeLink, `${label} store link`) }
    }
    return out
  },
  features: (v) => ({ reportMessage: !!v.reportMessage, voiceInput: !!v.voiceInput }),
  maintenance: (v) => ({ on: !!v.on }),
  shareText: (v) => {
    if (!v.text.includes('{link}')) throw new Error('The share text must contain {link}; it becomes the store link.')
    return { text: v.text.trim() }
  },
  supportEmail: (v) => {
    const email = v.email.trim()
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('That is not an email address.')
    return { email }
  },
  shreeProfile: (v) => {
    if (!v.name.trim()) throw new Error('Shree needs a name.')
    return { ...v, name: v.name.trim(), label: v.label.trim(), about: v.about.trim(), hometown: v.hometown.trim() }
  },
  messagesPerMinute: (v) => ({ value: whole(v.value, 1, 120, 'Messages per minute') }),
  replyWait: (v) => ({ ms: whole(v.ms, 400, 10000, 'Reply wait') }),
  longestWait: (v, cards) => {
    const ms = whole(v.ms, 1000, 30000, 'Longest wait')
    if (ms < cards.replyWait.value.ms) throw new Error("The longest wait can't be shorter than the reply wait.")
    return { ms }
  },
  payments: (v) => ({ razorpayOnAndroid: !!v.razorpayOnAndroid }),
  awsBudget: (v) => ({
    production: whole(v.production, 1, 100000, 'Production budget'), staging: whole(v.staging, 1, 100000, 'Staging budget'),
    alertPct: whole(v.alertPct, 1, 100, 'Alert level'),
  }),
}

export function saveSetting(key, value, reason) {
  if (!reason || reason.trim().length < 5 || reason.trim().length > 500) throw new Error('A reason of 5 to 500 characters is required.')
  const st = db.settings
  const clean = checks[key](value, st.cards)
  if (key === 'awsBudget') st.cards.awsBudget.value = awsBudgetValue()
  const was = st.cards[key].value
  if (key === 'awsBudget') {
    db.awsBudgets.production = { monthly: clean.production, alertPct: clean.alertPct }
    db.awsBudgets.staging = { monthly: clean.staging, alertPct: clean.alertPct }
  }
  st.cards[key] = { by: me(), at: stamp(), value: clean }
  addAudit('change-setting', { type: 'setting', id: key }, {
    changes: diff(was, clean).map((c) => (['value', 'ms'].includes(c.field) ? { ...c, field: key.replace(/([A-Z])/g, ' $1').toLowerCase() } : c)), reason,
  })
  return st.cards[key]
}

export function publishTerms({ terms, privacy, reason, emailUsers }) {
  if (!reason || reason.trim().length < 5) throw new Error('A reason of at least 5 characters is required.')
  if (!terms.trim() || !privacy.trim()) throw new Error('Both texts are needed.')
  const t = db.settings.terms
  const day = stamp().slice(0, 10)
  const n = t.history.filter((h) => h.version.startsWith(day)).length + (t.current.version.startsWith(day) ? 1 : 0)
  t.history.unshift(t.current)
  const oldVersion = t.current.version
  t.current = { version: n ? `${day}-${n + 1}` : day, publishedBy: me(), at: stamp(), terms, privacy, reason: reason.trim() }
  t.emailJob = emailUsers ? { version: t.current.version, total: db.users.length * 330, sent: 1500, startedAt: new Date().toISOString() } : null
  addAudit('publish-terms', { type: 'terms', id: t.current.version }, { changes: [{ field: 'version', before: oldVersion, after: t.current.version }], reason })
  return t
}
