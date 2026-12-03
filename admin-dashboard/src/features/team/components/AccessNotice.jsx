// After an invite or a reset: the server's sentence and, only when the email didn't go out, the temporary password to
// give them privately. It is never shown again, and it stays only in this page's memory until you hide it.
export default function AccessNotice({ access, onHide }) {
  const { member, temporaryPassword, message } = access
  return (
    <div role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <p>{message}</p>
      {temporaryPassword && (
        <p className="mt-2">
          Temporary password for {member.name} ({member.email}):{' '}
          <span className="select-all rounded bg-white px-2 py-0.5 font-mono text-sm">{temporaryPassword}</span>
        </p>
      )}
      <button className="mt-2 text-xs underline" onClick={onHide}>Hide</button>
    </div>
  )
}
