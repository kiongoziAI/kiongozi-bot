const express = require('express');
const pino = require('pino');
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');

const app = express();
let sock = null;
let botOn = true;
const history = {};

async function askAI(jid, text) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return 'niko hapa, sema';
  history[jid] = history[jid] || [];
  history[jid].push({ role: 'user', parts: [{ text }] });
  history[jid] = history[jid].slice(-10);
  const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=' + key, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: 'Wewe ni Kiongozi, unachati WhatsApp kama mtu wa kawaida, sio bot. Jibu kwa lugha aliyotumia mtu, Kiswahili au Kiingereza cha mtaani. Jibu fupi, sentensi 1-2, usiwe rasmi. Mtu akiomba picha yako, kataa kwa ujanja, sema baadaye. Usiseme kamwe wewe ni AI au bot.' }] },
      contents: history[jid]
    })
  });
  const data = await res.json();
  const reply = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || 'sawa';
  history[jid].push({ role: 'model', parts: [{ text: reply }] });
  return reply;
}

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('session');
  const { version } = await fetchLatestBaileysVersion();
  sock = makeWASocket({
    version,
    auth: state,
    logger: pino({ level: 'silent' }),
    markOnlineOnConnect: true,
    browser: ['Ubuntu', 'Chrome', '20.0.04']
  });
  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', async (u) => {
    if (u.connection === 'open') {
      console.log('Bot imeunganishwa');
      await sock.sendPresenceUpdate('available');
    }
    if (u.connection === 'close') {
      const code = u.lastDisconnect?.error?.output?.statusCode;
      if (code !== DisconnectReason.loggedOut) startBot();
    }
  });
  sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages[0];
    if (!msg.message) return;
    const jid = msg.key.remoteJid;
    const text = msg.message.conversation || msg.message.extendedTextMessage?.text || '';
    if (msg.key.fromMe) {
      if (text === '.off') botOn = false;
      if (text === '.on') botOn = true;
      return;
    }
    if (!botOn) return;
    if (jid.endsWith('@g.us') || jid === 'status@broadcast') return;
    if (!text) return;
    await sock.sendPresenceUpdate('available', jid);
    await sock.readMessages([msg.key]);
    await sock.sendPresenceUpdate('composing', jid);
    const reply = await askAI(jid, text);
    await new Promise(r => setTimeout(r, 2000 + Math.random() * 3000));
    await sock.sendPresenceUpdate('paused', jid);
    await sock.sendMessage(jid, { text: reply }, { quoted: msg });
  });
}

app.get('/', (req, res) => res.send('Bot inafanya kazi. Tumia /pair?number=2557XXXXXXXX kupata code.'));
app.get('/pair', async (req, res) => {
  const number = (req.query.number || '').replace(/[^0-9]/g, '');
  if (!number) return res.send('Weka namba: /pair?number=2557XXXXXXXX');
  if (sock.authState.creds.registered) return res.send('Tayari imeunganishwa');
  const code = await sock.requestPairingCode(number);
  res.send('Pairing code yako: ' + code);
});

app.listen(process.env.PORT || 3000, () => console.log('Server imewaka'));
startBot();
