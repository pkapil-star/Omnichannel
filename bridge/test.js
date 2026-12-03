// Run: node test.js
import assert from 'node:assert/strict';
import { incoming, muteSessionDumps } from './lib.js';

const ev = (over = {}) => ({ key: { remoteJid: '919999@s.whatsapp.net', fromMe: false }, pushName: 'Sir', message: { conversation: ' Facial price? ' }, ...over });

assert.deepEqual(incoming(ev()), { from: '919999@s.whatsapp.net', name: 'Sir', text: 'Facial price?' });
assert.equal(incoming(ev({ key: { remoteJid: '919999@s.whatsapp.net', fromMe: true } })), null, 'own messages (the bridge replies) are ignored');
assert.equal(incoming(ev({ key: { remoteJid: '123-456@g.us' } })), null, 'groups are ignored');
assert.equal(incoming(ev({ key: { remoteJid: 'status@broadcast' } })), null, 'status updates are ignored');
assert.equal(incoming(ev({ message: { imageMessage: {} } })), null, 'non-text is ignored');
assert.equal(incoming(ev({ message: { conversation: '   ' } })), null, 'blank text is ignored');
assert.equal(incoming(ev({ message: { extendedTextMessage: { text: 'link text' } } })).text, 'link text');
assert.equal(incoming(ev({ pushName: undefined })).name, '919999', 'falls back to the phone number');
assert.equal(incoming(ev({ key: { remoteJid: '55@lid', remoteJidAlt: '919999@s.whatsapp.net' } })).from, '919999@s.whatsapp.net', 'prefers the phone id over @lid');
assert.equal(incoming(ev({ key: { remoteJid: '55@lid' } })).from, '55@lid');
assert.equal(incoming(ev({ message: { conversation: 'x'.repeat(5000) } })).text.length, 4096, 'text is capped to the webhook limit');
const printed = [];
const fake = { info: (...a) => printed.push(a[0]), warn: (...a) => printed.push(a[0]) };
muteSessionDumps(fake);
fake.info('Closing session:', { privKey: 'secret' });
fake.info('Opening session:', {});
fake.warn('Session already closed', {});
fake.info('Removing old closed session:', {});
fake.warn('Decrypted message with closed session.');
fake.info('Migrating session to:', 1);
assert.deepEqual(printed, ['Decrypted message with closed session.', 'Migrating session to:'], 'only the session dumps are muted');
console.log('ok: bridge ignores own/group/status/non-text messages and shapes the webhook body');
