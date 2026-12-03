import {
  Activity,
  BatteryCharging,
  Bell,
  Cpu,
  Gauge,
  LayoutDashboard,
  LineChart,
  Settings,
  Thermometer,
  Zap,
} from 'lucide-react'

export const NAV_SECTIONS = [
  {
    label: 'Monitoring',
    items: [
      { path: '/', label: 'Dashboard Overview', short: 'Overview', icon: LayoutDashboard },
      { path: '/battery', label: 'Battery Monitoring', short: 'Battery', icon: BatteryCharging },
      { path: '/temperature', label: 'Temperature Analysis', short: 'Temperature', icon: Thermometer },
      { path: '/voltage', label: 'Voltage Monitoring', short: 'Voltage', icon: Zap },
      { path: '/current', label: 'Current Monitoring', short: 'Current', icon: Activity },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { path: '/analytics', label: 'Battery Analytics', short: 'Analytics', icon: LineChart },
      { path: '/alerts', label: 'Alerts & Notifications', short: 'Alerts', icon: Bell },
    ],
  },
  {
    label: 'System',
    items: [
      { path: '/sensors', label: 'Sensor Management', short: 'Sensors', icon: Cpu },
      { path: '/settings', label: 'System Settings', short: 'Settings', icon: Settings },
    ],
  },
]

export const NAV_ITEMS = NAV_SECTIONS.flatMap((section) => section.items)

export const PAGE_META = {
  '/': { title: 'Dashboard Overview', icon: LayoutDashboard, group: 'Monitoring' },
  '/battery': { title: 'Battery Monitoring', icon: BatteryCharging, group: 'Monitoring' },
  '/temperature': { title: 'Temperature Analysis', icon: Thermometer, group: 'Monitoring' },
  '/voltage': { title: 'Voltage Monitoring', icon: Zap, group: 'Monitoring' },
  '/current': { title: 'Current Monitoring', icon: Activity, group: 'Monitoring' },
  '/analytics': { title: 'Battery Analytics', icon: LineChart, group: 'Intelligence' },
  '/alerts': { title: 'Alerts & Notifications', icon: Bell, group: 'Intelligence' },
  '/sensors': { title: 'Sensor Management', icon: Cpu, group: 'System' },
  '/settings': { title: 'System Settings', icon: Settings, group: 'System' },
}

export const SENSOR_ICON = Gauge
