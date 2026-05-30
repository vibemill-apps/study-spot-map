let map;
let markers = {}; // id -> marker
let spotsData = [];
let selectedId = null;

function initMap() {
    map = L.map('map').setView([40.7128, -74.006], 15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(map);

    // Load points
    fetchPoints();

    // Event listeners
    document.getElementById('category-filter').addEventListener('change', fetchPoints);
    document.getElementById('search').addEventListener('input', debounce(fetchPoints, 300));
    document.getElementById('add-spot-btn').addEventListener('click', showAddPanel);
    document.getElementById('cancel-add').addEventListener('click', hideAddPanel);
    document.getElementById('add-spot-form').addEventListener('submit', addSpot);
}

function fetchPoints() {
    const category = document.getElementById('category-filter').value;
    const search = document.getElementById('search').value;
    let url = '/api/points?';
    if (category !== 'all') url += 'category=' + encodeURIComponent(category) + '&';
    if (search) url += 'search=' + encodeURIComponent(search);
    fetch(url)
        .then(res => res.json())
        .then(data => {
            spotsData = data;
            updateMarkers();
            updateList();
        });
}

function updateMarkers() {
    // Remove old markers not in new data
    const newIds = new Set(spotsData.map(s => s.id));
    for (let id in markers) {
        if (!newIds.has(Number(id))) {
            map.removeLayer(markers[id]);
            delete markers[id];
        }
    }
    // Add/update markers
    spotsData.forEach(spot => {
        if (markers[spot.id]) {
            // Update existing marker position? Not needed for now
        } else {
            const marker = L.marker([spot.lat, spot.lng])
                .addTo(map)
                .bindPopup(`<b>${spot.name}</b><br>Noise: ${'🔊'.repeat(spot.noise_level)}<br>Availability: ${spot.availability}%<br>WiFi: ${'📶'.repeat(spot.wifi_quality)}<br>Vibe: ${spot.vibe}<br>${spot.voice_note ? '🎤 ' + spot.voice_note : ''}`);
            marker.on('click', () => selectSpot(spot.id));
            markers[spot.id] = marker;
        }
    });
}

function updateList() {
    const list = document.getElementById('spot-list');
    list.innerHTML = '';
    spotsData.forEach(spot => {
        const card = document.createElement('div');
        card.className = 'spot-card' + (spot.id === selectedId ? ' selected' : '');
        card.dataset.id = spot.id;
        card.innerHTML = `
            <h3>${spot.name}</h3>
            <div class="card-details">
                <span>${spot.category}</span>
                <span>🔊 ${spot.noise_level}/5</span>
                <span>📶 ${spot.wifi_quality}/5</span>
                <span>🪑 ${spot.availability}%</span>
            </div>
            <p class="vibe">${spot.vibe}</p>
        `;
        card.addEventListener('click', () => {
            selectSpot(spot.id);
            map.flyTo([spot.lat, spot.lng], 17);
            markers[spot.id].openPopup();
        });
        list.appendChild(card);
    });
}

function selectSpot(id) {
    selectedId = id;
    // Highlight in list
    document.querySelectorAll('.spot-card').forEach(card => {
        card.classList.toggle('selected', Number(card.dataset.id) === id);
    });
    // Highlight marker? Could add a custom icon, but for now just popup
}

function showAddPanel() {
    document.getElementById('add-spot-panel').classList.remove('hidden');
    // Pre-fill lat/lng from map center
    const center = map.getCenter();
    document.querySelector('input[name="lat"]').value = center.lat.toFixed(6);
    document.querySelector('input[name="lng"]').value = center.lng.toFixed(6);
}

function hideAddPanel() {
    document.getElementById('add-spot-panel').classList.add('hidden');
    document.getElementById('add-spot-form').reset();
}

function addSpot(e) {
    e.preventDefault();
    const form = document.getElementById('add-spot-form');
    const data = {
        name: form.name.value,
        lat: parseFloat(form.lat.value),
        lng: parseFloat(form.lng.value),
        category: form.category.value,
        noise_level: parseInt(form.noise_level.value),
        availability: parseInt(form.availability.value),
        wifi_quality: parseInt(form.wifi_quality.value),
        vibe: form.vibe.value,
        voice_note: form.voice_note.value
    };
    fetch('/api/points', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(data)
    })
    .then(res => {
        if (res.ok) {
            hideAddPanel();
            fetchPoints(); // Refresh map and list
        } else {
            alert('Error adding spot');
        }
    });
}

function debounce(func, wait) {
    let timeout;
    return function(...args) {
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(this, args), wait);
    };
}

document.addEventListener('DOMContentLoaded', initMap);