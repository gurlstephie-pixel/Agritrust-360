// Agritrust 360/src/components/layout/PageWrapper.jsx
import { Outlet } from 'react-router-dom'
import Sidebar from './sidebar.jsx'
import Topbar from './topbar.jsx'

/**
 * Shell layout: fixed sidebar + flex main column.
 * page-content has IDENTICAL padding on every route so the frame
 * never shifts when navigating between pages.
 */
export default function PageWrapper() {
  return (
    <div
      style={{
        display: 'flex',
        minHeight: '100vh',
        width: '100%',
      }}
    >
      <Sidebar />

      <div className="main-content">
        <Topbar />
        <main
          className="page-content"
          style={{ minHeight: 'calc(100vh - var(--topbar-height))' }}
        >
          <Outlet />
        </main>
      </div>
    </div>
  )
}
