// Initialize map
const map = L.map('map').setView([35.6895, 139.6917], 13); // Default to Tokyo

// Add OpenStreetMap tile layer
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap'
}).addTo(map);

// User location marker
let userMarker = null;
let watchId = null;

// Custom icons
const userIcon = L.divIcon({
    className: 'user-marker',
    html: '<div style="width: 16px; height: 16px; background: #007AFF; border: 3px solid white; border-radius: 50%; box-shadow: 0 0 5px rgba(0,0,0,0.5);"></div>',
    iconSize: [22, 22],
    iconAnchor: [11, 11]
});

// 1. File Upload Handler (GPX / KML)
const fileInput = document.getElementById('file-input');
let currentLayer = null;

fileInput.addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (!file) return;

    // Remove previous layer
    if (currentLayer) {
        map.removeLayer(currentLayer);
    }

    const reader = new FileReader();
    reader.onload = function(e) {
        const text = e.target.result;
        const filename = file.name.toLowerCase();

        // Use omnivore to parse string directly? 
        // Omnivore usually takes a URL, but we can stick the text in a data URI or parse manualy.
        // Actually omnivore has .gpx.parse(), .kml.parse()
        
        let layer;
        if (filename.endsWith('.gpx')) {
            layer = omnivore.gpx.parse(text);
        } else if (filename.endsWith('.kml') || filename.endsWith('.xml')) {
            layer = omnivore.kml.parse(text);
        } else {
            alert('未対応のファイル形式です。GPXまたはKMLを選択してください。');
            return;
        }

        layer.on('ready', function() {
            map.fitBounds(layer.getBounds());
            
            // Style the route
            layer.eachLayer(function(l) {
                if (l.setStyle) {
                    l.setStyle({
                        color: 'red',
                        weight: 5,
                        opacity: 0.7
                    });
                }
            });
        });

        layer.addTo(map);
        currentLayer = layer;
    };
    
    reader.readAsText(file);
});


// 2. Geolocation Logic
const btnLocation = document.getElementById('btn-location');

function updateLocation(pos) {
    const lat = pos.coords.latitude;
    const lng = pos.coords.longitude;
    const accuracy = pos.coords.accuracy;

    if (!userMarker) {
        userMarker = L.marker([lat, lng], {icon: userIcon}).addTo(map);
    } else {
        userMarker.setLatLng([lat, lng]);
    }
    
    // Optionally circle for accuracy?
    // L.circle([lat, lng], {radius: accuracy}).addTo(map);
}

function startTracking() {
    if (!navigator.geolocation) {
        alert("お使いの端末はGPSに対応していません。");
        return;
    }

    // Toggle logic or just center?
    // For now, let's just ensure we are tracking and center
    navigator.geolocation.getCurrentPosition((pos) => {
        updateLocation(pos);
        map.setView([pos.coords.latitude, pos.coords.longitude], 16);
    }, (err) => {
        console.error(err);
        alert("現在地を取得できませんでした。設定を確認してください。");
    }, {
        enableHighAccuracy: true
    });

    if (!watchId) {
        watchId = navigator.geolocation.watchPosition(updateLocation, (err) => console.error(err), {
            enableHighAccuracy: true
        });
    }
}

btnLocation.addEventListener('click', startTracking);


// 3. Info Panel
document.getElementById('btn-info').addEventListener('click', () => {
    document.getElementById('info-panel').classList.remove('hidden');
});
document.getElementById('btn-close-info').addEventListener('click', () => {
    document.getElementById('info-panel').classList.add('hidden');
});
