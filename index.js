process.on('unhandledRejection',e=>console.log('Error:',e.message));
process.on('uncaughtException',e=>console.log('Error:',e.message));
const {default:makeWASocket,useMultiFileAuthState,DisconnectReason,fetchLatestBaileysVersion}=require('@whiskeysockets/baileys');
const express=require('express');
const app=express();let sock=null,connected=false;
async function askAI(t,name){
const key=process.env.GEMINI_API_KEY;if(!key)return'ee subiri kidogo';
try{
const p=`Wewe ni Kiongozi Michael Kayanda, unajibu WhatsApp kama mimi mwenyewe kwa nafsi ya kwanza. Kiswahili cha kawaida, kifupi sentensi 1-3, kirafiki, tumia ee/sawa/poa inapofaa. Usiseme wewe ni AI. Usilolijua kuhusu mimi sema subiri kidogo nitakuambia. ${name||'Mtu'} amesema: ${t}`;
const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${key}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({contents:[{parts:[{text:p}]}]})});
const d=await r.json();if(!r.ok){console.log(JSON.stringify(d));return'ee subiri kidogo niko bize';}
return d.candidates?.[0]?.content?.parts?.[0]?.text?.trim()||'ee sema';
}catch(e){return'ee subiri kidogo niko bize';}
}
async function start(){
const{state,saveCreds}=await useMultiFileAuthState('auth_info');
let version;try{version=(await fetchLatestBaileysVersion()).version;}catch{}
sock=makeWASocket({version,auth:state,browser:['Ubuntu','Chrome','20.0.04'],markOnlineOnConnect:true});
sock.ev.on('creds.update',saveCreds);
sock.ev.on('connection.update',async({connection,lastDisconnect})=>{
if(connection==='open'){connected=true;console.log('Imeunganishwa');await sock.sendPresenceUpdate('available');setInterval(()=>sock.sendPresenceUpdate('available').catch(()=>{}),20000);}
if(connection==='close'){connected=false;if(lastDisconnect?.error?.output?.statusCode!==DisconnectReason.loggedOut)start();}
});
sock.ev.on('messages.upsert',async({messages,type})=>{
if(type!=='notify')return;const m=messages[0];
if(!m.message||m.key.fromMe)return;
const jid=m.key.remoteJid;
if(jid==='status@broadcast'){await sock.readMessages([m.key]).catch(()=>{});return;}
const text=(m.message.conversation||m.message.extendedTextMessage?.text||'').trim();
if(!text)return;
const myNum=sock.user.id.split(':')[0].split('@')[0];
const tagged=(m.message.extendedTextMessage?.contextInfo?.mentionedJid||[]).some(x=>x.startsWith(myNum));
if(jid.endsWith('@g.us')){await sock.sendPresenceUpdate('composing',jid).catch(()=>{});setTimeout(()=>sock.sendPresenceUpdate('paused',jid).catch(()=>{}),3000);if(!tagged)return;}
await sock.sendPresenceUpdate('composing',jid);
await new Promise(r=>setTimeout(r,2000));
await sock.sendMessage(jid,{text:await askAI(text,m.pushName)},{quoted:m});
await sock.sendPresenceUpdate('available',jid).catch(()=>{});
});
}
app.get('/',(req,res)=>res.send(connected?'Bot iko hai':'Bot inawaka'));
app.get('/test',async(req,res)=>res.send(await askAI('habari, uko poa?','Test')));
app.get('/pair',async(req,res)=>{
const n=(req.query.number||'').replace(/\D/g,'');
if(connected)return res.send('Tayari imeunganishwa');
try{await new Promise(r=>setTimeout(r,3000));res.send('Pairing code: '+await sock.requestPairingCode(n));}catch(e){res.send('Error: '+e.message);}
});
app.listen(process.env.PORT||8080,()=>console.log('Server imewaka'));
start();
