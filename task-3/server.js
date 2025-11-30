const express = require('express');
const app = express();
const PORT = 3000;

// --- Task 3 : Serve Static Files (CSS) ---
app.use(express.static('public')); 

app.set('view engine', 'ejs'); 
app.use(express.urlencoded({ extended: true })); 

let tempUsers = []; // Temporary data storage from Task 2

// GET
app.get('/', (req, res) => {
    res.render('index', { users: tempUsers }); 
});

// POST 
app.post('/register', (req, res) => {
    const { name, email, password, age } = req.body;
   
    if (password.length < 6) {
        return res.status(400).render('error', { message: "SERVER ERROR: Password validation failed (Too Short)." });
    }
    const numericAge = parseInt(age);
    if (isNaN(numericAge) || numericAge < 18) {
        return res.status(400).render('error', { message: "SERVER ERROR: Age validation failed (Must be 18+)." });
    }

    // Data Storage
    const newUser = {
        id: tempUsers.length + 1,
        name: name,
        email: email,
        age: numericAge,
        registeredAt: new Date().toLocaleTimeString(),
    };
    tempUsers.push(newUser);
    
    res.render('success', { user: name, list: tempUsers }); 
});

// Start the server
app.listen(PORT, () => {
    console.log(`✅ Task 3 Server running on http://localhost:${PORT}`);
});