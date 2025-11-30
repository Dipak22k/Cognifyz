const express = require('express');
const app = express();
const PORT = 3000;

app.set('view engine', 'ejs'); 
app.use(express.urlencoded({ extended: true })); 

let tempUsers = [];

// GET
app.get('/', (req, res) => {
    
    res.render('index', { users: tempUsers }); 
});

// POST 
app.post('/register', (req, res) => {
    const { name, email, password, age } = req.body;
    


    // 1. Password Length Check (Server-side defense)
    if (password.length < 6) {
     
        return res.status(400).render('error', { 
            message: "SERVER ERROR: Password validation failed (Too Short)." 
        });
    }

    // 2. Age Check
    const numericAge = parseInt(age);
    if (isNaN(numericAge) || numericAge < 18) {
        return res.status(400).render('error', { 
            message: "SERVER ERROR: Age validation failed (Must be 18+)." 
        });
    }

    const newUser = {
        id: tempUsers.length + 1,
        name: name,
        email: email,
        age: numericAge,
        registeredAt: new Date().toLocaleTimeString(),
    };
    
    // Store temp data
    tempUsers.push(newUser);
    
    console.log(`✅ New User Registered: ${name}`);
    console.log(`Current Total Users: ${tempUsers.length}`);

    res.render('success', { 
        user: name, 
        list: tempUsers 
    }); 
});

// Start the server
app.listen(PORT, () => {
    console.log(`✅ Task 2 Server running on http://localhost:${PORT}`);
});