const cafesList = document.getElementById('cafesList');
const getLocationBtn = document.getElementById('getLocationBtn');
const ratingFilter = document.getElementById('ratingFilter');
const languageSelect = document.getElementById('language');

let favorites = JSON.parse(localStorage.getItem('favorites')) || [];
let currentPosition = null;
let cafes = [];

const translations = {
    bs: { find: "Pronađi kafiće", rating: "Minimalna ocjena" },
    sl: { find: "Poišči kavarne", rating: "Minimalna ocena" },
    en: { find: "Find cafes", rating: "Minimum rating" }
};

// Translate UI
function translateUI() {
    const lang = languageSelect.value;
    getLocationBtn.textContent = translations[lang].find;
}
languageSelect.addEventListener('change', translateUI);
translateUI();

// Geolokacija i fetch kafica
getLocationBtn.addEventListener('click', () => {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(async (pos) => {
            currentPosition = pos.coords;
            await fetchCafes(currentPosition.latitude, currentPosition.longitude);
            renderCafes();
            initMap();
        }, (err) => alert("Ne mogu dohvatiti lokaciju."));
    } else {
        alert("Geolokacija nije podržana.");
    }
});

// Toggle favorite
function toggleFavorite(id) {
    if (favorites.includes(id)) {
        favorites = favorites.filter(f => f !== id);
    } else {
        favorites.push(id);
    }
    localStorage.setItem('favorites', JSON.stringify(favorites));
    renderCafes();
}

// Render kafice na listi kao kartice
function renderCafes() {
    const minRating = parseFloat(ratingFilter.value);
    cafesList.innerHTML = '';

    const filtered = cafes.filter(c => c.rating >= minRating);
    if(filtered.length === 0){
        cafesList.innerHTML = "<li>No cafes found in this radius or filter.</li>";
        return;
    }

    filtered.forEach(c => {
        const li = document.createElement('li');
        li.innerHTML = `
            <div>
                <strong>${c.name}</strong><br>
                Rating: ${c.rating}
            </div>
            <div class="favorite ${favorites.includes(c.id) ? 'active' : ''}">&#9733;</div>
        `;
        li.querySelector('.favorite').addEventListener('click', () => toggleFavorite(c.id));
        cafesList.appendChild(li);
    });
}

// Filter po ratingu
ratingFilter.addEventListener('change', renderCafes);

// Fetch kafice sa Overpass API
async function fetchCafes(lat, lon) {
    const radius = 2000;
    const query = `
        [out:json];
        (
          node["amenity"="cafe"](around:${radius},${lat},${lon});
          way["amenity"="cafe"](around:${radius},${lat},${lon});
        );
        out center;
    `;
    const url = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`;

    try {
        const response = await fetch(url);
        const data = await response.json();
        console.log("OSM data:", data);

        cafes = data.elements.map(el => ({
            id: el.id,
            name: el.tags?.name || "Unnamed Cafe",
            lat: el.lat || el.center?.lat,
            lon: el.lon || el.center?.lon,
            rating: Math.round((Math.random() * 2 + 3) * 10) / 10
        }));

        if(cafes.length === 0){
            cafesList.innerHTML = "<li>No cafes found in this area.</li>";
        }

    } catch (err) {
        console.error(err);
        cafesList.innerHTML = "<li>Error fetching cafes.</li>";
    }
}

// Leaflet mapa
function initMap() {
    if (!currentPosition) return;

    const map = L.map('map').setView([currentPosition.latitude, currentPosition.longitude], 15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    L.marker([currentPosition.latitude, currentPosition.longitude])
        .addTo(map).bindPopup("You are here").openPopup();

    cafes.forEach(c => {
        if(c.lat && c.lon){
            L.marker([c.lat, c.lon]).addTo(map)
                .bindPopup(`${c.name} (${c.rating})`);
        }
    });
}



