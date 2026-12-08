# OT Monitor — Siemens S7-1200 Live Telemetry Dashboard

A dependency-free, read-only industrial telemetry web dashboard and Node-RED WebSocket bridge built to visualize live PLC machine states, conveyor motion, tower lights, and downtime metrics from a Siemens SIMATIC S7-1200 training station.

> **Live Demo (Interactive Demo Mode):** https://tomita-ichiro.github.io/ot-plc-live-monitor-dashboard/  
> *(When hosted over HTTPS on GitHub Pages, the dashboard automatically starts in explicitly labelled **DEMO DATA** mode so visitors can inspect the animated conveyor, signal tower, downtime bar, and live activity feed without requiring a physical PLC.)*

![OT Monitor Desktop Preview](docs/dashboard-preview.png)

## Context & Purpose

Created during hands-on **OT Cybersecurity & Industrial Automation** training at the **Selangor Human Resource Development Centre (SHRDC)** (Machine Team 08). The goal was to build a clean, modern browser interface alongside an existing Node-RED + MQTT + FlowFuse Dashboard 2.0 pipeline without adding any PLC write paths or external frontend build dependencies.

## Architecture (Read-Only Telemetry Pipeline)

```text
Siemens S7-1200 PLC (TCP 102)
  └─► Node-RED S7 Gateway ──► Local MQTT Broker (Aedes)
        └─► Node-RED Subscriber Flow (Flow Context: stop count & duration)
              ├─► FlowFuse Dashboard 2.0 (existing lab dashboard + Reset)
              └─► OT Website Bridge Function + 1s Heartbeat
                    └─► WebSocket Out (/ot-live)
                          └─► OT Monitor Web Dashboard (Read-Only Browser Client)
```

### Security & Safety Design
- **Read-only by design:** The web client only subscribes to status messages over WebSocket and sends **zero** commands or reset actions back to the PLC or Node-RED.
- **Loopback local server:** `server.js` binds strictly to `127.0.0.1:5173` so the local preview server is not exposed on untrusted networks.
- **Honest telemetry states:** Clearly distinguishes `LIVE · CONNECTED`, `DEMO DATA`, `PLC DATA STALE` (>10 seconds without fresh PLC payloads), `CONNECTING`, and `DISCONNECTED`.
- **Safe lab boundaries:** Do not expose Node-RED editors, WebSocket listeners, or MQTT brokers to the public internet without TLS and authentication.

## Key Features

- **Live Process Visual:** Synchronized CSS conveyor belt and motor animation driven directly by PLC signal `K1 - Small Fan / Motor Operation`, paired with individual `TL1` (Red), `TL2` (Yellow), and `TL3` (Green) signal tower lamps.
- **Machine Stop Analytics:** Tracks machine condition (`MACHINE ON` / `MACHINE OFF` via `TL1` red-light state), stop activation count, and live accumulated downtime (combining completed intervals with active stop elapsed time).
- **Session Activity Feed:** Logs state transitions (conveyor start/stop, tower light changes, counter updates, and connection events) in the current browser session.
- **Built-in Demo Mode:** One-click `Preview demo` toggle (auto-enabled on HTTPS GitHub Pages) using clearly labelled sample payloads.
- **Zero Build Dependencies:** Pure HTML, CSS, vanilla JavaScript, and Node.js built-ins (`node:http`, `node:fs`, `node:path`) with keyboard focus indicators, skip link, and `prefers-reduced-motion` support.

## Repository Structure

```text
.
├── .github/workflows/deploy-pages.yml   # Verifies repo & deploys site/ only to GitHub Pages
├── docs/
│   ├── dashboard-preview.png            # Desktop layout preview (demo mode)
│   └── dashboard-mobile-preview.png     # Mobile responsive preview
├── nodered/
│   ├── Build_Website_Status.js          # Node-RED Function node formatting PLC telemetry
│   └── OT_Website_Bridge_Import.json    # Importable Node-RED WebSocket bridge + 1s heartbeat
├── scripts/
│   └── verify.mjs                       # Dependency-free verification & sanitization checks
├── site/
│   ├── .nojekyll
│   └── index.html                       # Complete web dashboard (GitHub Pages root)
├── server.js                            # Loopback-only local HTTP server (127.0.0.1:5173)
├── start-dashboard.bat                  # Windows convenience launcher
└── LICENSE                              # MIT License
```

## Running Locally

### Prerequisites
- **Node.js 18+** (already present on typical Node-RED lab machines)
- *(Optional for live PLC data)* **Node-RED** with an existing PLC/MQTT status flow

### 1. Start the Local Dashboard Server

```powershell
node server.js
```

Open `http://127.0.0.1:5173` in your browser.
- Click **Preview demo** (or visit `http://127.0.0.1:5173/?demo=1`) to test the UI immediately without Node-RED.
- To test against a local Node-RED bridge, keep the endpoint at `ws://localhost:1880/ot-live` or replace `localhost` with your authorised lab Node-RED host IP.

### 2. Connect the Node-RED WebSocket Bridge (Lab Setup)

1. Back up your existing flows in Node-RED (**Menu → Export → All flows**).
2. Import `nodered/OT_Website_Bridge_Import.json` into the **same Node-RED tab** that holds your stop-counter Function node (so `flow.get('counterStop')`, `startTime`, and `durationMs` are shared).
3. Wire your parsed MQTT PLC payload into **OT Website | Build Live Status** (alongside the included 1-second heartbeat Inject node) → **OT Website | WebSocket Out** (`/ot-live`).
4. Click **Deploy**, then click **Connect** in the dashboard.

### 3. Run Verification Checks

```powershell
node scripts/verify.mjs
```

## Expected Telemetry Payload

The Node-RED bridge emits JSON packets shaped as:

```json
{
  "type": "plant_status",
  "timestamp": "2026-11-20T01:23:53.000Z",
  "sourceLastSeen": "2026-11-20T01:23:53.000Z",
  "sourceAgeMs": 0,
  "lights": { "red": false, "yellow": false, "green": true },
  "conveyorRunning": true,
  "machineRunning": true,
  "stopActive": false,
  "stopCount": 2,
  "stopDurationMs": 11073,
  "stopDurationSeconds": 11.07
}
```

*(The frontend also includes a fallback parser for raw PLC tag objects containing `K1 - Small Fan / Motor Operation` and `TL1`/`TL2`/`TL3` booleans.)*

## Limitations & Planned Expansion

- **Training lab project:** Verified against an isolated Siemens S7-1200 + Node-RED training station and in local browser/demo testing; not certified as a production industrial HMI or safety system.
- **Red-light proxy logic:** `MACHINE ON` / `MACHINE OFF` mirrors the training station's `TL1 - RED` logic rather than independent motor-current feedback.
- **No historian API yet:** The `Historical Intelligence` card explicitly notes that MariaDB history integration (via a future authenticated read-only Node-RED `/api/history` endpoint) is not connected.

## License

MIT License — Copyright (c) 2026 Ichiro Tomita. See [LICENSE](LICENSE).
