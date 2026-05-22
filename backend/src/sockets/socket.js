const { Server } = require('socket.io');

const initializeSocket = (server) => {
    const allowedOrigins = [
        process.env.CLIENT_URL,
        'http://localhost:5173',
        'http://localhost:5174',
        'http://127.0.0.1:5173',
        'http://127.0.0.1:5174'
    ].filter(Boolean);

    const io = new Server(server, {
        cors: {
            origin: (origin, callback) => {
                // allow requests with no origin (like mobile or curl)
                if (!origin) return callback(null, true);
                if (allowedOrigins.includes(origin)) return callback(null, true);
                return callback(new Error(`CORS policy: origin ${origin} not allowed`));
            },
            methods: ['GET', 'POST'],
            credentials: true
        }
    });

    io.on('connection', (socket) => {
        console.log(`[Socket] Client connected: ${socket.id}`);

        // Handle joining rooms for user-specific notifications
        socket.on('join', (userId) => {
            socket.join(userId);
            console.log(`[Socket] User ${userId} joined their personal room`);
        });

        socket.on('disconnect', () => {
            console.log(`[Socket] Client disconnected: ${socket.id}`);
        });
    });

    // Attach io to global object or return it so it can be used in controllers
    return io;
};

module.exports = initializeSocket;