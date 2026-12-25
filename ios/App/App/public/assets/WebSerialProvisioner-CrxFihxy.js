import{r as l,d as e}from"./vendor-react-V6uSzKoL.js";import{m as K}from"./vendor-motion-ejDxX4bD.js";import{e as Z}from"./rfc9402WireProtocol-C786Ol2l.js";import{a as U}from"./downloadBlob-COhLpCH9.js";import{a_ as Q,ac as ee,A as re,aA as W,D as O,N as te,ab as ie,a8 as ae,aa as se}from"./vendor-icons-DraWkrqi.js";function A(c){const f=(c.anonymousId||"BB00000000000000").replace(/[^a-zA-Z0-9_-]/g,"").slice(0,24),v=Math.max(1,Math.min(100,Math.round(c.rangeMeters||12))),x={id:f||"BB_DEFAULT",range:v,mode:c.privacyLevel||"strict_blur",broadcast:!!c.isBroadcasting,faceOptOut:!!c.facialRecognitionOptOut,rfc:9402};return`BB_CFG ${JSON.stringify(x)}
`}const w=`/**
 * BlurBubble BB-BLE-v1 Privacy Opt-Out Hardware Beacon Firmware
 * Target: ESP32 / ESP32-S3 / ESP32-C3 (Arduino Core >= 2.0)
 *
 * Exposes:
 *  - BLE Service 0xFD70 (Opt-Out Policy Characteristic 0xFD71)
 *  - BLE Service 0x180F (Battery Service -> Level 0x2A19)
 *  - BLE Advertisement Service Data 0xFE69 (BB-BLE-v1 Opt-Out Header)
 *  - USB Web Serial Configurator @ 115200 baud (accepts BB_CFG JSON commands)
 */

#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>
#include <Preferences.h>

#define BLURBUBBLE_SERVICE_UUID   "0000fd70-0000-1000-8000-00805f9b34fb"
#define BLURBUBBLE_POLICY_CHAR    "0000fd71-0000-1000-8000-00805f9b34fb"
#define BATTERY_SERVICE_UUID      BLEUUID((uint16_t)0x180F)
#define BATTERY_LEVEL_CHAR_UUID   BLEUUID((uint16_t)0x2A19)
#define ADV_OPTOUT_UUID           BLEUUID((uint16_t)0xFE69)

Preferences prefs;
BLECharacteristic* pPolicyChar = nullptr;
BLECharacteristic* pBatteryChar = nullptr;

String citizenId = "A8F90C12E345D8B6";
int shieldRange = 12;
String privacyMode = "strict_blur";
bool broadcastEnabled = true;
String serialRxBuffer = "";

void refreshAdvertisingPacket() {
  BLEAdvertising* pAdv = BLEDevice::getAdvertising();
  pAdv->stop();

  if (!broadcastEnabled) {
    Serial.println("BB_STATE BROADCAST_PAUSED");
    return;
  }

  BLEAdvertisementData advData;
  advData.setFlags(0x06);
  advData.setName("BlurBubble-Beacon");

  String servicePayload = String("RFC9402|") + citizenId.substring(0, 8) + "|" + privacyMode;
  advData.setServiceData(ADV_OPTOUT_UUID, servicePayload.c_str());

  pAdv->setAdvertisementData(advData);
  pAdv->addServiceUUID(BLURBUBBLE_SERVICE_UUID);
  pAdv->start();

  if (pPolicyChar) {
    String jsonState = String("{\\"rfc\\":9402,\\"id\\":\\"") + citizenId +
                       "\\",\\"mode\\":\\"" + privacyMode +
                       "\\",\\"range\\":" + String(shieldRange) + "}";
    pPolicyChar->setValue(jsonState.c_str());
  }
}

void handleSerialCommand(String line) {
  line.trim();
  if (line.startsWith("BB_CFG ")) {
    String jsonPart = line.substring(7);
    prefs.begin("blurbubble", false);
    prefs.putString("cfg", jsonPart);

    int idIdx = jsonPart.indexOf("\\"id\\":\\"");
    if (idIdx >= 0) {
      int start = idIdx + 6;
      int end = jsonPart.indexOf("\\"", start);
      if (end > start) citizenId = jsonPart.substring(start, end);
    }

    int modeIdx = jsonPart.indexOf("\\"mode\\":\\"");
    if (modeIdx >= 0) {
      int start = modeIdx + 8;
      int end = jsonPart.indexOf("\\"", start);
      if (end > start) privacyMode = jsonPart.substring(start, end);
    }

    broadcastEnabled = jsonPart.indexOf("\\"broadcast\\":false") < 0;
    prefs.putString("id", citizenId);
    prefs.putString("mode", privacyMode);
    prefs.putBool("bcast", broadcastEnabled);
    prefs.end();

    refreshAdvertisingPacket();
    Serial.println(String("BB_ACK OK ID=") + citizenId + " MODE=" + privacyMode);
  } else if (line == "BB_PING") {
    Serial.println(String("BB_PONG ID=") + citizenId + " RFC=9402");
  }
}

void setup() {
  Serial.begin(115200);
  delay(200);

  prefs.begin("blurbubble", true);
  citizenId = prefs.getString("id", citizenId);
  privacyMode = prefs.getString("mode", privacyMode);
  broadcastEnabled = prefs.getBool("bcast", true);
  prefs.end();

  BLEDevice::init("BlurBubble-Beacon");
  BLEServer* pServer = BLEDevice::createServer();

  BLEService* pOptOutService = pServer->createService(BLURBUBBLE_SERVICE_UUID);
  pPolicyChar = pOptOutService->createCharacteristic(
    BLURBUBBLE_POLICY_CHAR,
    BLECharacteristic::PROPERTY_READ | BLECharacteristic::PROPERTY_NOTIFY
  );
  pPolicyChar->addDescriptor(new BLE2902());
  pOptOutService->start();

  BLEService* pBattService = pServer->createService(BATTERY_SERVICE_UUID);
  pBatteryChar = pBattService->createCharacteristic(
    BATTERY_LEVEL_CHAR_UUID,
    BLECharacteristic::PROPERTY_READ | BLECharacteristic::PROPERTY_NOTIFY
  );
  uint8_t initialLevel = 100;
  pBatteryChar->setValue(&initialLevel, 1);
  pBattService->start();

  refreshAdvertisingPacket();
  Serial.println("BB_BOOT READY RFC9402");
}

void loop() {
  while (Serial.available()) {
    char c = (char)Serial.read();
    if (c == '\\n') {
      handleSerialCommand(serialRxBuffer);
      serialRxBuffer = "";
    } else if (c != '\\r') {
      serialRxBuffer += c;
    }
  }
  delay(25);
}
`,oe=`; PlatformIO Project Configuration File for BlurBubble BB-BLE-v1 Hardware Beacons
; Run: pio run -e esp32c3 --target upload

[platformio]
default_envs = esp32c3

[env:esp32c3]
platform = espressif32
board = esp32-c3-devkitm-1
framework = arduino
monitor_speed = 115200
build_flags =
  -D BLURBUBBLE_RFC9402_VERSION=1
  -D BLURBUBBLE_ADV_SERVICE_UUID=0xFE69
  -D BLURBUBBLE_MFG_UUID=0xFD70

[env:esp32dev]
platform = espressif32
board = esp32dev
framework = arduino
monitor_speed = 115200

[env:nrf52840_dk]
platform = nordicnrf52
board = nrf52840_dk
framework = arduino
monitor_speed = 115200
build_flags =
  -D BLURBUBBLE_TARGET_NRF52840=1
`,g={wearable_citizen:{label:"Wearable Pebble (12m)",rangeMeters:12,privacyLevel:"strict_blur"},venue_anchor:{label:"Venue Doorway Anchor (20m)",rangeMeters:20,privacyLevel:"pixelate"},school_gate:{label:"School / Youth Gate (25m)",rangeMeters:25,privacyLevel:"emoji"}};function me({state:c,onAddLog:f}){var j;const v=typeof navigator<"u"&&"serial"in navigator,[x,T]=l.useState("wearable_citizen"),[P,y]=l.useState(!1),[E,R]=l.useState(!1),[B,_]=l.useState(!1),[k,C]=l.useState(!1),[L,F]=l.useState(!1),[V,p]=l.useState(null),[h,M]=l.useState(null),[G,H]=l.useState(["USB Serial Flasher ready (115200 baud, 8N1). Connect an ESP32/nRF52 board to provision."]),u=P?{...c,rangeMeters:g[x].rangeMeters,privacyLevel:g[x].privacyLevel,isBroadcasting:!0,facialRecognitionOptOut:!0}:c,o=r=>{H(i=>[`[${new Date().toLocaleTimeString()}] ${r}`,...i].slice(0,30));const t=Z(r);t&&M(t)},I=async r=>{if(!v){p("Web Serial requires Chrome/Edge desktop over HTTPS or localhost.");return}R(!0),p(null);let t=null,i=null,a=null;try{const d=navigator.serial;if(!d)throw new Error("Web Serial API is unavailable in this browser.");t=await d.requestPort(),await t.open({baudRate:115200}),o("USB Serial port opened @ 115200 baud.");const m=r||A(u);if(t.writable){const s=t.writable.getWriter();i=s,await s.write(new TextEncoder().encode(m)),s.releaseLock(),i=null,o(`TX >> ${m.trim()}`)}let n="";if(t.readable){const s=t.readable.getReader();a=s;const N=Date.now()+2e3,b=new TextDecoder;for(;Date.now()<N;){const S=s.read(),q=new Promise(J=>setTimeout(()=>J({done:!0}),450)),D=await Promise.race([S,q]);if(D.value&&(n+=b.decode(D.value,{stream:!0}),n.includes(`
`))||D.done)break}try{await s.cancel()}catch{}s.releaseLock(),a=null}n.trim()?n.split(/\r?\n/).map(s=>s.trim()).filter(Boolean).forEach(s=>o(`RX << ${s}`)):o("TX complete. Device flashed (no RX echo within 2s — verify firmware booted)."),p(r===`BB_PING
`?"USB hardware ping completed.":"Configuration written to hardware beacon over USB."),f==null||f({deviceModel:"USB_WEB_SERIAL_ESP32",action:"censored",shieldApplied:r===`BB_PING
`?"SERIAL_DEVICE_PING":`SERIAL_DEVICE_PROVISIONED (${u.privacyLevel.toUpperCase()})`,distance:0,rotatedId:u.anonymousId})}catch(d){const m=d instanceof Error?d.message:"USB serial provisioning cancelled or failed.";p(m),o(`ERR: ${m}`)}finally{try{i==null||i.releaseLock()}catch{}try{await(a==null?void 0:a.cancel()),a==null||a.releaseLock()}catch{}try{await(t==null?void 0:t.close())}catch{}R(!1)}},Y=async()=>{if(!v){p("Web Serial requires Chrome/Edge desktop over HTTPS or localhost.");return}_(!0),p(null);let r=null,t=null;try{const i=navigator.serial;if(!i)throw new Error("Web Serial API is unavailable in this browser.");if(r=await i.requestPort(),await r.open({baudRate:115200}),o("Listening for hardware RX telemetry & BB-BLE-v1 hex frames (4s window)..."),r.readable){const a=r.readable.getReader();t=a;const d=Date.now()+4e3,m=new TextDecoder;let n="";for(;Date.now()<d;){const s=new Promise(b=>setTimeout(()=>b({done:!0}),600)),N=await Promise.race([a.read(),s]);if(N.value){n+=m.decode(N.value,{stream:!0});const b=n.split(/\r?\n/);n=b.pop()??"",b.map(S=>S.trim()).filter(Boolean).forEach(S=>o(`RX << ${S}`))}if(N.done)break}n.trim()&&o(`RX << ${n.trim()}`)}p("Completed 4s USB Serial telemetry capture.")}catch(i){const a=(i==null?void 0:i.message)||"USB serial listen cancelled or failed.";p(a),o(`ERR: ${a}`)}finally{try{await(t==null?void 0:t.cancel()),t==null||t.releaseLock()}catch{}try{await(r==null?void 0:r.close())}catch{}_(!1)}},z=()=>{U(w,"BlurBubble_ESP32_RFC9402.ino"),o("Downloaded BlurBubble_ESP32_RFC9402.ino sketch.")},$=()=>{U(oe,"platformio.ini"),o("Downloaded PlatformIO multi-target build config (platformio.ini).")},X=async()=>{try{await navigator.clipboard.writeText(w),C(!0),setTimeout(()=>C(!1),1800),o("Copied ESP32 Arduino C++ sketch to clipboard.")}catch{o("Clipboard copy unavailable; use Download .ino button.")}};return e.jsxDEV(K.div,{initial:{opacity:0,y:8},animate:{opacity:1,y:0},className:"bg-slate-950/60 border border-slate-800 rounded-xl p-5 space-y-4",children:[e.jsxDEV("div",{className:"flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-900 pb-3",children:[e.jsxDEV("div",{className:"flex items-center gap-2.5",children:[e.jsxDEV("div",{className:"p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400",children:e.jsxDEV(Q,{className:"w-4 h-4"},void 0,!1,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:250,columnNumber:13},this)},void 0,!1,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:249,columnNumber:11},this),e.jsxDEV("div",{children:[e.jsxDEV("h4",{className:"text-xs font-bold text-white uppercase tracking-wider",children:"USB Web Serial Hardware Provisioner (ESP32 / nRF52)"},void 0,!1,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:253,columnNumber:13},this),e.jsxDEV("p",{className:"text-[11px] text-slate-400",children:["Flash pilot presets or live shield state (",u.rangeMeters,"m · ",u.privacyLevel,") to physical hardware at 115200 baud, or inspect RX telemetry."]},void 0,!0,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:256,columnNumber:13},this)]},void 0,!0,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:252,columnNumber:11},this)]},void 0,!0,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:248,columnNumber:9},this),e.jsxDEV("span",{className:"text-[10px] font-mono font-bold text-emerald-300 shrink-0 self-start sm:self-center",children:v?"Web Serial Ready":"Requires Chrome/Edge USB"},void 0,!1,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:261,columnNumber:9},this)]},void 0,!0,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:247,columnNumber:7},this),e.jsxDEV("div",{className:"flex flex-wrap items-center justify-between gap-2",children:e.jsxDEV("div",{className:"inline-flex flex-wrap rounded-lg bg-slate-900 border border-slate-800 p-1 gap-1",children:[e.jsxDEV("button",{type:"button",onClick:()=>y(!1),className:`px-2.5 py-1 rounded text-[11px] font-mono transition cursor-pointer whitespace-nowrap ${P?"text-slate-400 hover:text-white":"bg-emerald-500/20 text-emerald-300 font-bold"}`,children:"Live Shield State"},void 0,!1,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:269,columnNumber:11},this),Object.keys(g).map(r=>e.jsxDEV("button",{type:"button",onClick:()=>{T(r),y(!0)},className:`px-2.5 py-1 rounded text-[11px] font-mono transition cursor-pointer whitespace-nowrap ${P&&x===r?"bg-cyan-500/20 text-cyan-300 font-bold":"text-slate-400 hover:text-white"}`,children:g[r].label},r,!1,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:279,columnNumber:13},this))]},void 0,!0,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:268,columnNumber:9},this)},void 0,!1,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:267,columnNumber:7},this),e.jsxDEV("div",{className:"bg-black/50 border border-slate-900 rounded-lg p-3 font-mono text-[10px] text-emerald-300 overflow-x-auto",children:[e.jsxDEV("div",{className:"text-[9px] text-slate-500 uppercase mb-1",children:"Payload to flash @ 115200 baud:"},void 0,!1,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:300,columnNumber:9},this),e.jsxDEV("code",{children:A(u).trim()},void 0,!1,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:301,columnNumber:9},this)]},void 0,!0,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:299,columnNumber:7},this),e.jsxDEV("div",{className:"flex flex-wrap gap-2",children:[e.jsxDEV("button",{id:"web-serial-provision-btn",type:"button",disabled:E||B,onClick:()=>I(),className:"px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50 whitespace-nowrap",children:[e.jsxDEV(ee,{className:"w-3.5 h-3.5"},void 0,!1,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:312,columnNumber:11},this),e.jsxDEV("span",{children:E?"Provisioning USB Port...":"Connect & Flash Config"},void 0,!1,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:313,columnNumber:11},this)]},void 0,!0,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:305,columnNumber:9},this),e.jsxDEV("button",{type:"button",disabled:E||B,onClick:()=>I(`BB_PING
`),className:"px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-mono font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50 whitespace-nowrap",children:[e.jsxDEV(re,{className:"w-3.5 h-3.5 text-cyan-400"},void 0,!1,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:322,columnNumber:11},this),e.jsxDEV("span",{children:"Ping Beacon (BB_PING)"},void 0,!1,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:323,columnNumber:11},this)]},void 0,!0,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:316,columnNumber:9},this),e.jsxDEV("button",{id:"web-serial-listen-btn",type:"button",disabled:E||B,onClick:Y,className:"px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-mono font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50 whitespace-nowrap",children:[e.jsxDEV(W,{className:"w-3.5 h-3.5 text-emerald-400"},void 0,!1,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:333,columnNumber:11},this),e.jsxDEV("span",{children:B?"Reading Stream (4s)...":"Monitor RX Packets"},void 0,!1,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:334,columnNumber:11},this)]},void 0,!0,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:326,columnNumber:9},this),e.jsxDEV("button",{id:"download-esp32-ino-btn",type:"button",onClick:z,className:"px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap",children:[e.jsxDEV(O,{className:"w-3.5 h-3.5 text-cyan-400"},void 0,!1,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:343,columnNumber:11},this),e.jsxDEV("span",{children:"Download .ino"},void 0,!1,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:344,columnNumber:11},this)]},void 0,!0,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:337,columnNumber:9},this),e.jsxDEV("button",{id:"download-platformio-ini-btn",type:"button",onClick:$,className:"px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap",children:[e.jsxDEV(O,{className:"w-3.5 h-3.5 text-emerald-400"},void 0,!1,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:353,columnNumber:11},this),e.jsxDEV("span",{children:"Download platformio.ini"},void 0,!1,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:354,columnNumber:11},this)]},void 0,!0,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:347,columnNumber:9},this),e.jsxDEV("button",{type:"button",onClick:X,className:"px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap",children:k?e.jsxDEV(e.Fragment,{children:[e.jsxDEV(te,{className:"w-3.5 h-3.5 text-emerald-400"},void 0,!1,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:364,columnNumber:15},this),e.jsxDEV("span",{children:"Copied C++"},void 0,!1,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:365,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:363,columnNumber:13},this):e.jsxDEV(e.Fragment,{children:[e.jsxDEV(ie,{className:"w-3.5 h-3.5 text-slate-400"},void 0,!1,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:369,columnNumber:15},this),e.jsxDEV("span",{children:"Copy C++"},void 0,!1,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:370,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:368,columnNumber:13},this)},void 0,!1,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:357,columnNumber:9},this),e.jsxDEV("button",{type:"button",onClick:()=>F(r=>!r),className:"px-3 py-2 rounded-lg bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-400 hover:text-white text-xs font-mono transition cursor-pointer whitespace-nowrap",children:L?"Hide Sketch":"View C++ Source"},void 0,!1,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:375,columnNumber:9},this)]},void 0,!0,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:304,columnNumber:7},this),h&&e.jsxDEV("div",{className:`p-3 rounded-lg border text-xs font-mono flex items-center justify-between gap-2 ${h.valid?"bg-emerald-950/30 border-emerald-500/35 text-emerald-200":"bg-rose-950/30 border-rose-500/35 text-rose-200"}`,children:[e.jsxDEV("div",{className:"flex items-center gap-2",children:[e.jsxDEV(ae,{className:"w-4 h-4 shrink-0"},void 0,!1,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:393,columnNumber:13},this),e.jsxDEV("span",{children:["RX Hardware Frame Detected: ",h.frameFormat," · Token ",(j=h.ephemeralTokenHex)==null?void 0:j.slice(0,12)]},void 0,!0,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:394,columnNumber:13},this)]},void 0,!0,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:392,columnNumber:11},this),e.jsxDEV("span",{className:"font-bold whitespace-nowrap",children:h.valid?"CRC-16 VALID":"CRC-16 REJECTED"},void 0,!1,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:398,columnNumber:11},this)]},void 0,!0,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:385,columnNumber:9},this),V&&e.jsxDEV("div",{className:"flex items-center gap-2 text-[11px] font-mono bg-slate-900/90 border border-slate-800 text-cyan-300 px-3 py-2 rounded-lg",children:[e.jsxDEV(se,{className:"w-3.5 h-3.5 shrink-0"},void 0,!1,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:406,columnNumber:11},this),e.jsxDEV("span",{children:V},void 0,!1,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:407,columnNumber:11},this)]},void 0,!0,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:405,columnNumber:9},this),L&&e.jsxDEV("pre",{className:"bg-black/70 border border-slate-900 rounded-lg p-3 text-[10px] font-mono text-slate-300 max-h-60 overflow-y-auto leading-relaxed",children:w},void 0,!1,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:412,columnNumber:9},this),e.jsxDEV("div",{className:"bg-black/50 border border-slate-900 rounded-lg p-3 space-y-1 font-mono text-[10px] max-h-28 overflow-y-auto",children:[e.jsxDEV("div",{className:"flex items-center gap-1.5 text-slate-500 uppercase text-[9px] pb-1 border-b border-slate-900",children:[e.jsxDEV(W,{className:"w-3 h-3 text-emerald-400"},void 0,!1,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:420,columnNumber:11},this),e.jsxDEV("span",{children:"Serial Provisioning Output"},void 0,!1,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:421,columnNumber:11},this)]},void 0,!0,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:419,columnNumber:9},this),G.map((r,t)=>e.jsxDEV("div",{className:"text-slate-300 leading-tight",children:r},t,!1,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:424,columnNumber:11},this))]},void 0,!0,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:418,columnNumber:7},this)]},void 0,!0,{fileName:"/app/applet/src/components/WebSerialProvisioner.tsx",lineNumber:242,columnNumber:5},this)}export{me as default};
