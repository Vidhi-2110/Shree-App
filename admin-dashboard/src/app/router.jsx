import { Routes, Route, Navigate } from 'react-router'
import ProtectedRoute from '@/routes/ProtectedRoute'
import RoleGuard from '@/routes/RoleGuard'
import DashboardLayout from '@/components/layout/DashboardLayout'
import { LoginPage } from '@/features/auth'
import { navigation } from '@/config/navigation'

// /login on its own (no sidebar); everything else inside the layout, behind sign-in, and each page behind its role check.
export default function AppRouter() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          {navigation.flatMap((item) => {
            const { path, component: Page, detail, param } = item
            const element = <RoleGuard item={item}><Page /></RoleGuard>
            // `param` (such as ':id?') is an optional part of the same page's address, so the page stays mounted.
            const routes = [path === '/'
              ? <Route key={path} index element={element} />
              : <Route key={path} path={param ? `${path.slice(1)}/${param}` : path.slice(1)} element={element} />]
            // Each `detail` (and a `detail` inside it, like an Edit page under User details) is one more route below.
            let base = path.slice(1)
            for (let d = detail; d; d = d.detail) {
              const Detail = d.component
              base = `${base}/${d.path}`
              routes.push(<Route key={base} path={base} element={<RoleGuard item={item}><Detail /></RoleGuard>} />)
            }
            return routes
          })}
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
