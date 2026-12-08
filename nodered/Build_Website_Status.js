// OT Website - Format Live Telemetry
// Place this Function node on the SAME Node-RED tab as your stop-counter Function node
// so shared flow context keys (counterStop, startTime, durationMs) stay synchronized.
// Inputs: raw MQTT PLC status JSON object OR 1-second Inject heartbeat.
// Output: JSON string to a WebSocket Out node listening on /ot-live.

const now = Date.now();
let raw = msg.payload;

if (typeof raw === 'string') {
    try { raw = JSON.parse(raw); } catch (e) { raw = null; }
}

if (raw && typeof raw === 'object' &&
    Object.prototype.hasOwnProperty.call(raw, 'K1 - Small Fan / Motor Operation')) {
    flow.set('ot_web_latest_plc', raw);
    flow.set('ot_web_last_received', now);
}

const plc = flow.get('ot_web_latest_plc');
const lastSeen = flow.get('ot_web_last_received');
if (!plc || !lastSeen) return null; // Do not publish invented telemetry values.

const red = plc['TL1 - RED'] === true;
const previousDurationMs = Number(flow.get('durationMs') || 0);
const activeStopStart = flow.get('startTime');
const activeStopMs = red && activeStopStart != null
    ? Math.max(0, now - Number(activeStopStart))
    : 0;
const durationMs = previousDurationMs + activeStopMs;

msg.payload = JSON.stringify({
    type: 'plant_status',
    timestamp: new Date(now).toISOString(),
    sourceLastSeen: new Date(lastSeen).toISOString(),
    sourceAgeMs: now - lastSeen,
    lights: {
        red,
        yellow: plc['TL2 - YELLOW'] === true,
        green: plc['TL3 - GREEN'] === true
    },
    conveyorRunning: plc['K1 - Small Fan / Motor Operation'] === true,
    machineRunning: !red,
    stopActive: red,
    stopCount: Number(flow.get('counterStop') || 0),
    stopDurationMs: durationMs,
    stopDurationSeconds: Number((durationMs / 1000).toFixed(2))
});
return msg;
