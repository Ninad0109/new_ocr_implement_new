// --- 1. IMPORTS ---
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const knexConfig = require('./knexfile.js'); 
const knex = require('knex')(knexConfig.development);
const axios = require('axios');
const multer = require('multer');
const { createWorker } = require('tesseract.js');
const fs = require('fs/promises'); // For file system operations

// --- 2. SETUP ---
const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = 'your-super-secret-key-that-is-long-and-random';
const WEATHER_API_KEY = process.env.WEATHER_API_KEY; 
const upload = multer({ dest: 'uploads/' });

// --- 3. MIDDLEWARE ---
app.use(cors());
app.use(express.json());

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (token == null) return res.sendStatus(401);

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.sendStatus(403);
        req.user = user; 
        next();
    });
};

// --- 4. BACKGROUND PROCESSING FUNCTION ---

// Function to handle the heavy lifting (OCR and DB save) in the background
const processReportInBackground = async (filePath, userId) => {
    console.log(`BACKGROUND JOB: Starting OCR and DB save for user ${userId} at ${filePath}`);
    try {
        const worker = await createWorker('eng');
        const { data: { text } } = await worker.recognize(filePath);
        await worker.terminate();
        
        // --- Data Parsing ---
        const parseValue = (text, keyword) => { 
            const regex = new RegExp(`(?:${keyword})[^\\d]*(\\d+\\.?\\d*)`, 'i');
            const match = text.match(regex);
            return match ? parseFloat(match[1]) : null;
        };

        const extractedData = {
            ph: parseValue(text, 'pH|PH'),
            nitrogen: parseValue(text, 'Nitrogen|N|Available Nitrogen'),
            phosphorus: parseValue(text, 'Phosphorus|P|Available Phosphorus'),
            potassium: parseValue(text, 'Potassium|K|Available Potassium'),
            organic_carbon: parseValue(text, 'Organic Carbon|OC')
        };
        
        // --- Database Save ---
        await knex('soil_reports').insert({ user_id: userId, ...extractedData });
        
        console.log(`BACKGROUND JOB: Successfully saved data for user ${userId}.`);
        
    } catch (error) {
        console.error(`BACKGROUND JOB ERROR for user ${userId}: OCR or DB insert failed.`, error);
    } finally {
        // --- Cleanup ---
        try {
            await fs.unlink(filePath);
            console.log(`CLEANUP: Temporary file ${filePath} deleted.`);
        } catch (unlinkError) {
            console.error(`CLEANUP ERROR: Failed to delete temporary file ${filePath}.`, unlinkError);
        }
    }
};

// --- 5. API ENDPOINTS ---

// === USER AUTHENTICATION ===
app.post('/api/register', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) return res.status(400).json({ message: "Email and password are required." });
        const existingUser = await knex('users').where({ email }).first();
        if (existingUser) return res.status(400).json({ message: "Email is already registered." });
        const hashedPassword = bcrypt.hashSync(password, 12);
        await knex('users').insert({ email, password: hashedPassword });
        res.status(201).json({ message: "User registered successfully!" });
    } catch (error) {
        res.status(500).json({ message: "Error registering user." });
    }
});

app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) return res.status(400).json({ message: "Email and password are required." });
        const user = await knex('users').where({ email }).first();
        if (!user) return res.status(401).json({ message: "Invalid credentials." });
        const isPasswordValid = bcrypt.compareSync(password, user.password);
        if (!isPasswordValid) return res.status(401).json({ message: "Invalid credentials." });
        const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: '1h' });
        res.status(200).json({ message: "Login successful!", token });
    } catch (error) {
        res.status(500).json({ message: "Error logging in." });
    }
});


// === ASYNCHRONOUS OCR UPLOAD ENDPOINT (INSTANT REDIRECT) ===
app.post('/api/upload/soil-report', authenticateToken, upload.single('soilReport'), async (req, res) => {
    if (!req.file) {
        console.log('UPLOAD FAIL: No file received.');
        return res.status(400).json({ message: 'No file uploaded.' });
    }
    
    // 1. Immediately start the heavy work in the background (DO NOT use await)
    // The analysis starts immediately, but the client doesn't wait for it.
    processReportInBackground(req.file.path, req.user.userId);
    
    // 2. Immediately redirect the user to the recommendations page.
    console.log('UPLOAD SUCCESS: Analysis started in background. Redirecting user now.');
    // The server sends the 302 status, forcing the browser to change pages
    return res.redirect(302, '/recommendations.html'); 
});


// === DATA & RECOMMENDATION ENDPOINTS ===
app.get('/api/soil-report', authenticateToken, async (req, res) => {
    try {
        const report = await knex('soil_reports').where({ user_id: req.user.userId }).orderBy('created_at', 'desc').first();
        if (!report) return res.status(404).json({ message: 'No soil report found.' });
        res.status(200).json(report);
    } catch (error) {
        res.status(500).json({ message: 'Failed to fetch soil report.' });
    }
});

app.get('/api/weather', authenticateToken, async (req, res) => {
    const location = 'Pimpri-Chinchwad,IN'; 
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${location}&appid=${WEATHER_API_KEY}&units=metric`;
    try {
        const response = await axios.get(url);
        const data = response.data;
        const weatherData = {
            city: data.name,
            temperature: data.main.temp,
            description: data.weather[0].description,
            icon: `http://openweathermap.org/img/wn/${data.weather[0].icon}@2x.png`
        };
        res.status(200).json(weatherData);
    } catch (error) {
        res.status(500).json({ message: 'Failed to fetch weather data.' });
    }
});

app.get('/api/farm-details', authenticateToken, (req, res) => {
    const mockFarmData = { farm_location: "Pimpri-Chinchwad, MH", soil_type: "Alluvial" };
    res.json(mockFarmData);
});

app.get('/api/crop-suggestions', authenticateToken, async (req, res) => {
    try {
        const soilReport = await knex('soil_reports').where({ user_id: req.user.userId }).orderBy('created_at', 'desc').first();
        let recommendedCrops = [];

        if (!soilReport || (soilReport.nitrogen === null && soilReport.ph === null)) {
            recommendedCrops = ['Please upload a valid soil report to get personalized suggestions.'];
        }
        else if (soilReport.nitrogen > 250) { 
            recommendedCrops = ['Sugarcane', 'Banana', 'Rice'];
        } 
        else if (soilReport.ph < 6.5) { 
            recommendedCrops = ['Potato', 'Groundnut', 'Soybean'];
        } 
        else {
            recommendedCrops = ['Millet', 'Sorghum', 'Pulses'];
        }
        res.json({ crops: recommendedCrops });
    } catch (error) {
        res.status(500).json({ message: 'Could not generate suggestions.' });
    }
});

app.get('/api/crop-plan', authenticateToken, (req, res) => {
    const crop = req.query.crop;
    let plan = {};
    switch (crop) {
        case 'Sugarcane':
            plan = { irrigation: "High frequency, every 7-10 days. Ensure good drainage.", fertilizer: "High Nitrogen requirement. Apply NPK in three splits.", pesticide: "Watch for early shoot borer and mealybugs. Use cultural control methods." };
            break;
        case 'Soybean':
            plan = { irrigation: "Critical during flowering and pod development (40-70 days).", fertilizer: "Focus on Phosphorus and Potassium. Requires little Nitrogen due to fixation.", pesticide: "Monitor for girdle beetle and aphids. Use integrated pest management (IPM)." };
            break;
        case 'Potato':
            plan = { irrigation: "Frequent, shallow irrigation is required. Stop 10 days before harvest.", fertilizer: "High Potassium and Phosphorus. Side dress Nitrogen at hilling.", pesticide: "Watch for late blight. Use preventive fungicide sprays." };
            break;
        default:
            plan = { irrigation: "Water when top soil is dry. Use drip irrigation for efficiency.", fertilizer: "Apply a balanced NPK fertilizer (10-10-10) during planting.", pesticide: "Monitor weekly for common pests and diseases. Rotate crops yearly." };
            break;
    }
    res.json(plan);
});

// --- 6. START SERVER ---
app.listen(PORT, () => {
    console.log(`Server is running live on http://localhost:${PORT}`);
});
