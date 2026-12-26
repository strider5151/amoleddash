'use strict';
/* =====================================================================
   Funk: Verbindung zwischen Anzeige (index.html) und Fernbedienung (f.html), ohne WLAN-Einrichtung.
   Weg: MQTT über WebSocket, über zwei öffentliche Vermittler gleichzeitig (fällt einer aus, bleibt der andere).
   Dort liest jeder mit, deshalb ist alles mit AES-GCM verschlüsselt. Der Schlüssel steht nur im QR-Code und auf den
   gekoppelten Geräten; auch der Kanalname wird daraus berechnet. Nichts wird beim Vermittler gespeichert.
   Anderer oder eigener Vermittler: nur FUNK_SERVER ändern.
   ===================================================================== */
const FUNK_SERVER = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const FUNK_GILT_MS = 2 * 60000;      // ältere Nachrichten verwerfen (sonst könnte jemand mitgeschnittene erneut senden)
const FUNK_PING_MS = 40000;

const funkB64 = b => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const funkVonB64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const funkZufall = n => funkB64(crypto.getRandomValues(new Uint8Array(n)));
const funkSchluesselOk = s => /^[A-Za-z0-9_-]{43}$/.test(s || '');       // 32 Byte
const funkGeht = () => !!(window.WebSocket && window.crypto && crypto.subtle);    // Verschlüsselung gibt es nur über https

/* ---------- MQTT 3.1.1, nur das Nötige (QoS 0) ---------- */
const mqttText = s => { const b = new TextEncoder().encode(s); return [b.length >> 8, b.length & 255, ...b]; };
function mqttPaket(kopf, inhalt){
  const l = []; let n = inhalt.length;
  do { let x = n % 128; n = Math.floor(n / 128); if (n) x |= 128; l.push(x); } while (n);
  return Uint8Array.from([kopf, ...l, ...inhalt]);
}
/* Erstes vollständiges Paket aus dem Puffer: { typ, inhalt, rest } oder null */
function mqttLies(p){
  let n = 0, f = 1, i = 1;
  for (;; i++) { if (i >= p.length) return null; if (i > 4) throw new Error('MQTT-Länge'); n += (p[i] & 127) * f; f *= 128; if (!(p[i] & 128)) break; }
  if (n > 20000) throw new Error('Nachricht zu groß');
  return p.length < i + 1 + n ? null : { typ: p[0] >> 4, inhalt: p.subarray(i + 1, i + 1 + n), rest: p.slice(i + 1 + n) };
}
/* Eine Leitung zu einem Vermittler, verbindet sich selbst neu (2 s, dann doppelt bis 60 s) */
function funkLeitung(server, kanal, empfang, status){
  let ws = null, bereit = false, zu = false, puffer = new Uint8Array(0), gehoert = 0, pause = 2000, neu = 0, ping = 0;
  const senden = b => { try { ws.send(b); } catch(e) {} };
  const setze = b => { if (b !== bereit) { bereit = b; status(); } };
  function trennen(){
    clearInterval(ping); const alt = ws; ws = null; setze(false);
    if (alt) { alt.onopen = alt.onmessage = alt.onclose = alt.onerror = null; try { alt.close(); } catch(e) {} }
    if (!zu) { clearTimeout(neu); neu = setTimeout(verbinden, pause); pause = Math.min(60000, pause * 2); }
  }
  function verbinden(){
    puffer = new Uint8Array(0); gehoert = Date.now();
    try { ws = new WebSocket(server, 'mqtt'); } catch(e) { ws = null; trennen(); return; }
    ws.binaryType = 'arraybuffer';
    ws.onopen = () => senden(mqttPaket(0x10, [...mqttText('MQTT'), 4, 2, 0, 90, ...mqttText('ad' + funkZufall(12))]));
    ws.onclose = ws.onerror = trennen;
    ws.onmessage = e => {
      gehoert = Date.now();
      const n = new Uint8Array(e.data), p = new Uint8Array(puffer.length + n.length); p.set(puffer); p.set(n, puffer.length); puffer = p;
      try {
        for (let x; ws && puffer.length > 1 && (x = mqttLies(puffer));) {
          puffer = x.rest;
          if (x.typ === 2) { if (x.inhalt[1] !== 0) return trennen(); senden(mqttPaket(0x82, [0, 1, ...mqttText(kanal), 0])); }
          else if (x.typ === 9) { if (x.inhalt[2] > 2) return trennen(); pause = 2000; setze(true); }
          else if (x.typ === 3) empfang(x.inhalt.slice(2 + x.inhalt[0] * 256 + x.inhalt[1]));
        }
      } catch(f) { trennen(); }
    };
    ping = setInterval(() => {      // halb offene Leitung (WLAN war weg) erkennen
      if (Date.now() - gehoert > FUNK_PING_MS * 2.2) trennen(); else if (bereit) senden(Uint8Array.of(0xC0, 0));
    }, FUNK_PING_MS);
  }
  verbinden();
  return { bereit: () => bereit, sende: (k, d) => { if (bereit) senden(mqttPaket(0x30, [...mqttText(k), ...d])); return bereit; },
    zu(){ zu = true; clearTimeout(neu); trennen(); } };
}

/* Verschlüsselter Kanal. rolle: 'anzeige' oder 'fern'; empfang(objekt) nur für echte, frische, noch nicht gesehene Nachrichten */
async function funkKanal(schluessel, rolle, empfang, status = () => {}){
  const roh = funkVonB64(schluessel), aes = await crypto.subtle.importKey('raw', roh, 'AES-GCM', false, ['encrypt', 'decrypt']);
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array([...roh, ...new TextEncoder().encode('kanal')])));
  const basis = 'amoleddash/' + funkB64(h.slice(0, 16)), hin = basis + '/b', her = basis + '/r';      // b = Befehl, r = Rückmeldung
  const hoere = rolle === 'anzeige' ? hin : her, rede = rolle === 'anzeige' ? her : hin, zusatz = k => new TextEncoder().encode(k);
  const gesehen = new Map();
  async function rein(b){
    let o;
    try { o = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12), additionalData: zusatz(hoere) }, aes, b.slice(12)))); }
    catch(e) { return; }                                                      // fremd oder verfälscht
    const jetzt = Date.now();
    if (!o || typeof o.n !== 'string' || gesehen.has(o.n)) return;            // kam schon über den anderen Vermittler
    for (const [k, t] of gesehen) if (jetzt - t > FUNK_GILT_MS * 3) gesehen.delete(k);
    gesehen.set(o.n, jetzt);
    empfang(o, Math.abs(jetzt - o.t) <= FUNK_GILT_MS);
  }
  const leitungen = FUNK_SERVER.map(s => funkLeitung(s, hoere, rein, () => status()));
  return {
    bereit: () => leitungen.some(l => l.bereit()),
    async sende(o){
      const iv = crypto.getRandomValues(new Uint8Array(12)), klar = new TextEncoder().encode(JSON.stringify(Object.assign({ n: funkZufall(9), t: Date.now() }, o)));
      const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: zusatz(rede) }, aes, klar)), d = new Uint8Array(12 + c.length);
      d.set(iv); d.set(c, 12);
      return leitungen.map(l => l.sende(rede, d)).some(Boolean);
    },
    zu(){ leitungen.forEach(l => l.zu()); }
  };
}
