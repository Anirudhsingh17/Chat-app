const { createClient } = require('redis');

const redisClient = createClient({
    url: process.env.REDIS_URL,
    socket: {
        reconnectStrategy: (retries) => {
            // Try reconnecting every 30 seconds
            return 30000;
        }
    }
});

let isRedisConnected = false;
let logCount = 0;

redisClient.on('connect', () => {
    isRedisConnected = true;
    logCount = 0; // Reset on success
    console.log('Redis Connected');
});

redisClient.on('error', (err) => {
    isRedisConnected = false;
    // Only log periodically to avoid spamming the console
    if (logCount % 10 === 0) {
        console.log('Redis Status: Offline (Will retry in 30s)');
    }
    logCount++;
});

const connectRedis = async () => {
    try {
        await redisClient.connect();
    } catch (err) {
        console.error('Redis Initial Connection Failed:', err.message);
    }
};

module.exports = {
    redisClient,
    connectRedis,
    getIsRedisConnected: () => isRedisConnected
};
