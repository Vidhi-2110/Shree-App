import api, { call } from '@/lib/api'
import * as mock from '@/features/settings/mock'

// Every card saves on its own, with a reason, and reaches the app at once. Admin only (the backend must check).
// getSettings -> { account: { profile }, cards: { key: { by, at, value } }, terms: { current, history, emailJob } }
export const getSettings = () => call(() => mock.getSettings(), () => api.get('/settings'))
// key: a card in getSettings().cards. value: that card's new value. reason: 5 to 500 characters.
export const saveSetting = (key, value, reason) =>
  call(() => mock.saveSetting(key, value, reason), () => api.put(`/settings/${key}`, { value, reason }))
// data = { terms, privacy, reason, emailUsers }. Published versions are never changed afterwards.
export const publishTerms = (data) => call(() => mock.publishTerms(data), () => api.post('/settings/terms', data))
