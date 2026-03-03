const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const User = require('../models/User');
const Message = require('../models/Message');
const { redisClient, getIsRedisConnected } = require('../config/redis');

// Get all users with unread message count
router.get('/users', protect, async (req, res) => {
    try {
        const users = await User.find({ _id: { $ne: req.user._id } }).select('name email avatar lastSeen').lean();

        // Fetch unread counts for each user
        const unreadCounts = await Message.aggregate([
            {
                $match: {
                    receiverId: req.user._id,
                    status: { $ne: 'read' }
                }
            },
            {
                $group: {
                    _id: '$senderId',
                    count: { $sum: 1 }
                }
            }
        ]);

        const usersWithCounts = users.map(u => {
            const countObj = unreadCounts.find(c => c._id.toString() === u._id.toString());
            return {
                ...u,
                unreadCount: countObj ? countObj.count : 0
            };
        });

        res.json(usersWithCounts);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Get chat history with Redis caching
router.get('/history/:conversationId', protect, async (req, res) => {
    try {
        const { conversationId } = req.params;
        const cacheKey = `chat:${conversationId}`;

        // 1. Check Redis Cache (Only if connected)
        if (getIsRedisConnected()) {
            const cachedMessages = await redisClient.get(cacheKey);
            if (cachedMessages) {
                console.log('Cache Hit');
                return res.json(JSON.parse(cachedMessages));
            }
        }

        // 2. If Miss or Redis Offline, Fetch MongoDB
        console.log(getIsRedisConnected() ? 'Cache Miss' : 'Redis Offline - Skipping Cache');
        const messages = await Message.find({ conversationId })
            .sort({ createdAt: 1 })
            .limit(100)
            .lean();

        // 3. Store in Redis (Only if connected)
        if (getIsRedisConnected()) {
            await redisClient.setEx(cacheKey, 300, JSON.stringify(messages));
        }

        res.json(messages);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Mark messages as read
router.post('/read/:conversationId', protect, async (req, res) => {
    try {
        const { conversationId } = req.params;
        await Message.updateMany(
            { conversationId, receiverId: req.user._id, status: { $ne: 'read' } },
            { $set: { status: 'read' } }
        );

        // Invalidate cache
        if (getIsRedisConnected()) {
            await redisClient.del(`chat:${conversationId}`);
        }

        res.json({ message: 'Messages marked as read' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
