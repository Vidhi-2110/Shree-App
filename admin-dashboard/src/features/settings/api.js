import api, { call, USE_MOCK } from '@/lib/api'
import * as mock from '@/features/settings/mock'

// Settings: view to read; Settings: change to save a card, each with a reason, and the app uses it at once. The values
// are the server's own shapes (keys such as app_version, reply_wait_ms). Terms and Privacy: only an owner publishes.
// getSettings -> { cards: { key: { title, about, by, at, value } }, terms: { current, history, notice, accounts } }
const toCard = (s) => ({ title: s.title, about: s.about, by: s.updated_by ?? 'setup', at: s.updated_at, value: s.value })
const toTerms = (l) => ({
  current: { version: l.version, terms: l.terms, privacy: l.privacy, publishedBy: l.published_by ?? 'setup', at: l.published_at },
  history: l.history.map((h) => ({ version: h.version, publishedBy: h.published_by ?? 'setup', at: h.published_at })),
  notice: l.notice && {
    summary: l.notice.summary, total: l.notice.recipients, sent: l.notice.sent, failed: l.notice.failed, skipped: l.notice.skipped,
    done: l.notice.finished_at != null,
  },
  accounts: l.accounts,
})

export async function getSettings() {
  if (USE_MOCK) return call(() => mock.getSettings())
  const [settings, legal] = await Promise.all([call(null, () => api.get('/settings')), call(null, () => api.get('/legal'))])
  return { cards: Object.fromEntries(settings.items.map((s) => [s.key, toCard(s)])), terms: toTerms(legal) }
}
// key: a card in getSettings().cards. value: that card's whole new value. reason: 5 to 500 characters.
export const saveSetting = (key, value, reason) => call(() => mock.saveSetting(key, value, reason),
  () => api.patch(`/settings/${key}`, { value, reason: reason.trim() }), toCard)
// data = { terms, privacy, reason, emailUsers, summary (what changed; needed when emailing) }. Owners only.
export const publishTerms = (data) => call(() => mock.publishTerms(data), () => api.post('/legal', {
  terms: data.terms, privacy: data.privacy, reason: data.reason.trim(), email_users: data.emailUsers,
  summary: data.emailUsers ? data.summary.trim() : null,
}), toTerms)
// A picture for Shree's profile: use = 'avatar' | 'photo', file = a checked File. Answers the path to save in the card.
export async function uploadPicture(use, file) {
  const dataUrl = await new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result)
    r.onerror = () => reject(new Error('That file could not be read.'))
    r.readAsDataURL(file)
  })
  return call(() => mock.uploadPicture(dataUrl), () => api.post('/settings/pictures', { use, image_base64: dataUrl.split(',')[1] }), (d) => d.path)
}
// Where to show a saved picture from: an uploaded one (/assets/...) through the admin API, so the preview never
// depends on the app API's public address.
export const pictureSrc = (value) => (value?.startsWith('/assets/') ? `${api.defaults.baseURL}/settings/pictures/${value.slice(8)}` : value || null)
