// C1: CUSTOM LOGGING MIDDLEWARE (Task 8 Constraint 1)
const requestLogger = (req, res, next) => {
    // This logs the time, HTTP method, and URL of every incoming request.
    console.log(`[LOG] ${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
};

// Application
// ...
// ADDED IN THE MIDDLEWARE SECTION OF server.js:
app.use(requestLogger);