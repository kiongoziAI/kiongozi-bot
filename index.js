async function start(){
const{state,saveCreds}=await useMultiFileAuthState('auth_info');
let version;try{version=(await fetchLatestBaileysVersion()).version;}catch{}
sock=makeWASocket({version,auth:state,browser:['Ubuntu','Chrome','20.0.04'],markOnlineOnConnect:true});
sock.ev.on('creds.update',saveCreds);
sock.ev.on('connection.update',async({connection,lastDisconnect})=>{
if(connection==='open'){connected=true;console.log('Imeunganishwa');
await sock.sendPresenceUpdate('available');
setInterval(()=>sock.sendPresenceUpdate('available').catch(()=>{}),20000);}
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
if(jid.endsWith('@g.us')){
await sock.sendPresenceUpdate('composing',jid).catch(()=>{});
setTimeout(()=>sock.sendPresenceUpdate('paused',jid).catch(()=>{}),3000);
if(!tagged)return;
}
await sock.sendPresenceUpdate('composing',jid);
await new Promise(r=>setTimeout(r,2000));
await sock.sendMessage(jid,{text:await askAI(text,m.pushName)},{quoted:m});
await sock.sendPresenceUpdate('available',jid).catch(()=>{});
});
}app.get('/',(req,res)=>res.send(connected?'Bot iko hai':'Bot inawaka'));
app.get('/test',async(req,res)=>res.send(await askAI('habari, uko poa?','Test')));
app.get('/pair',async(req,res)=>{
const n=(req.query.number||'').replace(/\D/g,'');
if(connected)return res.send('Tayari imeunganishwa');
try{
await new Promise(r=>setTimeout(r,3000));
res.send('Pairing code: '+await sock.requestPairingCode(n));
}catch(e){res.send('Error: '+e.message);}
});
app.listen(process.env.PORT||8080,()=>console.log('Server imewaka'));
start();
