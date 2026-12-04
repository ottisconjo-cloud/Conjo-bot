const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const pino = require('pino');
const fs = require('fs');
const path = require('path');
const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;
app.get('/', (req,res)=>res.send('CONJO BOT online'));
app.listen(PORT, ()=>console.log('Web '+PORT));
const PREFIX = '.';
const DONO = '258840000000';
async function start(){
  const { state, saveCreds } = await useMultiFileAuthState('./sessao');
  const { version } = await fetchLatestBaileysVersion();
  const sock = makeWASocket({ version, auth: state, logger: pino({level:'silent'}), printQRInTerminal:false });
  if(!fs.existsSync('./sessao') || fs.readdirSync('./sessao').length===0){
    const code = await sock.requestPairingCode('258840000000');
    console.log('CODIGO PAREAMENTO:', code);
  }
  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', (u)=>{
    const { connection, lastDisconnect } = u;
    if(connection==='open') console.log('CONJO conectado!');
    if(connection==='close'){
      const code = lastDisconnect?.error?.output?.statusCode;
      if(code!==DisconnectReason.loggedOut) start();
    }
  });
  sock.ev.on('messages.upsert', async ({messages})=>{
    for(const msg of messages){
      if(!msg.message || msg.key.fromMe) continue;
      const from = msg.key.remoteJid;
      const texto = (msg.message.conversation || msg.message.extendedTextMessage?.text || '').trim();
      if(!texto.startsWith(PREFIX)) continue;
      const cmd = texto.slice(1).split(' ')[0].toLowerCase();
      const args = texto.split(' ').slice(1).join(' ');
      if(cmd==='ping') await sock.sendMessage(from,{text:'Pong! CONJO BOT ativo'},{quoted:msg});
      else if(cmd==='menu') await sock.sendMessage(from,{text:'*CONJO BOT*\n\n.ping - testar\n.oi - saudacao\n.info - info do bot\n\nFeito por Ottis Conjo'},{quoted:msg});
      else if(cmd==='oi'||cmd==='ola') await sock.sendMessage(from,{text:'Ola! Eu sou o CONJO BOT. Escreve .menu'},{quoted:msg});
      else if(cmd==='info') await sock.sendMessage(from,{text:'CONJO BOT v1\nWhatsApp Bot em Node.js'},{quoted:msg});
    }
  });
}
start();
