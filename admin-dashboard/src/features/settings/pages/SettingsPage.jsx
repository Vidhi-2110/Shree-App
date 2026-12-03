import QueryBoundary from '@/components/ui/QueryBoundary'
import { useAuth } from '@/context/AuthContext'
import { canChange, isOwner } from '@/lib/permissions'
import { useSettings } from '@/features/settings/hooks/useSettings'
import AppSection from '@/features/settings/components/AppSection'
import ShreeSection from '@/features/settings/components/ShreeSection'
import ChatSection from '@/features/settings/components/ChatSection'
import MoneySection from '@/features/settings/components/MoneySection'
import TermsCard from '@/features/settings/components/TermsCard'

// App-wide settings. Each card saves on its own, with a reason, and reaches the app at once. Terms: owners publish.
export default function SettingsPage() {
  const { user } = useAuth()
  const readOnly = !canChange(user, 'settings') // view only
  const query = useSettings()

  return (
    <QueryBoundary query={query}>
      {(data) => (
        <div className="space-y-8">
          <div role="note" className="rounded-lg border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
            A change reaches the app at once. Turning maintenance on closes every open chat. Each card saves on its own, with a reason.
          </div>
          <AppSection cards={data.cards} readOnly={readOnly} />
          <ShreeSection cards={data.cards} readOnly={readOnly} />
          <ChatSection cards={data.cards} readOnly={readOnly} />
          <MoneySection cards={data.cards} readOnly={readOnly} />
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Terms and Privacy</h2>
            <div className="grid gap-4 lg:grid-cols-2"><TermsCard key={data.terms.current.version} terms={data.terms} canPublish={isOwner(user)} /></div>
          </section>
          <p className="text-xs text-slate-500">Not here: the reply model is per plan (Plans &amp; Passes); the fallback and memory models are server settings.</p>
        </div>
      )}
    </QueryBoundary>
  )
}
