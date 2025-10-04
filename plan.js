document.addEventListener('DOMContentLoaded', () => {
    const API_URL = 'http://localhost:5000';
    const token = localStorage.getItem('authToken');
    
    // Elements to populate on the plan page
    const planTitle = document.getElementById('plan-title');
    const irrigationPlan = document.getElementById('irrigation-plan');
    const fertilizerPlan = document.getElementById('fertilizer-plan');
    const pestPlan = document.getElementById('pest-plan');
     // --- APPLY SAVED LANGUAGE ON LOAD ---
    const savedLang = localStorage.getItem('selectedLanguage') || 'en';
    // This will translate the dashboard page titles and buttons immediately
    changeLanguage(savedLang); 
    // 1. Protection Check: Redirect if token is missing
    if (!token) {
        window.location.href = 'index.html';
        return;
    }

    // 2. Extract the crop name from the URL query parameters
    const getCropNameFromUrl = () => {
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get('crop');
    };

    const cropName = getCropNameFromUrl();

    if (!cropName) {
        planTitle.textContent = "Error: No crop selected.";
        irrigationPlan.textContent = "Please go back to the recommendations page and select a crop.";
        return;
    }

    // 3. Set the title of the page using the selected crop name
    // decodeURIComponent is used to handle spaces/special characters
    planTitle.innerHTML = `<i class="fas fa-seedling"></i> ${decodeURIComponent(cropName)} Management Plan`;

    // 4. Fetch the detailed plan from the server
    const loadCropPlan = async () => {
        try {
            // Call the API using the crop name from the URL
            const response = await fetch(`${API_URL}/api/crop-plan?crop=${encodeURIComponent(cropName)}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            // Handle session expired error (401/403)
            if (response.status === 401 || response.status === 403) {
                 throw new Error('Session expired. Please log in again.');
            }

            if (!response.ok) {
                throw new Error('Failed to fetch plan from server.');
            }

            const plan = await response.json();
            
            // Populate the plan details into the respective cards
            irrigationPlan.textContent = plan.irrigation || 'No specific irrigation schedule provided.';
            fertilizerPlan.textContent = plan.fertilizer || 'No specific fertilizer plan provided.';
            pestPlan.textContent = plan.pesticide || 'No specific pest control plan provided.';

        } catch (error) {
            planTitle.textContent = `Plan for ${decodeURIComponent(cropName)} (Error)`;
            irrigationPlan.textContent = `Could not load details: ${error.message}`;
            fertilizerPlan.textContent = 'Please ensure your Node.js server is running and accessible.';
            pestPlan.textContent = 'Plan details unavailable.';
            console.error("Error loading crop plan:", error);
        }
    };

    loadCropPlan();
});

