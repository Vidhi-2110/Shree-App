import Card from '@/components/ui/Card'
import Facts from '@/features/users/components/Facts'
import { words } from '@/lib/adapt'
import { dateTime, num } from '@/lib/format'

const usd = (v) => (v == null ? '—' : `$${Number(v).toFixed(4)}`)
const when = (v) => (v ? dateTime(v) : '—')

// The two facts cards: Account (name, market, terms...) and Activity and plan (messages, live pass, AI cost...).
export default function AccountCards({ user: u }) {
  const plan = u.passLive ? `${u.plan} until ${when(u.passUntil)}${u.passSource === 'complimentary' ? ' (complimentary)' : ''}` : u.plan
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Account">
        <Facts rows={[
          ['Name', u.name], ['Gender', u.gender], ['Signed up', when(u.signedUp)], ['Set up', u.setUp ? 'yes' : 'no'],
          ['Market', `${words(u.market)}${u.country ? ` · phone in ${u.country}` : ''}`], ['Came back after deleting', u.cameBack ? 'yes' : 'no'],
          ['Terms', u.terms ? `${u.terms} · accepted ${when(u.termsAt)}` : '—'], ['Privacy notice', u.privacy ?? '—'],
          ['18+ confirmed', when(u.ageConfirmed)], ['ID', u.id],
        ]} />
      </Card>
      <Card title="Activity and plan">
        <Facts rows={[
          ['Messages', num(u.messages)], ['Last active', when(u.lastActive)], ['Group', words(u.activity)], ['Reports filed', u.reports],
          ['Plan', plan],
          ['Messages used on this pass', u.messagesUsed == null ? '—' : `${num(u.messagesUsed)}${u.messageLimit ? ` of ${num(u.messageLimit)}` : ' (no cap)'}`],
          ['Passes bought', `${u.purchases} · ${u.paid} paid`],
          ['AI cost', `${usd(u.cost30d)} in 30 days · ${usd(u.costAll)} all time`],
          ['Per message', usd(u.perMessage)], ['Cache hit rate', u.cacheHitRate == null ? '—' : `${u.cacheHitRate}%`],
        ]} />
      </Card>
    </div>
  )
}
