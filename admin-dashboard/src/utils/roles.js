// An item without `roles` is open to every signed-in user. Comparison ignores case.
export function canAccess(user, item) {
  if (!item.roles?.length) return true
  const role = user?.role?.toLowerCase()
  return !!role && item.roles.some((r) => r.toLowerCase() === role)
}
