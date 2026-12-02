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
          {menu.flatMap((item) => {
            const { path, component: Page, detail } = item
            const element = <RequireRole item={item}><Page /></RequireRole>
            const routes = [path === '/'
              ? <Route key={path} index element={element} />
              : <Route key={path} path={path.slice(1)} element={element} />]
            // optional detail page, e.g. /users/:id
            if (detail) {
              const Detail = detail.component
              routes.push(<Route key={path + detail.path} path={`${path.slice(1)}/${detail.path}`}
                element={<RequireRole item={item}><Detail /></RequireRole>} />)
            }
            return routes
          })}
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
