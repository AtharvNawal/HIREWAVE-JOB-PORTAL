const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const cookieParser = require('cookie-parser');
const sanitizeRequest = require('./middleware/sanitize.middleware');

// Initialize express app
const app = express();

// ==========================================
// SECURITY & MIDDLEWARE CONFIGURATION
// ==========================================

// 1. Set Security HTTP Headers
app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

// 2. Enable CORS (Cross-Origin Resource Sharing)
const allowedOrigins = [
    process.env.CLIENT_URL,
    'http://localhost:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:5174'
].filter(Boolean);

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true, // Allow cookies to be sent
}));

// 3. Development Logging
if (process.env.NODE_ENV === 'development') {
    app.use(morgan('dev'));
}

// 4. Rate Limiting (Prevents Brute Force/DDoS)
const limiter = rateLimit({
    max: 100, // Limit each IP to 100 requests per windowMs
    windowMs: 15 * 60 * 1000, // 15 mins
    message: 'Too many requests from this IP, please try again in 15 minutes!'
});
app.use('/api', limiter);

// 5. Body Parser (Reading data from body into req.body)
app.use(express.json({ limit: '5mb' })); // Supports profile picture payloads
app.use(express.urlencoded({ extended: true, limit: '5mb' }));
app.use(cookieParser());

// 6. Data Sanitization
// Against NoSQL Query Injection. Express 5 keeps req.query readonly, so query
// filters are sanitized explicitly inside controllers while body/params are
// sanitized here.
app.use(sanitizeRequest);

// ==========================================
// ROUTES
// ==========================================
const authRouter = require('./routes/auth.routes');
const seekerRouter = require('./routes/seeker.routes');
const recruiterRouter = require('./routes/recruiter.routes');
const jobRouter = require('./routes/job.routes');
const applicationRouter = require('./routes/application.routes');
const notificationRouter = require('./routes/notification.routes');
const savedJobRouter = require('./routes/savedJob.routes');
const resumeRouter = require('./routes/resume.routes');
const jobMatchRouter = require('./routes/jobMatch.routes');
const contactRouter = require('./routes/contact.routes');

app.use('/api/auth', authRouter);
app.use('/api/seeker', seekerRouter);
app.use('/api/recruiter', recruiterRouter);
app.use('/api/jobs', jobRouter);
app.use('/api/applications', applicationRouter);
app.use('/api/notifications', notificationRouter);
app.use('/api/saved-jobs', savedJobRouter);
app.use('/api/resumes', resumeRouter);
app.use('/api/job-matches', jobMatchRouter);
app.use('/api/contact', contactRouter);

app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'success',
        message: 'HireWave API is up and running!',
        timestamp: new Date().toISOString()
    });
});

// ==========================================
// GLOBAL ERROR HANDLER
// ==========================================
app.use((err, req, res, next) => {
    err.statusCode = err.statusCode || 500;
    err.status = err.status || 'error';

    res.status(err.statusCode).json({
        status: err.status,
        message: err.message,
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
});

module.exports = app;
