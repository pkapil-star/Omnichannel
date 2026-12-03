// OmniDesk WhatsApp bridge: links the owner's WhatsApp (like WhatsApp Web) to the AWS backend.
//   customer -> WhatsApp -> this bridge -> POST /webhook/whatsapp -> worker -> gate
//   gate says auto_reply -> send Lambda queues the reply -> this bridge polls GET /bridge/outbox -> WhatsApp -> POST /bridge/ack
// Demo mode starts OFF. While off, incoming messages are ignored and no reply is sent. Type on / off / status here.
import readline from 'node:readline';
import makeWASocket, { useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } from '@whiskeysockets/baileys';
import qrcode from 'qrcode-terminal';
import pino from 'pino';
import { incoming, muteSessionDumps } from './lib.js';

muteSessionDumps();  // keep WhatsApp session keys out of the terminal (and out of screenshots)

const { API_URL, SIMULATOR_SECRET } = process.env;
if (!API_URL || !SIMULATOR_SECRET) {
  console.error('Missing API_URL or SIMULATOR_SECRET. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

const log = (...a) => console.log(new Date().toLocaleTimeString('en-IN'), ...a);
let demo = process.env.DEMO_MODE === 'on';
let sock;
let connected = false;
let busy = false;

async function api(method, path, body) {
  const r = await fetch(API_URL.replace(/\/$/, '') + path, {
    method,
    headers: { 'x-simulator-secret': SIMULATOR_SECRET, 'content-type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`${method} ${path} -> ${r.status}`);
  return r.json();
}

async function connect() {
  const { state, saveCreds } = await useMultiFileAuthState('auth');
  const { version } = await fetchLatestBaileysVersion();
  // markOnlineOnConnect false keeps WhatsApp notifying the phone as usual
  sock = makeWASocket({ version, auth: state, logger: pino({ level: 'silent' }), browser: ['OmniDesk bridge', 'Chrome', '1.0'], markOnlineOnConnect: false });
  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
    if (qr) {
      log('Scan this QR with your phone: WhatsApp > Linked devices > Link a device');
      qrcode.generate(qr, { small: true });
    }
    if (connection === 'open') { connected = true; log('WhatsApp connected. Demo mode is', demo ? 'ON' : 'OFF'); }
    if (connection === 'close') {
      connected = false;
      if (lastDisconnect?.error?.output?.statusCode === DisconnectReason.loggedOut) {
        log('Logged out. Delete the bridge/auth folder and start again to scan a new QR.');
        process.exit(1);
      }
      log('Connection closed, reconnecting...');
      setTimeout(() => connect().catch((e) => log('reconnect failed:', e.message)), 2000);
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;  // history sync etc., not a new message
    for (const m of messages) {
      const msg = incoming(m);
      if (!msg) continue;
      if (!demo) { log(`ignored message from ${msg.name} (demo mode is OFF)`); continue; }
      try {
        await api('POST', '/webhook/whatsapp', msg);
        log(`received from ${msg.name}: ${msg.text.slice(0, 60)}`);
      } catch (e) { log('could not forward message:', e.message); }
    }
  });
}

// Approved replies leave AWS only through the gated send Lambda; the bridge just delivers what is in the outbox.
async function pump() {
  if (!demo || !connected || busy) return;
  busy = true;
  try {
    const { messages } = await api('GET', '/bridge/outbox');
    for (const m of messages) {
      await sock.sendMessage(m.to, { text: m.text });
      await api('POST', '/bridge/ack', { receipt: m.receipt, conversationId: m.conversationId, messageId: m.messageId });
      log(`replied to ${m.to.split('@')[0]}: ${m.text.slice(0, 60)}`);
    }
  } catch (e) { log('outbox error:', e.message); }
  busy = false;
}

readline.createInterface({ input: process.stdin }).on('line', (line) => {
  const cmd = line.trim().toLowerCase();
  if (cmd === 'on' || cmd === 'off') { demo = cmd === 'on'; log('Demo mode', demo ? 'ON: messages are forwarded and replies are sent' : 'OFF: everything is ignored'); }
  else if (cmd === 'status') log('Demo mode', demo ? 'ON' : 'OFF', '| WhatsApp', connected ? 'connected' : 'not connected');
  else if (cmd) log('Commands: on, off, status');
});

setInterval(pump, 3000);
connect().catch((e) => { log('start failed:', e.message); process.exit(1); });
log('Bridge starting. Type "on" to start the demo, "off" to stop, "status" to check.');
