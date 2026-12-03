import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar.jsx'
import Topbar from './Topbar.jsx'
import DataSourceBanner from '../DataSourceBanner.jsx'
import { useDashboard } from '../../context/DashboardContext.jsx'
import { useState } from 'react'

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()
  const { data } = useDashboard()

  useEffect(() => {
    setMobileOpen(false)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [location.pathname])

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [mobileOpen])

  return (
    <div className="flex min-h-screen">
      <Sidebar open={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onMenu={() => setMobileOpen(true)} />
        <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 pb-10 pt-5 sm:px-6 sm:pt-6">
          <DataSourceBanner
            source={data.simulationOn ? 'simulation' : data.dataSource}
            backend={data.backend}
            lastUpdated={data.lastUpdated}
          />
          <div key={location.pathname} className="animate-fade-in">
            <Outlet />
          </div>
          <footer className="mt-10 flex flex-col gap-1 border-t border-white/[0.06] pt-4 text-[10px] text-ink-600 sm:flex-row sm:items-center sm:justify-between">
            <p>VoltPulse Battery Intelligence · Industrial IoT monitoring dashboard</p>
            <p>Simulation and hardware data sources are isolated. Not intended for safety-critical control.</p>
          </footer>
        </main>
      </div>
    </div>
  )
}
