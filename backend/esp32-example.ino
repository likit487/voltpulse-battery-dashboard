/*
 * VoltPulse — ESP32 telemetry gateway example
 * ---------------------------------------------------------------
 * Posts battery measurements to the Node.js backend at:
 *   POST /api/sensors/reading
 *
 * Hardware assumed in this example:
 *   - ESP32 (3.3 V ADC)
 *   - Voltage divider on GPIO34 (default divider ratio: 8.0)
 *   - ACS712 Hall-effect current sensor on GPIO35 (5 A / 20 A / 30 A variants)
 *   - DS18B20 temperature probe on GPIO4
 *
 * All calibration constants below MUST be adjusted for your wiring and sensors.
 * This firmware is an integration example, not a safety-certified BMS.
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <time.h>
#include <OneWire.h>
#include <DallasTemperature.h>

// --------------------------- User configuration ---------------------------
static const char* WIFI_SSID = "YOUR_WIFI_SSID";
static const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

// Use the backend host/IP reachable from the ESP32. Do not use "localhost"
// unless the ESP32 is actually running the browser/backend on the same device.
static const char* BACKEND_URL = "http://192.168.1.100:3001";
static const char* DEVICE_ID = "esp32-battery-monitor";

// Set this to the same token as the backend INGEST_TOKEN, or leave empty.
static const char* INGEST_TOKEN = "";

static const unsigned long READING_INTERVAL_MS = 5000;
static const unsigned long HEARTBEAT_INTERVAL_MS = 15000;
static const unsigned long WIFI_TIMEOUT_MS = 30000;

// --------------------------- Pin configuration -----------------------------
static const uint8_t VOLTAGE_PIN = 34;
static const uint8_t CURRENT_PIN = 35;
static const uint8_t ONE_WIRE_BUS = 4;

// --------------------------- Calibration ----------------------------------
// Voltage divider: Vpack = Vadc * ((R_TOP + R_BOTTOM) / R_BOTTOM)
// Example: R_TOP = 70 kOhm, R_BOTTOM = 10 kOhm => ratio 8.0
static const float VOLTAGE_DIVIDER_RATIO = 8.0f;
static const float ADC_REFERENCE_VOLTAGE = 3.3f;
static const float ADC_MAX_VALUE = 4095.0f;

// ACS712: zero current sits at Vref/2. Sensitivity is typically:
//   5 A module  -> 0.185 V/A
//   20 A module -> 0.100 V/A
//   30 A module -> 0.066 V/A
static const float CURRENT_SENSOR_VREF = 1.65f;
static const float CURRENT_SENSITIVITY = 0.100f; // 20 A ACS712

// Replace these with real BMS values when available. The backend can derive
// status from current, but sending a real status is preferred.
static const float SOH_PERCENT = 96.1f;
static const uint32_t CYCLE_COUNT = 218;

OneWire oneWire(ONE_WIRE_BUS);
DallasTemperature tempSensor(&oneWire);

unsigned long lastReadingAt = 0;
unsigned long lastHeartbeatAt = 0;

bool connectToWiFi() {
  if (WiFi.status() == WL_CONNECTED) return true;

  Serial.print("Connecting to WiFi: ");
  Serial.println(WIFI_SSID);
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  const unsigned long started = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - started < WIFI_TIMEOUT_MS) {
    delay(500);
    Serial.print(".");
  }
  Serial.println();

  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("WiFi connection failed.");
    return false;
  }

  Serial.print("Connected. IP: ");
  Serial.println(WiFi.localIP());
  return true;
}

void syncTime() {
  // Accurate epoch timestamps make historical charts reliable. If NTP is not
  // available, the payload omits "timestamp" and the backend uses server time.
  configTime(0, 0, "pool.ntp.org", "time.google.com");
  struct tm timeInfo;
  const unsigned long started = millis();
  while (!getLocalTime(&timeInfo) && millis() - started < 10000) {
    delay(250);
  }
  Serial.println(timeInfo.tm_year >= 120 ? "NTP time synchronized" : "NTP unavailable; backend will stamp readings");
}

uint64_t epochMilliseconds() {
  struct tm timeInfo;
  if (!getLocalTime(&timeInfo) || timeInfo.tm_year < 120) return 0;
  time_t seconds = mktime(&timeInfo);
  return static_cast<uint64_t>(seconds) * 1000ULL;
}

float readVoltage() {
  uint32_t total = 0;
  const int samples = 16;
  for (int i = 0; i < samples; i += 1) {
    total += analogRead(VOLTAGE_PIN);
    delay(4);
  }
  const float adcVoltage = (static_cast<float>(total) / samples) * ADC_REFERENCE_VOLTAGE / ADC_MAX_VALUE;
  return adcVoltage * VOLTAGE_DIVIDER_RATIO;
}

float readCurrent() {
  uint32_t total = 0;
  const int samples = 16;
  for (int i = 0; i < samples; i += 1) {
    total += analogRead(CURRENT_PIN);
    delay(4);
  }
  const float sensorVoltage = (static_cast<float>(total) / samples) * ADC_REFERENCE_VOLTAGE / ADC_MAX_VALUE;
  return (sensorVoltage - CURRENT_SENSOR_VREF) / CURRENT_SENSITIVITY;
}

bool readTemperature(float& temperatureC) {
  tempSensor.requestTemperatures();
  temperatureC = tempSensor.getTempCByIndex(0);
  return temperatureC > -50.0f && temperatureC < 125.0f;
}

void configureRequest(HTTPClient& http) {
  http.addHeader("Content-Type", "application/json");
  http.addHeader("User-Agent", "voltpulse-esp32/1.0");
  if (strlen(INGEST_TOKEN) > 0) {
    char auth[160];
    snprintf(auth, sizeof(auth), "Bearer %s", INGEST_TOKEN);
    http.addHeader("Authorization", auth);
  }
}

void postJson(const char* path, const char* payload) {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("WiFi unavailable; skipping POST.");
    return;
  }

  String url = String(BACKEND_URL) + path;
  HTTPClient http;
  WiFiClient client;
  http.begin(client, url);
  configureRequest(http);

  const int statusCode = http.POST(payload);
  const String response = http.getString();
  http.end();

  if (statusCode >= 200 && statusCode < 300) {
    Serial.printf("POST %s -> %d OK\n", path, statusCode);
  } else {
    Serial.printf("POST %s -> %d FAILED: %s\n", path, statusCode, response.c_str());
  }
}

void sendReading() {
  float voltage = readVoltage();
  float current = readCurrent();
  float temperature = 0.0f;
  if (!readTemperature(temperature)) {
    Serial.println("DS18B20 read failed; skipping this sample.");
    return;
  }

  // Coulomb counting placeholder. Replace SOC with a real BMS value in production.
  static float soc = 72.0f;
  soc += (current * (READING_INTERVAL_MS / 1000.0f) / 3600.0f) * 100.0f / 100.0f;
  if (soc < 0.0f) soc = 0.0f;
  if (soc > 100.0f) soc = 100.0f;

  const char* status = current > 0.35f ? "charging" : current < -0.35f ? "discharging" : "idle";
  const uint64_t timestamp = epochMilliseconds();

  char timestampField[64] = "";
  if (timestamp > 0) {
    snprintf(timestampField, sizeof(timestampField), "\"timestamp\":%llu,",
             static_cast<unsigned long long>(timestamp));
  }

  char payload[512];
  snprintf(
    payload,
    sizeof(payload),
    "{\"deviceId\":\"%s\",%s\"voltage\":%.2f,\"current\":%.2f,\"temperature\":%.1f,"
    "\"soc\":%.1f,\"soh\":%.1f,\"cycleCount\":%lu,\"status\":\"%s\"}",
    DEVICE_ID,
    timestampField,
    voltage,
    current,
    temperature,
    soc,
    SOH_PERCENT,
    static_cast<unsigned long>(CYCLE_COUNT),
    status
  );

  Serial.println(payload);
  postJson("/api/sensors/reading", payload);
}

void sendHeartbeat() {
  char payload[128];
  snprintf(payload, sizeof(payload), "{\"deviceId\":\"%s\"}", DEVICE_ID);
  postJson("/api/sensors/heartbeat", payload);
}

void setup() {
  Serial.begin(115200);
  delay(200);

  analogReadResolution(12);
  analogSetAttenuation(ADC_11db); // ~0-3.3 V range on ESP32
  pinMode(VOLTAGE_PIN, INPUT);
  pinMode(CURRENT_PIN, INPUT);

  tempSensor.begin();
  tempSensor.setResolution(12);

  if (!connectToWiFi()) return;
  syncTime();

  sendReading();
  lastReadingAt = millis();
  lastHeartbeatAt = millis();
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) {
    connectToWiFi();
    return;
  }

  const unsigned long now = millis();
  if (now - lastReadingAt >= READING_INTERVAL_MS) {
    sendReading();
    lastReadingAt = now;
  }
  if (now - lastHeartbeatAt >= HEARTBEAT_INTERVAL_MS) {
    sendHeartbeat();
    lastHeartbeatAt = now;
  }

  delay(200);
}
