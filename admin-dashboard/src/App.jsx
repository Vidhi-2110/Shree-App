import { Routes, Route, Navigate } from 'react-router'
import ProtectedRoute from './routes/ProtectedRoute.jsx'
import RequireRole from './routes/RequireRole.jsx'
import DashboardLayout from './layouts/DashboardLayout.jsx'
import Login from './pages/Login.jsx'
import { menu } from './config/menu.js'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          {menu.map(({ path, component: Page, roles }) => {
            const element = <RequireRole roles={roles}><Page /></RequireRole>
            return path === '/'
              ? <Route key={path} index element={element} />
              : <Route key={path} path={path.slice(1)} element={element} />
          })}
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
