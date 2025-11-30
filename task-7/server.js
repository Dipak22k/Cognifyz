const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const bcrypt = require('bcrypt');
const rateLimit = require('express-rate-limit');

const nodeFetch = require('node-fetch'); 
const fetch = nodeFetch.default || nodeFetch; 

const app = express();
const PORT = 3000;

const WEATHER_API_KEY = '9f7ae58de7401bb2db925ddb9a2ccb38';

const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, 
    max: 100,
    standardHeaders: true, 
    legacyHeaders: false,
    message: { error: "Too many requests, please try again after 15 minutes." },
    statusCode: 429
});

const MONGO_URI = 'mongodb://localhost:27017/task7db';
mongoose.connect(MONGO_URI)
    .then(() => console.log('✅ MongoDB connected successfully.'))
    .catch(err => {
        console.error('❌ MongoDB connection error:', err);
        process.exit(1);
    });

const userSchema = new mongoose.Schema({ 
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
});
userSchema.pre('save', async function(next) {
    if (this.isModified('password')) {
        this.password = await bcrypt.hash(this.password, 10);
    }
    next();
});
const User = mongoose.model('User', userSchema);

const itemSchema = new mongoose.Schema({ 
    name: { type: String, required: true },
    email: { type: String, required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true } 
});
const Item = mongoose.model('Item', itemSchema);

app.use(express.static('public'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.set('view engine', 'ejs');
app.set('views', __dirname + '/views');

app.use(session({ 
    secret: 'a_very_secret_key_for_task7', 
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 24 }
}));

app.use('/api/', apiLimiter); 

const isAuthenticated = (req, res, next) => {
    if (req.session.userId) {
        return next();
    }
    res.status(401).redirect('/login');
};

app.post('/register', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password || password.length < 6) {
             return res.status(400).render('register', { error: 'Invalid email or password (min 6 chars).' });
        }
        const user = new User({ email, password });
        await user.save(); 
        req.session.userId = user._id;
        res.redirect('/');
    } catch (err) {
        const errorMsg = err.code === 11000 ? 'User already exists. Please log in.' : 'Registration failed.';
        res.status(500).render('register', { error: errorMsg });
    }
});

app.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });

        if (user && await bcrypt.compare(password, user.password)) {
            req.session.userId = user._id;
            res.redirect('/');
        } else {
            res.status(401).render('login', { error: 'Invalid email or password.' });
        }
    } catch (err) {
        res.status(500).render('login', { error: 'Login error.' });
    }
});

app.get('/logout', (req, res) => {
    req.session.destroy(err => {
        if (err) return res.status(500).send('Could not log out.');
        res.redirect('/login');
    });
});

app.post('/api/items', isAuthenticated, async (req, res) => {
    try {
        const { name, email } = req.body;
        const newItem = new Item({
            name,
            email,
            owner: req.session.userId
        });
        const savedItem = await newItem.save();
        res.status(201).json(savedItem);
    } catch (error) {
        res.status(400).json({ error: 'Failed to create item.' });
    }
});

app.get('/api/items', isAuthenticated, async (req, res) => {
    try {
        const items = await Item.find({ owner: req.session.userId });
        res.json(items);
    } catch (error) {
        res.status(500).json({ error: 'Failed to retrieve items.' });
    }
});

app.delete('/api/items/:id', isAuthenticated, async (req, res) => {
    try {
        const itemId = req.params.id;
        const result = await Item.deleteOne({ _id: itemId, owner: req.session.userId });

        if (result.deletedCount === 0) {
            return res.status(404).json({ error: 'Item not found or unauthorized.' });
        }
        res.status(204).end();
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete item.' });
    }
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
            return res.status(parseInt(weatherData.cod)).json({ 
                error: weatherData.message || `Weather data for ${city} not found.`
            });
        }

        res.json({
            city: weatherData.name,
            temperature: weatherData.main.temp,
            description: weatherData.weather[0].description,
            humidity: weatherData.main.humidity
        });
    } catch (error) {
        next(error); 
    }
});

app.get('/', isAuthenticated, (req, res) => {
    res.render('index', { loggedIn: true, userId: req.session.userId });
});
app.get('/login', (req, res) => {
    res.render('login', { error: null });
});
app.get('/register', (req, res) => {
    res.render('register', { error: null });
});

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
    console.log(`✅ Task 7 Server running on http://localhost:${PORT}`);
});