import Card from '@/components/ui/Card'
import Facts from '@/features/users/components/Facts'
import { dateTime, inr, num } from '@/lib/format'

const usd = (v) => `$${Number(v).toFixed(4)}`
const when = (v) => (v ? dateTime(v) : '—')
const NOW = Date.parse('2026-11-30T18:00:00Z') // the mock's "now"

// The two facts cards: Account (name, market, terms...) and Activity and plan (messages, live pass, AI cost...).
export default function AccountCards({ user: u }) {
  const live = u.planUntil && Date.parse(u.planUntil) > NOW
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Account">
        <Facts rows={[
          ['Name', u.name], ['Gender', u.gender], ['Signed up', when(u.signedUp)], ['Set up', u.setUp ? 'yes' : 'no'],
          ['Market', `${u.market} · phone ${u.phoneCountry}`], ['Came back after deleting', u.cameBack ? 'yes' : 'no'], ['Terms', `${u.terms} · accepted ${when(u.termsAt)}`],
          ['18+ confirmed', when(u.ageConfirmed)], ['ID', u.id],
        ]} />
      </Card>
      <Card title="Activity and plan">
        <Facts rows={[
          ['Messages', num(u.messages)], ['Last active', when(u.lastActive)], ['Group', u.activity], ['Reports filed', u.reports],
          ['Plan', live ? `${u.plan} until ${dateTime(u.planUntil)}` : u.plan],
          ['Messages left today', `${num(u.messagesLeft)} of ${num(u.messagesLimit)}`],
          ['Purchases', `${u.purchases} · ${inr(u.paidTotal)} paid`],
          ['AI cost', `${usd(u.cost30d)} in 30 days · ${usd(u.costAll)} all time`],
          ['Per message', usd(u.perMessage)], ['Cache hit rate', `${u.cacheHitRate}%`],
        ]} />
      </Card>
    </div>
  )
}
