// Shown only on a test server without email: the one-time invite or reset link.
export default function InviteLinkNotice({ link, onHide }) {
  return (
    <div role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <p>Test server without email. The one-time link for {link.name} (48 hours):</p>
      <p className="mt-1 break-all font-mono text-xs">{window.location.origin}/login?token={link.token}</p>
      <button className="mt-1 text-xs underline" onClick={onHide}>Hide</button>
    </div>
  )
}
