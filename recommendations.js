document.addEventListener('DOMContentLoaded', async () => {
     // --- APPLY SAVED LANGUAGE ON LOAD ---
    const savedLang = localStorage.getItem('selectedLanguage') || 'en';
    // This will translate the dashboard page titles and buttons immediately
    changeLanguage(savedLang); 
    const token = localStorage.getItem('authToken');
    if (!token) { window.location.href = 'index.html'; return; }
    
    const headers = { 'Authorization': `Bearer ${token}` };

    // Fetch farm details, weather, and crop suggestions all at once
    try {
        const [farmRes, weatherRes, cropsRes] = await Promise.all([
            fetch('http://localhost:5000/api/farm-details', { headers }),
            fetch('http://localhost:5000/api/weather', { headers }),
            fetch('http://localhost:5000/api/crop-suggestions', { headers })
        ]);

        // Display Farm Details (from simulated AgriStack)
        const farmData = await farmRes.json();
        document.getElementById('farm-details').innerHTML = `<p><strong>Location:</strong> ${farmData.farm_location}<br><strong>Soil Type:</strong> ${farmData.soil_type}</p>`;

        // Display Weather
        const weather = await weatherRes.json();
        document.getElementById('weather-info').innerHTML = `<p><strong>${weather.city}:</strong> ${Math.round(weather.temperature)}°C, ${weather.description}</p>`;

        // Display Crop Suggestions as clickable links
        const suggestions = await cropsRes.json();
        let cropsHtml = '';
        suggestions.crops.forEach(crop => {
            // Pass the selected crop to the next page in the URL
            cropsHtml += `<a href="plan.html?crop=${encodeURIComponent(crop)}" class="crop-choice">${crop}</a>`;
        });
        document.getElementById('crop-suggestions').innerHTML = cropsHtml;

    } catch (error) {
        console.error('Failed to load data:', error);
        document.getElementById('crop-suggestions').innerHTML = `<p style="color:red;">Could not load recommendations.</p>`;
    }
});