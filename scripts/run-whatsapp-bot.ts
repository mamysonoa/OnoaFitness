import makeWASocket, { 
  DisconnectReason, 
  useMultiFileAuthState 
} from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import qrcode from 'qrcode-terminal';
import pino from 'pino';
import * as path from 'path';
import * as dotenv from 'dotenv';

// Charger les variables d'environnement depuis .env.local
dotenv.config({ path: '.env.local' });

const N8N_WEBHOOK_URL = process.env.N8N_WEBHOOK_WHATSAPP_PROD_URL || 'https://n8n-5s3f.onrender.com/webhook/whatsapp-webhook';
const BOT_NUMBER = process.env.WHATSAPP_BOT_NUMBER || '2250101352836';

console.log('---------------------------------------------------------');
console.log('🤖 DÉMARRAGE DU BOT WHATSAPP ONOA FITNESS');
console.log(`Bot Number : +${BOT_NUMBER}`);
console.log(`n8n Webhook : ${N8N_WEBHOOK_URL}`);
console.log('---------------------------------------------------------');

async function startWhatsAppBot() {
  const sessionDir = path.join(process.cwd(), 'whatsapp_session');
  const { state, saveCreds } = await useMultiFileAuthState(sessionDir);

  const sock = makeWASocket({
    auth: state,
    logger: pino({ level: 'silent' }),
    printQRInTerminal: false,
  });

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      console.log('\n=== ASSOCIEZ VOTRE TÉLÉPHONE ===');
      console.log(`Pour lier le numéro +${BOT_NUMBER} :`);
      console.log('1. Ouvrez WhatsApp sur votre téléphone.');
      console.log('2. Allez dans Appareils Connectés -> Lier un appareil.');
      console.log('3. Scannez le QR Code ci-dessous :');
      qrcode.generate(qr, { small: true });
    }

    if (connection === 'close') {
      const shouldReconnect = (lastDisconnect?.error as Boom)?.output?.statusCode !== DisconnectReason.loggedOut;
      console.log('\n[WhatsApp] Connexion fermée. Reconnexion en cours...', shouldReconnect);
      if (shouldReconnect) {
        startWhatsAppBot();
      } else {
        console.log('\n❌ Déconnecté. Veuillez supprimer le dossier "whatsapp_session" et relancer.');
      }
    } else if (connection === 'open') {
      console.log('\n✅ Connexion établie avec succès ! Le bot WhatsApp est à l\'écoute.');
    }
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('messages.upsert', async (m) => {
    if (m.type !== 'notify') return;

    for (const msg of m.messages) {
      if (msg.key.fromMe) continue;

      const senderJid = msg.key.remoteJid;
      const senderPhone = senderJid?.split('@')[0];
      const textMessage = msg.message?.conversation || 
                          msg.message?.extendedTextMessage?.text || 
                          '';

      if (!textMessage) continue;

      console.log(`\n📬 Message de +${senderPhone} : "${textMessage}"`);

      // Gérer l'inverted flow (code d'activation ONOA-XXXX)
      if (textMessage.trim().toUpperCase().startsWith('ONOA-')) {
        const secretCode = textMessage.trim().toUpperCase();
        console.log(`🔑 Code d'activation reçu : ${secretCode}`);

        try {
          console.log(`📤 Envoi de la demande d'activation à n8n (${N8N_WEBHOOK_URL})...`);
          
          const response = await fetch(N8N_WEBHOOK_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              phone: senderPhone,
              message: secretCode,
              timestamp: Date.now()
            })
          });

          if (response.ok) {
            console.log('✅ Activation validée par n8n.');
            await sock.sendMessage(senderJid!, { 
              text: `🦾 *ONOA Fitness* : Connexion validée avec succès ! Vous pouvez retourner sur l'application. Bienvenue dans l'élite.` 
            });
          } else {
            const errText = await response.text();
            console.log(`⚠️ Échec de validation n8n : ${response.status} - ${errText}`);
            await sock.sendMessage(senderJid!, { 
              text: `⚠️ Le code *${secretCode}* n'a pas pu être validé. Veuillez vérifier le code affiché sur l'application ONOA et réessayer.` 
            });
          }
        } catch (error) {
          console.error('❌ Erreur de requête vers le webhook n8n :', error);
          await sock.sendMessage(senderJid!, { 
            text: `🔧 Une erreur technique temporaire est survenue. Veuillez réessayer dans quelques instants.` 
          });
        }
      }
    }
  });
}

startWhatsAppBot().catch(err => {
  console.error('Fatal Bot Error:', err);
});
