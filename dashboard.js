
document.addEventListener('DOMContentLoaded', () => {
    const API_URL = 'http://localhost:5000'; 

    // === Page Protection & Logout ===
    // ... (Your existing Page Protection and Logout logic) ...
    const token = localStorage.getItem('authToken');
    if (!token) {
        window.location.href = 'index.html';
        return;
    }

    const logoutBtn = document.getElementById('logout-btn');
    logoutBtn.addEventListener('click', () => {
        localStorage.removeItem('authToken');
        window.location.href = 'index.html';
    });
    
    // === INTERNATIONALIZATION CORE FUNCTION ===
    const changeLanguage = (lang) => {
        if (typeof translations === 'undefined') return;

        document.querySelectorAll('[data-i18n-key]').forEach(element => {
            const key = element.getAttribute('data-i18n-key');
            const translation = translations[lang][key]; 
            if (translation) {
                element.textContent = translation;
            }
        });
        localStorage.setItem('selectedLanguage', lang);
    };

    // --- APPLY SAVED LANGUAGE ON LOAD ---
    const savedLang = localStorage.getItem('selectedLanguage') || 'en';
    // This will translate the dashboard page titles and buttons immediately
    changeLanguage(savedLang); 
    // ===================================


    // === OCR Upload Logic: DOM Elements ===
    const fileInput = document.getElementById('soil-report-input');
    // ... (rest of the file remains the same, including the upload logic) ...
    const imagePreviewContainer = document.getElementById('image-preview-container');
    const imagePreview = document.getElementById('image-preview');
    const uploadBtn = document.getElementById('upload-btn');
    const uploadMessage = document.getElementById('upload-message');
    const existingReportContainer = document.getElementById('existing-report-container');

    const checkForExistingReport = async () => {
        // ... (existing checkForExistingReport logic) ...
    };
    checkForExistingReport();

    // Show a preview of the selected image and control button visibility
    fileInput.addEventListener('change', () => {
        // ... (existing fileInput change logic) ...
    });

    // Handle the upload button click and API call
    uploadBtn.addEventListener('click', async () => {
        // ... (existing uploadBtn click logic) ...
    });
});
