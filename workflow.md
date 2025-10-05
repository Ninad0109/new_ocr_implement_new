# Krishi Sarthi - Application Workflow

## Overview
Agricultural companion app with OCR-based soil analysis, weather integration, and crop recommendations.

## Architecture
- **Backend**: Node.js + Express + SQLite
- **Frontend**: HTML/CSS/JS (Multi-page)
- **OCR**: Tesseract.js
- **APIs**: OpenWeatherMap + AgriStack simulation

## User Journey Flow

```
┌─────────────────┐
│   Landing Page  │ ← index.html
│   (Multi-lang)  │
└─────────┬───────┘
          │
          ▼
┌─────────────────┐
│ Authentication  │
│ Login/Register  │
└─────────┬───────┘
          │
          ▼
┌─────────────────┐
│   Dashboard     │ ← dashboard.html
│ Upload Soil Card│
└─────────┬───────┘
          │
          ▼
┌─────────────────┐
│ OCR Processing  │ ← ASYNC Background
│ (Tesseract.js)  │
└─────────┬───────┘
          │
          ▼
┌─────────────────┐
│ Recommendations │ ← recommendations.html
│ Weather + Crops │
└─────────┬───────┘
          │
          ▼
┌─────────────────┐
│   Crop Plan     │ ← plan.html
│ Detailed Guide  │
└─────────────────┘
```

## Key Features

### 1. Authentication System
- JWT-based authentication (1-hour expiry)
- bcrypt password hashing
- Protected routes with middleware

### 2. OCR Processing (Core Feature)
```
Image Upload → Immediate Redirect → Background OCR
     ↓              ↓                    ↓
File Selected → recommendations.html → Extract Data
     ↓                                   ↓
Form Submit                        Save to Database
```

**Extracted Data:**
- pH levels
- Nitrogen content
- Phosphorus content  
- Potassium content
- Organic carbon

### 3. Smart Crop Recommendations
```
Soil Analysis → Crop Suggestions
─────────────────────────────────
Nitrogen > 250  → Sugarcane, Banana, Rice
pH < 6.5        → Potato, Groundnut, Soybean
Default         → Millet, Sorghum, Pulses
```

### 4. Weather Integration
- Real-time weather data (OpenWeatherMap API)
- Location: Pimpri-Chinchwad, India
- Temperature, conditions, icons

### 5. Multi-language Support
- English, Hindi, Marathi, Punjabi
- localStorage persistence
- Dynamic translation system

## Database Schema

### Users Table
```sql
id (PRIMARY KEY)
email (UNIQUE)
password (HASHED)
```

### Soil Reports Table
```sql
user_id (FOREIGN KEY)
ph
nitrogen
phosphorus
potassium
organic_carbon
created_at
```

## API Endpoints

### Authentication
- `POST /api/register` - User registration
- `POST /api/login` - User login

### OCR & Data
- `POST /api/upload/soil-report` - Upload & process image
- `GET /api/soil-report` - Get latest soil analysis

### Recommendations
- `GET /api/weather` - Current weather data
- `GET /api/farm-details` - Farm information
- `GET /api/crop-suggestions` - Recommended crops
- `GET /api/crop-plan` - Detailed crop management

## File Structure
```
├── server.js              # Main backend server
├── index.html             # Landing page
├── dashboard.html         # Upload interface
├── recommendations.html   # Analysis results
├── plan.html             # Crop management
├── knexfile.js           # Database config
├── migrations/           # Database schema
├── package.json          # Dependencies
└── assets/              # Images & styles
```

## Technology Stack
- **Backend**: Express.js, Knex.js, SQLite3
- **OCR**: Tesseract.js
- **Auth**: JWT, bcryptjs
- **File Upload**: Multer
- **HTTP Client**: Axios
- **Frontend**: Vanilla JavaScript, CSS3, HTML5

## Deployment Requirements
1. Node.js environment
2. SQLite database
3. OpenWeatherMap API key
4. Tesseract trained data files
5. File upload directory permissions

## Key Advantages
- **Asynchronous Processing**: No UI blocking during OCR
- **Instant Feedback**: Immediate page transitions
- **Multilingual**: Supports 4 Indian languages
- **Smart Analysis**: Context-aware crop recommendations
- **Real-time Data**: Live weather integration