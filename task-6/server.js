const express = require('express');
const mongoose = require('mongoose'); // Constraint 1: Database Integration
const session = require('express-session');
const bcrypt = require('bcrypt');
const app = express();
const PORT = 3000;

// --- 1. Database Connection & Schema (MongoDB) ---
const MONGO_URI = 'mongodb://localhost:27017/task6db'; 
mongoose.connect(MONGO_URI)
    .then(() => console.log('✅ MongoDB connected successfully.'))
    .catch(err => {
        console.error('❌ MongoDB connection error. Ensure MongoDB is running:', err);
        process.exit(1);
    });

// User Schema (Constraint 2: Authentication)
const userSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
});
userSchema.pre('save', async function(next) {
    if (this.isModified('password')) {
        this.password = await bcrypt.hash(this.password, 10); // Secure Hashing
    }
    next();
});
const User = mongoose.model('User', userSchema);

// Item Data Schema (Constraint 1: Data Storage)
const itemSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true } 
});
const Item = mongoose.model('Item', itemSchema);

// --- 2. Middleware Setup ---
app.use(express.static('public'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// EJS Configuration
app.set('view engine', 'ejs');
app.set('views', __dirname + '/views');

// Session Middleware (Constraint 2: Authentication - maintaining state)
app.use(session({
    secret: 'a_very_secret_key_for_task6',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 24 } // 24 hours
}));

// Authorization Middleware (Constraint 3: Authorization Checks)
const isAuthenticated = (req, res, next) => {
    if (req.session.userId) {
        return next(); // User is logged in
    }
    res.status(401).redirect('/login'); // Redirects unauthorized users
};


// --- 3. Authentication Routes (Constraint 2) ---

app.post('/register', async (req, res) => {
    try {
        // ... (Registration logic using User model) ...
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
        // ... (Login logic using bcrypt.compare) ...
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


// --- 4. Secured API Endpoints (Constraints 1 & 3) ---

// CREATE (POST /api/items)
app.post('/api/items', isAuthenticated, async (req, res) => {
    try {
        const { name, email } = req.body;
        const newItem = new Item({
            name,
            email,
            owner: req.session.userId // Data is linked to the authenticated user
        });
        const savedItem = await newItem.save();
        res.status(201).json(savedItem);
    } catch (error) {
        res.status(400).json({ error: 'Failed to create item.' });
    }
});

// READ (GET /api/items)
app.get('/api/items', isAuthenticated, async (req, res) => {
    try {
        // Retrieves ONLY data belonging to the authenticated user
        const items = await Item.find({ owner: req.session.userId }); 
        res.json(items);
    } catch (error) {
        res.status(500).json({ error: 'Failed to retrieve items.' });
    }
});

// DELETE (DELETE /api/items/:id)
app.delete('/api/items/:id', isAuthenticated, async (req, res) => {
    try {
        const itemId = req.params.id;
        // Requires both ID match AND owner match for deletion
        const result = await Item.deleteOne({ _id: itemId, owner: req.session.userId }); 

        if (result.deletedCount === 0) {
            return res.status(404).json({ error: 'Item not found or unauthorized.' });
        }
        res.status(204).end();
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete item.' });
    }
});

// --- 5. Frontend Routing (EJS Views) ---

app.get('/', isAuthenticated, (req, res) => { // Secured by isAuthenticated
    res.render('index', { loggedIn: true, userId: req.session.userId });
});

app.get('/login', (req, res) => {
    res.render('login', { error: null });
});

app.get('/register', (req, res) => {
    res.render('register', { error: null });
});

app.listen(PORT, () => {
    console.log(`✅ Task 6 Server running on http://localhost:${PORT}`);
});