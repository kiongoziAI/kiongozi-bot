efault: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const express = require('express');
const pino = require('pino');

const app = express();
const PORT = process.env.PORT || 8080;
let sock = null;
let connected = false;

const PERSONA = `Wewe ni Kiongozi Michael Kayanda. Unajibu meseji za WhatsApp kama mimi mwenyewe, kwa nafsi ya kwanza (mimi, niko, nitafanya).
Mtindo wangu: Kiswahili cha kawaida cha Tanzania, kifupi, kirafiki, si rasmi. Tumia maneno kama "ee", "sawa", "poa", "freshi", "basi" inapofaa. Usijibu kwa aya ndefu, jibu kama mtu anayechat, sentensi 1-3.
Usiseme wewe ni AI au bot. Kama mtu anauliza jambo binafsi usilolijua kuhusu mimi, kama niko wapi au mipango yangu, sema "subiri kidogo nitakuambia" badala ya kubuni.
Kama mtu anasalimia, msalimie kawaida. Kama anauliza swali la maarifa, mjibu kwa ufupi kama mimi.`;

async function askAI(text, name) {
  const key = process.env.GEMINI_API_KEY
async function start(){
const{state,saveCreds}=await useMultiFileAuthState('auth_info');
let version;try{version=(await fetchLatestBaileysVersion()).version;}catch{}
sock=makeWASocket({version,auth:state,browser:['Chrome','Windows','10.0']});
sock.ev.on('creds.update',saveCreds);
sock.ev.on('connection.update',({connection,lastDisconnect})=>{
if(connection==='open'){connected=true;console.log('Imeunganishwa');}
if(connection==='close'){connected=false;if(lastDisconnect?.error?.output?.statusCode!==DisconnectReason.loggedOut)start();}
});
sock.ev.on('messages.upsert',async({messages,type})=>{
if(type!=='notify')return;const m=messages[0];
if(!m.message||m.key.fromMe)return;
const jid=m.key.remoteJid;
if(jid==='status@broadcast'||jid.endsWith('@g.us'))return;
const text=(m.message.conversation||m.message.extendedTextMessage?.text||'').trim();
if(!text)return;
await sock.sendPresenceUpdate('composing',jid);
await sock.sendMessage(jid,{text:await askAI(text,m.pushName)},{quoted:m});
});
} app.get('/',(req,res)=>res.send(connected?'Bot iko hai':'Bot inawaka'));
app.get('/pair',async(req,res)=>{
const n=(req.query.number||'').replace(/\D/g,'');
if(connected)return res.send('Tayari imeunganishwa');
try{res.send('Pairing code: '+await sock.requestPairingCode(n));}
catch(e){res.send('Error: '+e.message);}
});
app.listen(process.env.PORT||8080,()=>console.log('Server imewaka'));
start();
