document.addEventListener('DOMContentLoaded', () => {
    const API_URL = 'http://localhost:5000'; 

    // === Protection Check and Logout ===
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
    
    // ===================================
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
    changeLanguage(savedLang); 
    // ===================================


    // === OCR Upload Logic: DOM Elements ===
    const fileInput = document.getElementById('soil-report-input');
    const imagePreviewContainer = document.getElementById('image-preview-container');
    const imagePreview = document.getElementById('image-preview');
    const uploadBtn = document.getElementById('upload-btn');
    const uploadMessage = document.getElementById('upload-message');
    const existingReportContainer = document.getElementById('existing-report-container');

    // --- Check for existing report on load (for the "View My Analysis" button) ---
    const checkForExistingReport = async () => {
        try {
            const response = await fetch(`${API_URL}/api/soil-report`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                existingReportContainer.classList.remove('hidden');
            } else {
                existingReportContainer.classList.add('hidden');
            }
        } catch (error) {
            console.error('Could not check for existing report:', error);
        }
    };
    checkForExistingReport();
    // --- End Check for existing report ---


    // Show a preview of the selected image and control button visibility
    fileInput.addEventListener('change', () => {
        const file = fileInput.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                imagePreview.src = e.target.result;
                imagePreviewContainer.classList.remove('hidden');
            };
            reader.readAsDataURL(file);
            uploadBtn.classList.remove('hidden');
        } else {
            imagePreviewContainer.classList.add('hidden');
            uploadBtn.classList.add('hidden');
        }
    });

    // Handle the upload button click and API call
    uploadBtn.addEventListener('click', async () => {
        const file = fileInput.files[0];
        if (!file) {
            uploadMessage.textContent = 'Please select a file first.';
            uploadMessage.style.color = 'red';
            return;
        }

        const formData = new FormData();
        formData.append('soilReport', file);

        uploadMessage.textContent = 'Uploading and analyzing...';
        uploadMessage.style.color = 'blue';

        try {
            const response = await fetch(`${API_URL}/api/upload/soil-report`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}` 
                },
                body: formData,
            });

            // CRITICAL FAILSAFE CHECK: Fixes the redirection loop
            if (response.status === 401 || response.status === 403) {
                localStorage.removeItem('authToken');
                uploadMessage.textContent = 'Session expired. Redirecting to login...';
                uploadMessage.style.color = 'orange';
                setTimeout(() => {
                    window.location.href = 'index.html';
                }, 1500);
                return; 
            }

            // SUCCESS: Redirect is handled by the server (302).
            // We just wait for a successful response status (or check for a fatal client error)
            const data = await response.json(); 

            if (!response.ok) {
                uploadMessage.textContent = data.message || 'Upload failed.';
                uploadMessage.style.color = 'red';
            } else {
                window.location.href = 'recommendations.html';
            }

        } catch (error) {
            uploadMessage.textContent = 'Network error or server issue. Please check your Node.js server.';
            uploadMessage.style.color = 'red';
            console.error("Upload error:", error);
        }
    });
});
