# VoltPulse — Smart Battery Health Monitoring Dashboard

A professional industrial-IoT dashboard for a 7S LiFePO4 battery pack. React + Vite + Tailwind + Recharts on the frontend, Express + Socket.IO on the backend, and an ESP32-ready HTTP ingest example.

> **Demo first, hardware ready.** The app starts in simulation mode. Every simulated value is labelled **DEMO DATA**. Simulation and real ESP32 telemetry are stored and displayed through completely separate paths, so demo values can never be mistaken for hardware measurements.

---

## 1. Features

### Dashboard and UX
- Dark navy/black premium industrial design with green, blue, amber and red status colours.
- Responsive sidebar navigation, mobile drawer, sticky topbar, toast notifications and animated battery visualization.
- Nine functional pages:
  1. Dashboard Overview
  2. Battery Monitoring
  3. Temperature Analysis
  4. Voltage Monitoring
  5. Current Monitoring
  6. Battery Analytics
  7. Alerts & Notifications
  8. Sensor Management
  9. System Settings
- Interactive Recharts charts with hover tooltips, period filtering (`1h`, `24h`, `7d`, `30d`), zoom brush on thermal history and a synced crosshair on the analytics page.

### Battery intelligence
- SOH, SOC, remaining lifespan estimate, degradation, condition, voltage, current, temperature, power, charge/discharge status and cycle count.
- Lifespan projection uses rated capacity, logged cycles, historical temperature stress and throughput/usage patterns. It is clearly marked **ESTIMATE** and is not a safety-critical prediction.
- Energy integration, charge/discharge share, equivalent cycles and health trend analysis.

### Thermal and alert engine
- Current/min/max/average temperature, real-time and historical charts, thermal envelope visualization, high-temperature warning and critical alert banners.
- Alerts for overheating, low charge, abnormal voltage, high current, sensor disconnection and health degradation.
- Severity-coloured feed with acknowledge, acknowledge all, dismiss, clear, search, filters and a test notification button.
- Demo-only scenario injection: overheat, low SOC, over-voltage, high current, degradation, sensor disconnect and recovery.

### Data sources
- **Simulation mode (default):** realistic readings generated locally with 30 days of mixed-granularity demo history, three battery profiles and live ticking.
- **Hardware mode:** disable simulation to connect to the Express backend over Socket.IO and read ESP32 telemetry from the separate hardware history bucket.
- Source badges, banners and alert labels show `DEMO DATA`, `LIVE`, `OFFLINE` or `NO SOURCE` throughout the UI.

---

## 2. Quick start

### Requirements
- Node.js 18 or newer
- npm 9 or newer
- A modern browser

### Install

```bash
npm install
```

### Option A — Simulation only (no backend needed)

```bash
npm run dev
```

Open <http://localhost:5173>. The dashboard starts with **Simulation: ON** and immediately streams labelled demo data.

### Option B — Full stack (dashboard + backend)

```bash
npm run dev:all
```

- Frontend: <http://localhost:5173>
- Backend API + Socket.IO: <http://localhost:3001>

Vite proxies `/api` and `/socket.io` to port `3001`, so the browser can use same-origin requests during development.

To view real hardware data:
1. Start the backend (`npm run server` or `npm run dev:all`).
2. Turn **Simulation OFF** using the topbar button, sidebar toggle or System Settings.
3. POST readings from the ESP32 (or any HTTP client) to `http://localhost:3001/api/sensors/reading`.

With simulation off and no device connected, the dashboard shows an explicit no-source state — it does not fall back to demo values.

### Option C — Production-style build

```bash
npm run build
npm start
```

The Express server serves the built `dist/` folder and the API from <http://localhost:3001>. If the frontend is deployed on a different origin, build it with:

```bash
# macOS / Linux
VITE_API_URL=https://your-backend.example.com npm run build

# Windows PowerShell
$env:VITE_API_URL="https://your-backend.example.com"; npm run build
```

---

## 3. Project structure

```text
hackathon/
├── backend/
│   ├── server.js                 # Express API, validation, Socket.IO, static dist serving
│   └── esp32-example.ino         # ESP32 WiFi/HTTP telemetry example
├── src/
│   ├── App.jsx                   # Routes, providers, dashboard context wiring
│   ├── main.jsx                  # React entry point
│   ├── index.css                 # Design tokens, components, battery animations
│   ├── components/
│   │   ├── layout/               # Sidebar, Topbar, AppLayout, Logo
│   │   ├── ui/                   # Card, Badge, Toggle, PageHeader, ToastProvider, etc.
│   │   ├── BatteryVisualization.jsx
│   │   ├── LifespanCard.jsx
│   │   ├── LiveParameters.jsx
│   │   ├── SensorCard.jsx
│   │   └── AlertCard.jsx
│   ├── charts/                   # Voltage, Current, Temperature, SOC, SOH, Power, Performance
│   ├── context/                  # DashboardContext
│   ├── data/                     # Navigation metadata
│   ├── hooks/                    # Simulation/hardware orchestration, alerts, periods, time
│   ├── pages/                    # The nine dashboard pages
│   └── services/                 # Simulation engine, analytics, API, socket, formatting
├── scripts/
│   └── ui-check.mjs              # Optional headless browser smoke check
├── vite.config.js                # Dev proxy configuration
├── tailwind.config.js            # Custom palette, fonts and animations
└── package.json
```

---

## 4. Using the dashboard

### Data source switch
- **Topbar button** (`DEMO` / `LIVE MODE`) toggles simulation quickly.
- **Sidebar toggle** shows the current source and mode.
- **System Settings → Simulation engine** provides the sample interval, history rebuild and profile controls.

Turning simulation **off** stops the local ticker and connects to hardware transport. Turning it **on** disconnects hardware transport and resumes labelled demo data. The two history arrays are never merged.

### Battery profiles (demo only)
| Profile | Description |
|---|---|
| Normal operation | Healthy 100 Ah pack, moderate currents, SOH ≈ 96.4% |
| High stress | Aggressive loads, elevated heat, frequent thermal events, SOH ≈ 85.6% |
| Aged battery | Heavily cycled pack with capacity fade, SOH ≈ 72.1% |

Switching profiles rebuilds the simulated 30-day dataset.

### Configurable settings
- Battery model: capacity (Ah), nominal voltage, series cell count.
- Alert thresholds: temperature warning/critical, SOC warning/critical, voltage window, high-current limit.
- Sample interval: 1s, 2s or 5s.
- Auto alerts on/off.
- Notification channel preferences (in-app is implemented; email/webhook are persisted placeholders for future adapters).

Settings persist in browser `localStorage`; they are not sent to the backend.

### Period selection
Charts support `1h`, `24h`, `7d` and `30d`. The data is downsampled for rendering performance while tooltips retain underlying values. Temperature history also includes a brush for zooming.

### Simulation scenarios
Open **Alerts & Notifications → Simulation scenarios** to inject a fault. The next demo samples are biased so the existing rule engine generates the corresponding alert. Use **Restore normal conditions** to clear injected stress. These actions never modify real hardware data.

---

## 5. Backend API

All endpoints return JSON. The backend stores readings in memory only; restart clears history.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Service health, uptime, reading count, device connection state |
| `GET` | `/api/sensors/status` | Heartbeat staleness, accepted/rejected counts, uptime, latest timestamp |
| `GET` | `/api/sensors/latest` | Most recent ESP32 reading |
| `GET` | `/api/sensors/history?limit=500` | Up to `MAX_HISTORY` recent readings, oldest first |
| `POST` | `/api/sensors/reading` | Validate, store and broadcast a reading |
| `POST` | `/api/sensors/heartbeat` | Refresh device connection state without a full reading |

Socket.IO events:
- `battery:reading` — emitted to all clients when a valid reading is accepted, and once to newly connected clients with the latest cached reading.
- `sensors:status` — emitted on connect, status changes and every 5 seconds by the connection watchdog.

### Reading payload

```json
{
  "deviceId": "esp32-battery-monitor",
  "voltage": 25.84,
  "current": -8.42,
  "temperature": 31.6,
  "soc": 68.4,
  "soh": 96.1,
  "cycleCount": 218,
  "status": "discharging",
  "timestamp": 1730000000000
}
```

Required: `voltage`, `current`, `temperature`, `soc`.
Optional: `soh`, `cycleCount`, `status`, `timestamp`, `deviceId`, `nominalVoltage`, `capacityAh`.

- `timestamp` may be epoch milliseconds, epoch seconds or an ISO date string. If omitted, the backend stamps the reading at receipt.
- `status` must be `charging`, `discharging` or `idle`. If omitted, it is inferred from current.
- Invalid values return `422` with a `details` array. Malformed JSON returns `400`; oversized payloads return `413`.

Example POST:

```bash
curl -X POST http://localhost:3001/api/sensors/reading \
  -H "Content-Type: application/json" \
  -d '{"deviceId":"esp32-battery-monitor","voltage":25.84,"current":-8.42,"temperature":31.6,"soc":68.4,"soh":96.1,"cycleCount":218,"status":"discharging"}'
```

### Backend environment variables

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3001` | API/Socket.IO port |
| `HOST` | `0.0.0.0` | Bind address |
| `MAX_HISTORY` | `5000` | In-memory ring buffer size |
| `DEVICE_STALE_MS` | `15000` | Heartbeat age before the device is marked offline |
| `INGEST_TOKEN` | empty | If set, ingest endpoints require `Authorization: Bearer <token>` |
| `CORS_ORIGIN` | `*` | Comma-separated allowed origins |
| `VITE_API_URL` | empty | Frontend build-time API origin; empty means same origin/Vite proxy |

---

## 6. ESP32 integration

`backend/esp32-example.ino` is a complete Arduino/ESP32 example that:

1. Connects to WiFi.
2. Synchronizes time over NTP (so historical charts have accurate timestamps).
3. Reads pack voltage through a calibrated divider on GPIO34.
4. Reads current from an ACS712 on GPIO35.
5. Reads temperature from a DS18B20 on GPIO4.
6. POSTs a validated JSON payload every 5 seconds.
7. POSTs a heartbeat every 15 seconds.

### Steps
1. Install libraries: **WiFi**, **HTTPClient**, **OneWire**, **DallasTemperature** (the first two ship with the ESP32 Arduino core).
2. Open `backend/esp32-example.ino` in Arduino IDE or PlatformIO.
3. Set `WIFI_SSID`, `WIFI_PASSWORD` and `BACKEND_URL` (use your computer's LAN IP, e.g. `http://192.168.1.100:3001`).
4. Calibrate:
   - `VOLTAGE_DIVIDER_RATIO` for your resistor divider.
   - `CURRENT_SENSOR_VREF` and `CURRENT_SENSITIVITY` for your ACS712 variant.
   - `SOH_PERCENT` / `CYCLE_COUNT`, preferably from a real BMS.
5. If `INGEST_TOKEN` is configured on the backend, set the same value in the firmware.
6. Start the backend, turn simulation **OFF**, and upload the sketch.

The example uses a simple SOC coulomb-counting placeholder. For production, read SOC/SOH/cycle count from a real BMS over I²C/CAN/UART and send those values instead.

For non-ESP32 devices, any HTTP client can POST the same JSON shape. Socket.IO clients can also emit directly to the backend, but HTTP POST is recommended because it benefits from server-side validation, heartbeat tracking and a consistent source label.

---

## 7. Lifespan estimate methodology

The **Remaining lifespan** card and `LifespanCard` component combine:
- current SOH / capacity retention,
- rated capacity and accumulated cycle count,
- throughput-based equivalent cycles,
- average and peak historical temperature stress,
- recent SOH decline and usage intensity.

The result is shown in years and remaining cycles with a confidence label. It is explicitly marked **ESTIMATE** because real cell aging depends on chemistry, depth of discharge, C-rate, cell balancing and manufacturer-specific curves. Always confirm with a controlled capacity test before making operational or safety decisions.

---

## 8. Verification

A production build check:

```bash
npm run build
```

An optional headless browser smoke check is included. It visits all nine pages, checks console/page errors, verifies demo labelling, injects a scenario, checks live updates and exercises mobile navigation:

```bash
npm run dev
# in another terminal, with Chrome/Edge installed:
node scripts/ui-check.mjs
```

Set `CHROME_PATH` if Chrome is not at a common installation path:

```bash
CHROME_PATH="C:/Path/To/chrome.exe" node scripts/ui-check.mjs
```

The smoke check writes screenshots to the system temp directory.

---

## 9. Troubleshooting

| Symptom | Check |
|---|---|
| Dashboard shows demo data but no hardware values | Simulation is ON. Turn it off in the topbar, sidebar or settings. |
| `Backend unreachable` | Run `npm run server`; confirm port `3001` is free. |
| Backend online but device offline | POST a reading or heartbeat; check `DEVICE_STALE_MS`; verify the ESP32 can reach `BACKEND_URL`. |
| `422 Invalid sensor reading` | Ensure required numeric fields are present and within documented ranges. |
| `401 Unauthorized` | Set the same `INGEST_TOKEN` on backend and client, or remove it from the backend. |
| CORS failure from a separate frontend origin | Set `CORS_ORIGIN` to the frontend origin and rebuild the frontend with `VITE_API_URL`. |
| Charts empty in hardware mode | No hardware history yet. Once a few readings arrive, period filters populate. |
| Demo values never appear as live | Expected: simulation and hardware histories are isolated by design. |

---

## 10. Limitations and safety

- Backend history is in-memory only; no database or authentication UI is included.
- Email and webhook notification toggles are configuration placeholders; only in-app alerts are implemented.
- The simulator is for demonstration and testing. It does not model every electrochemical failure mode.
- Lifespan figures are estimates, not warranties.
- This project is not intended for safety-critical control. Use a certified BMS and independent protection hardware for real battery systems.
