// Pure helpers for the bridge, kept apart from the WhatsApp socket so they can be tested without a phone.

const textOf = (m) => m.message?.conversation || m.message?.extendedTextMessage?.text || '';

/**
 * A WhatsApp message event -> the webhook body {from, name, text}, or null when it must be ignored:
 * my own messages (replies the bridge sent), groups, status updates, channels, and anything that is not plain text.
 */
export function incoming(m) {
  const key = m.key || {};
  const jid = key.remoteJid || '';
  if (key.fromMe || !jid || jid.endsWith('@g.us') || jid.endsWith('@broadcast') || jid.endsWith('@newsletter')) return null;
  const text = textOf(m).trim();
  if (!text) return null;
  // WhatsApp now sometimes identifies a sender by an anonymous @lid id; prefer the phone-number id so one person stays one conversation
  const from = key.remoteJidAlt?.endsWith('@s.whatsapp.net') ? key.remoteJidAlt : jid;
  const phone = from.split('@')[0].split(':')[0];
  return { from, name: (m.pushName || phone).slice(0, 128), text: text.slice(0, 4096) };
}

// libsignal (inside Baileys) prints whole session records, private keys included, when a chat session changes.
const SESSION_DUMPS = ['Closing session:', 'Opening session:', 'Removing old closed session:', 'Session already closed'];

/** Drops only those session dumps from console.info / console.warn; every other message still prints. */
export function muteSessionDumps(con = console) {
  for (const level of ['info', 'warn']) {
    const original = con[level].bind(con);
    con[level] = (first, ...rest) => {
      if (typeof first === 'string' && SESSION_DUMPS.some((p) => first.startsWith(p))) return;
      original(first, ...rest);
    };
  }
}
