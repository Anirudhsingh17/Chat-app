require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const connectDB = require('./config/db');
const { connectRedis } = require('./config/redis');
const Message = require('./models/Message');
const User = require('./models/User');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: '*',
        methods: ['GET', 'POST'],
    },
});

// Middlewares
app.use(express.json());
app.use(cors());
app.use(helmet());
app.use(compression());

// Logger
app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
});

// Database Connections
connectDB();
connectRedis();

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/chat', require('./routes/chat'));

// Socket.IO logic
const onlineUsers = new Map(); // Store as userId -> socketId

io.on('connection', (socket) => {
    console.log('New connection:', socket.id);

    socket.on('join', (userId) => {
        console.log('SERVER: User joined:', userId, 'with socket:', socket.id);
        onlineUsers.set(userId, socket.id);
        // Emit to the user who just joined so they get the initial list immediately
        socket.emit('online_users', Array.from(onlineUsers.keys()));
        // Broadcast to everyone else that a new user is online
        io.emit('online_users', Array.from(onlineUsers.keys()));
        console.log('SERVER: Online users:', Array.from(onlineUsers.keys()));
    });

    socket.on('get_online_users', () => {
        console.log('SERVER: Request for online users from', socket.id);
        socket.emit('online_users', Array.from(onlineUsers.keys()));
    });

    socket.on('send_message', async (data) => {
        const { receiverId, senderId, content, conversationId, tempId } = data;
        console.log('SERVER: send_message from', senderId, 'to', receiverId, 'tempId:', tempId);

        try {
            const newMessage = await Message.create({
                conversationId,
                senderId,
                receiverId,
                content,
            });

            const response = { ...newMessage.toObject(), tempId };

            // Invalidate Redis Cache
            const { redisClient, getIsRedisConnected } = require('./config/redis');
            if (getIsRedisConnected()) {
                await redisClient.del(`chat:${conversationId}`);
            }

            // 1. Send confirmation back to the sender
            socket.emit('receive_message', response);

            // 2. Identify the receiver's socket
            const receiverSocketId = onlineUsers.get(receiverId);

            // 3. Emit ONLY to the receiver if they are distinct from the sender
            // and actually online
            if (receiverSocketId && receiverSocketId !== socket.id) {
                console.log('SERVER: Delivering to receiver:', receiverId);
                io.to(receiverSocketId).emit('receive_message', response);
                io.to(receiverSocketId).emit('update_unread', { senderId });
            } else if (receiverSocketId === socket.id) {
                console.log('SERVER: Receiver is the same as sender, skipping duplicate emission');
            } else {
                console.log('SERVER: Receiver is offline:', receiverId);
            }
        } catch (error) {
            console.error('Error sending message:', error);
        }
    });

    socket.on('mark_read', async (data) => {
        const { conversationId, senderId, receiverId } = data;
        console.log('SERVER: mark_read', { conversationId, readerId: receiverId });

        try {
            await Message.updateMany(
                { conversationId, receiverId, status: { $ne: 'read' } },
                { $set: { status: 'read' } }
            );

            // Notify both parties
            socket.emit('messages_read', { conversationId, readerId: receiverId });

            const senderSocketId = onlineUsers.get(senderId);
            if (senderSocketId && senderSocketId !== socket.id) {
                io.to(senderSocketId).emit('messages_read', { conversationId, readerId: receiverId });
            }

            // Invalidate Cache
            const { redisClient, getIsRedisConnected } = require('./config/redis');
            if (getIsRedisConnected()) {
                await redisClient.del(`chat:${conversationId}`);
            }
        } catch (error) {
            console.error('Error marking as read:', error);
        }
    });

    socket.on('delete_message', (data) => {
        const { messageId, receiverId } = data;
        console.log('SERVER: delete_message', { messageId, receiverId });
        const receiverSocketId = onlineUsers.get(receiverId);
        if (receiverSocketId && receiverSocketId !== socket.id) {
            io.to(receiverSocketId).emit('message_deleted', { messageId });
        }
    });

    socket.on('clear_chat', (data) => {
        const { conversationId, receiverId } = data;
        console.log('SERVER: clear_chat', { conversationId, receiverId });
        const receiverSocketId = onlineUsers.get(receiverId);
        if (receiverSocketId && receiverSocketId !== socket.id) {
            io.to(receiverSocketId).emit('chat_cleared', { conversationId });
        }
    });

    socket.on('disconnect', () => {
        for (const [userId, socketId] of onlineUsers.entries()) {
            if (socketId === socket.id) {
                onlineUsers.delete(userId);
                break;
            }
        }
        io.emit('online_users', Array.from(onlineUsers.keys()));
    });
});

// Global Error Handler
app.use((err, req, res, next) => {
    console.error('SERVER ERROR:', err.stack);
    res.status(500).json({
        message: err.message || 'Something went wrong',
        stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
});

const PORT = process.env.PORT || 5001;
server.listen(PORT, () => {
    console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});
