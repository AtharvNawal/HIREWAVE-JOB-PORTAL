require('dotenv').config();
const http = require('http');
const app = require('./app');
const connectDB = require('./config/db.config');
const initializeSocket = require('./sockets/socket');

// Catch Uncaught Exceptions (e.g., Syntax errors)
process.on('uncaughtException', (err) => {
    console.error('UNCAUGHT EXCEPTION! 💥 Shutting down...');
    console.error(err.name, err.message);
    process.exit(1);
});

// Create HTTP server attached to the Express app
const server = http.createServer(app);

// Initialize Socket.io
const io = initializeSocket(server);

// Attach Socket.io to Express App for use in controllers
app.set('io', io);

// Define Port
const PORT = process.env.PORT || 5000;

// Connect to Database and start server
connectDB().then(() => {
    server.listen(PORT, () => {
        console.log(`[Server] HireWave API running in ${process.env.NODE_ENV} mode on port ${PORT}`);
    });
});

// Catch Unhandled Rejections (e.g., failed DB connection outside of connectDB logic)
process.on('unhandledRejection', (err) => {
    console.error('UNHANDLED REJECTION! 💥 Shutting down...');
    console.error(err.name, err.message);
    server.close(() => {
        process.exit(1);
    });
});