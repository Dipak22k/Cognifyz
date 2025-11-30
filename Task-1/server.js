const express = require('express');
const app = express();
const PORT = 3000;

app.set('view engine', 'ejs'); 

app.use(express.urlencoded({ extended: true })); 

// 1. GET 
app.get('/', (req, res) => {
  
    res.render('index'); 
});

// 2. POST 

app.post('/submit', (req, res) => {
   
    const { name, email } = req.body; 

    console.log(`--- Form Data Received ---`);
    console.log(`Name: ${name}`);
    console.log(`Email: ${email}`);
    console.log(`Full Body: ${JSON.stringify(req.body)}`);
    console.log(`--------------------------`);


    res.render('success', { user: name }); 
});

// Start the server
app.listen(PORT, () => {
    console.log(`✅ Server is running on http://localhost:${PORT}`);
    console.log(`Open your browser and navigate to this address.`);
});