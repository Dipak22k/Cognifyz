const express = require('express');
const app = express();
const PORT = 3000;


app.set('view engine', 'ejs'); 

app.set('views', __dirname + '/views'); 
// -----------------------------

app.use(express.static('public')); 
app.use(express.json()); 



// --- API ENDPOINTS (CRUD) ---

// READ (GET /api/users) 
app.get('/api/users', (req, res) => {
    res.json(users); 
});

// CREATE (POST /api/users)
app.post('/api/users', (req, res) => {
    const newUser = {
        id: nextId++,
        name: req.body.name,
        email: req.body.email,
    };
    if (!newUser.name || !newUser.email) {
        return res.status(400).json({ error: 'Name and email are required.' });
    }
    users.push(newUser);
    res.status(201).json(newUser); 
});

// UPDATE (PUT /api/users/:id)
app.put('/api/users/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const userIndex = users.findIndex(u => u.id === id);

    if (userIndex === -1) {
        return res.status(404).json({ error: 'User not found.' });
    }
    users[userIndex].name = req.body.name || users[userIndex].name;
    users[userIndex].email = req.body.email || users[userIndex].email;
    res.json(users[userIndex]);
});

// DELETE (DELETE /api/users/:id)
app.delete('/api/users/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const initialLength = users.length;
    users = users.filter(u => u.id !== id);

    if (users.length === initialLength) {
        return res.status(404).json({ error: 'User not found.' });
    }
    res.status(204).end(); 
});


app.get('/', (req, res) => {
    res.render('index'); // Renders views/index.ejs
});
// -----------------------------

app.listen(PORT, () => {
    console.log(`✅ Task 5 API Server running on http://localhost:${PORT}`);
});