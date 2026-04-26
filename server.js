require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const jwt = require('jsonwebtoken');

const authRoutes = require('./src/routes/auth');
const livraisonsRoutes = require('./src/routes/livraisons');
const messagesRoutes = require('./src/routes/messages');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: '*', methods: ['GET', 'POST'] }
});

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/livraisons', livraisonsRoutes);
app.use('/api/messages', messagesRoutes);

app.get('/health', (req, res) => res.json({ status: 'OK' }));

const connectedUsers = {};

io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error('Auth error'));
    try {
        const user = jwt.verify(token, process.env.JWT_SECRET);
        socket.user = user;
        next();
    } catch {
        next(new Error('Auth error'));
    }
});

io.on('connection', (socket) => {
    connectedUsers[socket.user.id] = socket.id;
    socket.join(`user_${socket.user.id}`);
    console.log(`User connected: ${socket.user.login} (${socket.user.role})`);

    socket.on('send_message', (data) => {
        const { receiver_id, contenu, nocde, type } = data;
        const messagePayload = {
            sender_id: socket.user.id,
            sender_nom: `${socket.user.nom} ${socket.user.prenom}`,
            receiver_id,
            contenu,
            nocde,
            type: type || 'info',
            created_at: new Date().toISOString()
        };
        io.to(`user_${receiver_id}`).emit('new_message', messagePayload);
        socket.emit('message_sent', messagePayload);
    });

    socket.on('delivery_updated', (data) => {
        io.emit('delivery_status_changed', data);
    });

    socket.on('disconnect', () => {
        delete connectedUsers[socket.user.id];
        console.log(`User disconnected: ${socket.user.login}`);
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
