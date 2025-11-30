require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const bcrypt = require('bcrypt');
const rateLimit = require('express-rate-limit');
const nodeFetch = require('node-fetch'); 
const fetch = nodeFetch.default || nodeFetch; 
const app = express();
const PORT = 3000;

const jobProcessor = require('./jobProcessor'); 

const cache = {};
const CACHE_DURATION_MS = 10 * 1000;

function getCachedData(key) {
    if (cache[key] && (Date.now() - cache[key].timestamp) < CACHE_DURATION_MS) {
        console.log(`[Cache] HIT for key: ${key}`);
        return cache[key].data;
    }
    console.log(`[Cache] MISS or EXPIRED for key: ${key}`);
    return null;
}

function setCacheData(key, data) {
    if (data === null) {
         delete cache[key];
         console.log(`[Cache] Invalidated key: ${key}`);
         return;
    }
    cache[key] = {
        data: data,
        timestamp: Date.now()
    };
    console.log(`[Cache] Set data for key: ${key}`);
}

const WEATHER_API_KEY = process.env.WEATHER_API_KEY; 

const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, max: 100, standardHeaders: true, legacyHeaders: false,
    message: { error: "Too many requests, please try again after 15 minutes." },
    statusCode: 429
});

const MONGO_URI = process.env.MONGO_URI; 
mongoose.connect(MONGO_URI)
    .then(() => console.log('✅ MongoDB connected successfully.'))
    .catch(err => {
        console.error('❌ MongoDB connection error:', err);
        process.exit(1);
    });

const userSchema = new mongoose.Schema({ email: String, password: String });
const User = mongoose.model('User', userSchema);
const itemSchema = new mongoose.Schema({ name: String, email: String, owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' } });
const Item = mongoose.model('Item', itemSchema);

app.use(express.static('public'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.set('view engine', 'ejs');

app.use(session({ 
    secret: process.env.SESSION_SECRET, 
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 24 }
}));

const requestLogger = (req, res, next) => {
    console.log(`[LOG] ${new Date().toLocaleTimeString()} - ${req.method} ${req.url} from IP: ${req.ip}`);
    next();
};
app.use(requestLogger); 

app.use('/api/', apiLimiter); 

const isAuthenticated = (req, res, next) => {
    if (!req.session.userId) req.session.userId = 'dummyUser123'; 
    next();
};

app.post('/api/jobs/start', isAuthenticated, (req, res) => {
    const jobName = req.body.jobName || 'Heavy Data Processing';
    const jobId = Date.now();
    
    const newJob = { id: jobId, name: jobName, user: req.session.userId };
 
    const queueSize = jobProcessor.addJob(newJob); 

    res.status(202).json({
        message: `Job ${jobId} (${jobName}) queued successfully.`, 
        queueSize: queueSize
    });
});

app.get('/api/items', isAuthenticated, async (req, res) => {
    const cacheKey = 'user_items_' + req.session.userId;
    const cachedItems = getCachedData(cacheKey);

    if (cachedItems) {
        return res.json(cachedItems); 
    }

    try {
        const items = [{ _id: 1, name: 'Item 1', owner: req.session.userId, cached: true }];
        setCacheData(cacheKey, items); 
        res.json(items);
    } catch (error) {
        res.status(500).json({ error: 'Failed to retrieve items.' });
    }
});

app.post('/api/items', isAuthenticated, async (req, res) => {
    setCacheData('user_items_' + req.session.userId, null); 
    res.status(201).json({ status: 'Item created and cache invalidated.' });
});

app.delete('/api/items/:id', isAuthenticated, async (req, res) => {
    setCacheData('user_items_' + req.session.userId, null); 
    res.status(204).end();
});

app.get('/api/weather', async (req, res, next) => {
    const city = req.query.city;
    if (!city) {
        return res.status(400).json({ error: 'City query parameter is required.' });
    }
    try {
        const url = `http://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${WEATHER_API_KEY}&units=metric`;
        const weatherResponse = await fetch(url);
        const weatherData = await weatherResponse.json();
        
        if (weatherData.cod && weatherData.cod !== 200) {
            const error = new Error(weatherData.message || `Weather data for ${city} not found.`);
            error.status = parseInt(weatherData.cod);
            return next(error); 
        }
        res.json({ city: weatherData.name, temperature: weatherData.main.temp });
    } catch (error) {
        next(error); 
    }
});

app.get('/', isAuthenticated, (req, res) => {
    res.render('index', { loggedIn: true, userId: req.session.userId });
});
app.get('/login', (req, res) => { res.render('login', { error: null }); });
app.get('/register', (req, res) => { res.render('register', { error: null }); });


app.use((err, req, res, next) => {
    console.error('--- CENTRALIZED ERROR ---');
    console.error(err.stack);
    
    const status = err.status || 500;
    
    res.status(status).json({
        status: status,
        message: err.message || 'An unexpected server error occurred.',
    });
});

app.listen(PORT, () => {
    console.log(`✅ Task 8 Server running on http://localhost:${PORT}`);
    console.log('--- Server ready, using .env for config and jobProcessor.js for background tasks. ---');
});