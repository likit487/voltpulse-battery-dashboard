import { Navigate, Route, Routes } from 'react-router-dom'
import { ToastProvider } from './components/ui/ToastProvider.jsx'
import { DashboardProvider } from './context/DashboardContext.jsx'
import { useBatteryData } from './hooks/useBatteryData.js'
import { useAlerts } from './hooks/useAlerts.js'
import AppLayout from './components/layout/AppLayout.jsx'
import DashboardOverview from './pages/DashboardOverview.jsx'
import BatteryMonitoring from './pages/BatteryMonitoring.jsx'
import TemperatureAnalysis from './pages/TemperatureAnalysis.jsx'
import VoltageMonitoring from './pages/VoltageMonitoring.jsx'
import CurrentMonitoring from './pages/CurrentMonitoring.jsx'
import BatteryAnalytics from './pages/BatteryAnalytics.jsx'
import AlertsNotifications from './pages/AlertsNotifications.jsx'
import SensorManagement from './pages/SensorManagement.jsx'
import SystemSettings from './pages/SystemSettings.jsx'

export default function App() {
  const data = useBatteryData()
  const alertEngine = useAlerts({
    reading: data.reading,
    sensors: data.sensors,
    settings: data.settings,
    enabled: data.settings.autoAlerts,
    isDemo: data.isDemo,
  })

  return (
    <ToastProvider>
      <DashboardProvider value={{ data, alerts: alertEngine }}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route index element={<DashboardOverview />} />
            <Route path="/battery" element={<BatteryMonitoring />} />
            <Route path="/temperature" element={<TemperatureAnalysis />} />
            <Route path="/voltage" element={<VoltageMonitoring />} />
            <Route path="/current" element={<CurrentMonitoring />} />
            <Route path="/analytics" element={<BatteryAnalytics />} />
            <Route path="/alerts" element={<AlertsNotifications />} />
            <Route path="/sensors" element={<SensorManagement />} />
            <Route path="/settings" element={<SystemSettings />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </DashboardProvider>
    </ToastProvider>
  )
}
