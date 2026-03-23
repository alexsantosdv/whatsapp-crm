const express = require('express');
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode');
const path = require('path');
const fs = require('fs');
const cron = require('node-cron');
const admin = require('firebase-admin');
const cors = require('cors');

function loadServiceAccount() {
    if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
        try {
            return JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
        } catch (error) {
            throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON invalido.');
        }
    }

    const candidates = [
        path.join(__dirname, 'serviceAccountKey.json'),
        path.join(__dirname, 'serviceaccountkey.json.json')
    ];

    for (const candidate of candidates) {
        if (fs.existsSync(candidate)) {
            return require(candidate);
        }
    }

    throw new Error('Arquivo de credenciais do Firebase não encontrado.');
}

const serviceAccount = loadServiceAccount();

admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    databaseURL: 'https://sistemagerenciamento-54a16.firebaseio.com'
});

const db = admin.firestore();
const app = express();
const PORT = process.env.PORT || 3000;

const sessions = {};
const SESSIONS_DIR = process.env.WHATSAPP_SESSIONS_DIR || path.join(__dirname, 'sessions');
const MAX_AUTOMATED_MESSAGES_PER_USER_PER_DAY = 25;
const MIN_DELAY_MS = 15000;
const MAX_DELAY_MS = 45000;

if (!fs.existsSync(SESSIONS_DIR)) {
    fs.mkdirSync(SESSIONS_DIR, { recursive: true });
}

const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);

app.use(cors({
    origin(origin, callback) {
        if (!origin || origin === 'null') {
            callback(null, true);
            return;
        }

        const isLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
        if (isLocalhost || allowedOrigins.includes(origin)) {
            callback(null, true);
            return;
        }

        callback(new Error('Origem não autorizada pelo servidor.'));
    }
}));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

async function requireFirebaseAuth(req, res, next) {
    try {
        const authHeader = req.headers.authorization || '';
        if (!authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ error: 'Token de autenticação ausente.' });
        }

        const idToken = authHeader.slice(7);
        const decodedToken = await admin.auth().verifyIdToken(idToken);
        req.authUserId = decodedToken.uid;
        next();
    } catch (error) {
        console.error('Falha ao validar token Firebase:', error.message);
        res.status(401).json({ error: 'Token de autenticação inválido.' });
    }
}

function ensureAuthorizedUserId(req, userId) {
    return req.authUserId && req.authUserId === userId;
}

function parseLocalDate(dateString) {
    if (!dateString) return null;
    const date = new Date(`${dateString}T00:00:00`);
    return Number.isNaN(date.getTime()) ? null : date;
}

function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function getRandomDelay() {
    return Math.floor(Math.random() * (MAX_DELAY_MS - MIN_DELAY_MS + 1)) + MIN_DELAY_MS;
}

function formatWhatsappNumber(number) {
    return `${String(number || '').replace(/\D/g, '')}@c.us`;
}

function hasOptIn(client) {
    return client.whatsappOptIn !== false;
}

function wasAlreadyNotifiedToday(client, today) {
    if (!client.lastAutomatedNotificationDate?.toDate) {
        return false;
    }

    return client.lastAutomatedNotificationDate.toDate().toDateString() === today.toDateString();
}

async function sendMessageWithGuards(session, to, message) {
    const formattedNumber = formatWhatsappNumber(to);
    if (!formattedNumber || formattedNumber === '@c.us') {
        throw new Error('Numero invalido. Use no formato 5511999999999.');
    }

    const numberId = await session.client.getNumberId(formattedNumber);
    if (!numberId || !numberId._serialized) {
        throw new Error('Numero nao encontrado no WhatsApp. Use DDI + DDD + numero, por exemplo 5511999999999.');
    }

    await session.client.sendMessage(numberId._serialized, message);
}

async function countUserMessagesToday(userId, today) {
    const startOfDay = new Date(today);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(today);
    endOfDay.setHours(23, 59, 59, 999);

    const snapshot = await db.collection('whatsappNotificationLogs')
        .where('userId', '==', userId)
        .where('createdAt', '>=', startOfDay)
        .where('createdAt', '<=', endOfDay)
        .get();

    return snapshot.size;
}

async function logNotification(userId, clientId, phoneNumber, mode) {
    await db.collection('whatsappNotificationLogs').add({
        userId,
        clientId,
        phoneNumber,
        mode,
        createdAt: admin.firestore.FieldValue.serverTimestamp()
    });
}

function buildClientMessage(template, client, dueDate) {
    return template
        .replace(/{client}/g, client.name || '')
        .replace(/{username}/g, client.username || '')
        .replace(/{password}/g, client.password || '')
        .replace(/{application}/g, client.application || '')
        .replace(/{server}/g, client.server || '')
        .replace(/{macAddress}/g, client.macAddress || '')
        .replace(/{key}/g, client.key || '')
        .replace(/{price}/g, `R$ ${Number(client.price || 0).toFixed(2).replace('.', ',')}`)
        .replace(/{screens}/g, client.screens || '')
        .replace(/{dueDate}/g, dueDate.toLocaleDateString('pt-BR'))
        .replace(/{whatsappNumber}/g, client.phoneNumber || '');
}

function getDefaultReminderTemplate() {
    return 'Olá {client}, sua assinatura vence hoje ({dueDate}) no valor de {price}. Por favor, regularize seu pagamento.';
}

function createWhatsAppClient(userId) {
    const client = new Client({
        authStrategy: new LocalAuth({
            clientId: userId,
            dataPath: SESSIONS_DIR
        }),
        puppeteer: {
            args: ['--no-sandbox', '--disable-setuid-sandbox']
        }
    });

    sessions[userId] = {
        client,
        status: 'initializing',
        qrCode: null,
        lastSendAt: 0
    };

    client.on('qr', async qr => {
        try {
            sessions[userId].qrCode = await qrcode.toDataURL(qr);
            sessions[userId].status = 'qr_ready';
        } catch (error) {
            console.error('Erro ao gerar QR Code:', error);
        }
    });

    client.on('ready', () => {
        sessions[userId].status = 'ready';
        sessions[userId].qrCode = null;
        console.log(`WhatsApp conectado para ${userId}.`);
    });

    client.on('disconnected', reason => {
        console.log(`WhatsApp desconectado para ${userId}: ${reason}`);
        delete sessions[userId];
    });

    client.on('auth_failure', message => {
        console.error(`Falha de autenticação para ${userId}:`, message);
        delete sessions[userId];
    });

    return client;
}

app.post('/api/whatsapp/connect', requireFirebaseAuth, async (req, res) => {
    try {
        const { userId } = req.body;

        if (!userId) {
            return res.status(400).json({ error: 'User ID é obrigatório.' });
        }

        if (!ensureAuthorizedUserId(req, userId)) {
            return res.status(403).json({ error: 'Acesso negado para este usuário.' });
        }

        if (sessions[userId]?.status === 'ready') {
            return res.json({ status: 'ready' });
        }

        if (!sessions[userId]) {
            const client = createWhatsAppClient(userId);
            await client.initialize();
        }

        res.json({ status: sessions[userId]?.status || 'initializing' });
    } catch (error) {
        console.error('Erro ao conectar WhatsApp:', error);
        res.status(500).json({ error: 'Erro interno do servidor.', details: error.message });
    }
});

app.get('/api/whatsapp/status/:userId', requireFirebaseAuth, (req, res) => {
    const { userId } = req.params;

    if (!ensureAuthorizedUserId(req, userId)) {
        return res.status(403).json({ error: 'Acesso negado para este usuário.' });
    }

    const session = sessions[userId];

    if (!session) {
        return res.json({ status: 'disconnected' });
    }

    res.json({
        status: session.status,
        qrCode: session.qrCode
    });
});

app.post('/api/whatsapp/send-message', requireFirebaseAuth, async (req, res) => {
    try {
        const { userId, to, message } = req.body;

        if (!userId || !to || !message) {
            return res.status(400).json({ error: 'userId, to e message são obrigatórios.' });
        }

        if (!ensureAuthorizedUserId(req, userId)) {
            return res.status(403).json({ error: 'Acesso negado para este usuário.' });
        }

        const session = sessions[userId];
        if (!session || session.status !== 'ready') {
            return res.status(400).json({ error: 'WhatsApp não conectado para este usuário.' });
        }

        await sendMessageWithGuards(session, to, message);
        await logNotification(userId, null, to, 'manual');

        res.json({ success: true, message: 'Mensagem enviada com sucesso.' });
    } catch (error) {
        console.error('Erro ao enviar mensagem manual:', error);
        res.status(500).json({ error: 'Erro ao enviar mensagem.', details: error.message });
    }
});

app.post('/api/whatsapp/disconnect', requireFirebaseAuth, async (req, res) => {
    try {
        const { userId } = req.body;

        if (!userId) {
            return res.status(400).json({ error: 'User ID é obrigatório.' });
        }

        if (!ensureAuthorizedUserId(req, userId)) {
            return res.status(403).json({ error: 'Acesso negado para este usuário.' });
        }

        const session = sessions[userId];
        if (!session?.client) {
            return res.status(404).json({ error: 'Nenhuma sessão ativa para este usuário.' });
        }

        await session.client.destroy();
        delete sessions[userId];

        const sessionPath = path.join(SESSIONS_DIR, `session-${userId}`);
        if (fs.existsSync(sessionPath)) {
            fs.rmSync(sessionPath, { recursive: true, force: true });
        }

        res.json({ success: true, message: 'Sessão desconectada com sucesso.' });
    } catch (error) {
        console.error('Erro ao desconectar WhatsApp:', error);
        res.status(500).json({ error: 'Erro ao desconectar.', details: error.message });
    }
});

cron.schedule('0 * * * *', async () => {
    console.log('Verificando vencimentos com modo conservador de envio...');

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    try {
        const usersSnapshot = await db.collection('users')
            .where('enableDueDateNotifications', '==', true)
            .get();

        for (const userDoc of usersSnapshot.docs) {
            const userId = userDoc.id;
            const session = sessions[userId];

            if (!session || session.status !== 'ready') {
                continue;
            }

            const sentToday = await countUserMessagesToday(userId, today);
            if (sentToday >= MAX_AUTOMATED_MESSAGES_PER_USER_PER_DAY) {
                console.warn(`Limite diário alcançado para ${userId}.`);
                continue;
            }

            const messageSnapshot = await db.collection('whatsappMessages')
                .where('userId', '==', userId)
                .limit(1)
                .get();

            const template = messageSnapshot.empty
                ? getDefaultReminderTemplate()
                : messageSnapshot.docs[0].data().message || getDefaultReminderTemplate();

            const clientsSnapshot = await db.collection('clients')
                .where('userId', '==', userId)
                .get();

            let processedToday = sentToday;

            for (const clientDoc of clientsSnapshot.docs) {
                if (processedToday >= MAX_AUTOMATED_MESSAGES_PER_USER_PER_DAY) {
                    break;
                }

                const client = clientDoc.data();
                const dueDate = parseLocalDate(client.dueDate);

                if (!dueDate || dueDate.toDateString() !== today.toDateString()) {
                    continue;
                }

                if (!client.phoneNumber || !hasOptIn(client) || wasAlreadyNotifiedToday(client, today)) {
                    continue;
                }

                const messageBody = buildClientMessage(template, client, dueDate);

                try {
                    await delay(getRandomDelay());
                    await sendMessageWithGuards(session, client.phoneNumber, messageBody);

                    await clientDoc.ref.update({
                        lastAutomatedNotificationDate: admin.firestore.FieldValue.serverTimestamp()
                    });

                    await logNotification(userId, clientDoc.id, client.phoneNumber, 'automatic_due_date');
                    processedToday += 1;
                    console.log(`Lembrete enviado para ${client.name || clientDoc.id}.`);
                } catch (error) {
                    console.error(`Falha ao enviar para ${client.name || clientDoc.id}:`, error.message);
                }
            }
        }
    } catch (error) {
        console.error('Erro durante o cron de vencimentos:', error);
    }
});

app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
});
