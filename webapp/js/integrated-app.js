// integrated-app.js  –  Firebase Firestore Real-time Homepage (Modular SDK v10)
import { db } from './firebase.js';
import { collection, query, orderBy, onSnapshot }
    from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';

// ─── State ───────────────────────────────────────────────────────────────────
let map              = null;
let markers          = [];
let infoWindow       = null;
let allProperties    = [];
let filteredProps    = [];
let mapReady         = false;

// ─── Google Maps initialiser (called via global bridge in index.html) ─────────
function initMap() {
    const container = document.getElementById('main-map');
    if (!container) return;

    map = new google.maps.Map(container, {
        zoom:   8,
        center: { lat: 29.9457, lng: 78.1642 },
        styles: [{ featureType: 'poi', elementType: 'labels', stylers: [{ visibility: 'off' }] }],
        mapTypeControl:    true,
        streetViewControl: true,
        fullscreenControl: true,
    });

    infoWindow = new google.maps.InfoWindow();
    mapReady   = true;

    // Render markers if Firestore data is already available
    if (allProperties.length) renderMarkers(filteredProps);
}

// Register with global bridge; also handle case where Maps loaded first
window.initMap = initMap;
if (window._mapsApiReady) initMap();

// ─── Firestore Real-time Listener ────────────────────────────────────────────
(function startFirestoreListener() {
    const q = query(collection(db, 'properties'), orderBy('createdAt', 'desc'));

    // Show loading state
    showLoadingState();

    onSnapshot(q, (snap) => {
        allProperties = snap.docs.map(d => normalise(d.id, d.data()));
        filteredProps  = [...allProperties];

        renderCards(filteredProps);
        if (mapReady) renderMarkers(filteredProps);
        updateCounts();
    }, (err) => {
        console.error('Firestore error:', err);
        showErrorState();
    });
})();

// ─── Normalise Firestore doc → internal property object ──────────────────────
function normalise(id, d) {
    return {
        id,
        name:        d.title         || 'Untitled Property',
        title:       d.title         || 'Untitled Property',
        location:    d.locationName  || '',
        city:        d.city          || extractCity(d.locationName),
        lat:         d.latitude      || 0,
        lon:         d.longitude     || 0,
        rent:        d.price         || 0,
        type:        d.propertyType  || 'Property',
        listingType: d.listingType   || 'Rent',
        bedrooms:    d.bedrooms      ?? null,
        bathrooms:   d.bathrooms     ?? null,
        image:       d.imageUrl      || 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800&q=80',
        description: d.description   || '',
        createdAt:   d.createdAt,
    };
}

function extractCity(loc) {
    if (!loc) return '';
    return loc.split(',')[0].trim();
}

// ─── Render property cards ────────────────────────────────────────────────────
function renderCards(props) {
    const grid = document.getElementById('featured-grid');
    const noR  = document.getElementById('no-results');
    if (!grid) return;

    if (!props.length) {
        grid.innerHTML = '';
        noR?.classList.remove('hidden');
        return;
    }
    noR?.classList.add('hidden');

    grid.innerHTML = props.map(p => `
        <div class="featured-card" data-id="${p.id}">
            <img src="${p.image}" alt="${p.name}" class="featured-image"
                 onerror="this.src='https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800&q=80'">
            <div class="featured-content">
                <div class="featured-header">
                    <div>
                        <h3 class="featured-title">${p.name}</h3>
                        <div class="featured-location">
                            <i class="fas fa-map-marker-alt"></i>
                            ${p.location || `${p.lat.toFixed(4)}, ${p.lon.toFixed(4)}`}
                        </div>
                    </div>
                    <span class="listing-badge">${p.listingType}</span>
                </div>
                <div class="featured-price">₹${Number(p.rent).toLocaleString('en-IN')}/month</div>
                <div class="featured-details">
                    ${p.bedrooms  != null ? `<div class="detail-item"><i class="fas fa-bed"></i><span>${p.bedrooms} Beds</span></div>`  : ''}
                    ${p.bathrooms != null ? `<div class="detail-item"><i class="fas fa-bath"></i><span>${p.bathrooms} Baths</span></div>` : ''}
                    <div class="detail-item"><i class="fas fa-tag"></i><span>${p.type}</span></div>
                </div>
                <div class="featured-actions">
                    <button class="btn-view-details" onclick="viewPropertyDetails('${p.id}')">
                        <i class="fas fa-info-circle"></i> Details
                    </button>
                    <button class="btn-ar-view" onclick="launchPropertyAR('${p.id}')">
                        <i class="fas fa-cube"></i> AR
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

// ─── Render map markers ───────────────────────────────────────────────────────
function renderMarkers(props) {
    if (!map) return;
    markers.forEach(m => m.setMap(null));
    markers = [];

    const MARKER_SVG = encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="50" viewBox="0 0 40 50">
            <path fill="#f97316" stroke="#fff" stroke-width="2"
                  d="M20 0C11.716 0 5 6.716 5 15c0 8.284 15 35 15 35S35 23.284 35 15C35 6.716 28.284 0 20 0z"/>
            <circle cx="20" cy="15" r="6" fill="#fff"/>
        </svg>`
    );

    props.forEach(p => {
        if (!p.lat || !p.lon) return;
        const marker = new google.maps.Marker({
            position:  { lat: p.lat, lng: p.lon },
            map,
            title:     p.name,
            icon: {
                url:        'data:image/svg+xml;charset=UTF-8,' + MARKER_SVG,
                scaledSize: new google.maps.Size(40, 50),
                anchor:     new google.maps.Point(20, 50),
            },
            animation: google.maps.Animation.DROP,
        });

        marker.addListener('click', () => {
            infoWindow.setContent(buildInfoContent(p));
            infoWindow.open(map, marker);
        });
        markers.push(marker);
    });

    const countEl = document.getElementById('visible-markers');
    if (countEl) countEl.textContent = markers.length;

    if (markers.length > 0) {
        const bounds = new google.maps.LatLngBounds();
        props.forEach(p => { if (p.lat && p.lon) bounds.extend({ lat: p.lat, lng: p.lon }); });
        map.fitBounds(bounds);
    }
}

function buildInfoContent(p) {
    return `
        <div style="padding:.75rem;max-width:280px;font-family:'Segoe UI',sans-serif;">
            <h3 style="margin:0 0 .4rem;color:#1e293b;font-size:1rem;">${p.name}</h3>
            ${p.location ? `<p style="margin:0 0 .4rem;color:#64748b;font-size:.85rem;"><i class="fas fa-map-marker-alt"></i> ${p.location}</p>` : ''}
            <p style="margin:0 0 .6rem;color:#f97316;font-size:1.15rem;font-weight:700;">
                ₹${Number(p.rent).toLocaleString('en-IN')}/month
            </p>
            <div style="display:flex;gap:.4rem;margin-bottom:.75rem;flex-wrap:wrap;">
                ${p.bedrooms  != null ? `<span style="background:#f1f5f9;padding:.2rem .5rem;border-radius:4px;font-size:.82rem;"><i class="fas fa-bed"></i> ${p.bedrooms} Beds</span>`  : ''}
                ${p.bathrooms != null ? `<span style="background:#f1f5f9;padding:.2rem .5rem;border-radius:4px;font-size:.82rem;"><i class="fas fa-bath"></i> ${p.bathrooms} Baths</span>` : ''}
                <span style="background:#f1f5f9;padding:.2rem .5rem;border-radius:4px;font-size:.82rem;">${p.type}</span>
            </div>
            <button onclick="launchPropertyAR('${p.id}')"
                    style="width:100%;padding:.65rem;background:linear-gradient(135deg,#f97316,#ea580c);
                           color:white;border:none;border-radius:8px;font-weight:600;
                           cursor:pointer;font-size:.9rem;">
                <i class="fas fa-cube"></i> View in AR
            </button>
        </div>`;
}

// ─── Search ───────────────────────────────────────────────────────────────────
function performSearch() {
    const term = document.getElementById('main-search-input')?.value.toLowerCase().trim() || '';

    if (!term) {
        filteredProps = [...allProperties];
    } else {
        filteredProps = allProperties.filter(p =>
            p.name.toLowerCase().includes(term)      ||
            p.location.toLowerCase().includes(term)  ||
            p.city.toLowerCase().includes(term)      ||
            p.type.toLowerCase().includes(term)      ||
            p.listingType.toLowerCase().includes(term)
        );
    }

    renderCards(filteredProps);
    renderMarkers(filteredProps);
    updateCounts();

    document.getElementById('featured')?.scrollIntoView({ behavior: 'smooth' });
}

// ─── Filter by type chip ──────────────────────────────────────────────────────
function filterByType(type) {
    document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
    event?.target?.classList.add('active');

    if (type === 'all') {
        filteredProps = [...allProperties];
    } else if (type === 'rent' || type === 'lease') {
        filteredProps = allProperties.filter(p => p.listingType.toLowerCase() === type);
    } else {
        filteredProps = allProperties.filter(p => p.type.toLowerCase() === type.toLowerCase());
    }
    renderCards(filteredProps);
    renderMarkers(filteredProps);
    updateCounts();
}

// ─── Map dropdown filters ──────────────────────────────────────────────────────
function filterMapByCity() {
    const city = document.getElementById('city-filter')?.value;
    filteredProps = city === 'all'
        ? [...allProperties]
        : allProperties.filter(p => p.city === city);
    renderCards(filteredProps);
    renderMarkers(filteredProps);
    updateCounts();
}

function filterMapByType() {
    const type = document.getElementById('type-filter')?.value;
    filteredProps = type === 'all'
        ? [...allProperties]
        : allProperties.filter(p => p.type === type);
    renderCards(filteredProps);
    renderMarkers(filteredProps);
    updateCounts();
}

// ─── Clear search ─────────────────────────────────────────────────────────────
function clearSearch() {
    const inp = document.getElementById('main-search-input');
    if (inp) inp.value = '';
    filteredProps = [...allProperties];
    document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
    document.querySelector('.filter-chip[data-filter="all"]')?.classList.add('active');
    renderCards(filteredProps);
    renderMarkers(filteredProps);
    updateCounts();
    document.getElementById('no-results')?.classList.add('hidden');
}

// ─── Counts ───────────────────────────────────────────────────────────────────
function updateCounts() {
    const totalEl   = document.getElementById('total-properties');
    const visibleEl = document.getElementById('visible-markers');
    if (totalEl)   totalEl.textContent   = allProperties.length;
    if (visibleEl) visibleEl.textContent = filteredProps.length;
}

// ─── View / AR ────────────────────────────────────────────────────────────────
function viewPropertyDetails(id) {
    const p = allProperties.find(x => x.id === id);
    if (!p) return;
    sessionStorage.setItem('selectedProperty', JSON.stringify(p));
    const details = [
        `📍 ${p.location || `${p.lat.toFixed(4)}, ${p.lon.toFixed(4)}`}`,
        `💰 ₹${Number(p.rent).toLocaleString('en-IN')}/month`,
        `🏠 ${p.type} — ${p.listingType}`,
        p.bedrooms  != null ? `🛏  ${p.bedrooms} Bedrooms`  : '',
        p.bathrooms != null ? `🚿 ${p.bathrooms} Bathrooms` : '',
        `\n${p.description}`,
    ].filter(Boolean).join('\n');
    alert(`${p.name}\n${'─'.repeat(40)}\n${details}`);
}

function launchPropertyAR(id) {
    const p = allProperties.find(x => x.id === id);
    if (!p) return;
    sessionStorage.setItem('arProperty', JSON.stringify(p));
    window.location.href = 'ar-property.html?id=' + id;
}

// ─── Loading / error states ───────────────────────────────────────────────────
function showLoadingState() {
    const grid = document.getElementById('featured-grid');
    if (!grid) return;
    grid.innerHTML = `
        <div style="grid-column:1/-1;text-align:center;padding:4rem 2rem;color:#6b7280;">
            <i class="fas fa-spinner fa-spin" style="font-size:2.5rem;margin-bottom:1rem;color:#1a2b6d;"></i>
            <p style="font-size:1rem;">Loading properties from Firebase…</p>
        </div>`;
}

function showErrorState() {
    const grid = document.getElementById('featured-grid');
    if (!grid) return;
    grid.innerHTML = `
        <div style="grid-column:1/-1;text-align:center;padding:4rem 2rem;color:#6b7280;">
            <i class="fas fa-exclamation-triangle" style="font-size:2.5rem;margin-bottom:1rem;opacity:.5;"></i>
            <h3>Unable to load properties</h3>
            <p>Please check your internet connection and try refreshing.</p>
        </div>`;
}

// ─── DOM ready: wires up search & mobile menu ─────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    // Enter key on search
    document.getElementById('main-search-input')
        ?.addEventListener('keypress', e => { if (e.key === 'Enter') performSearch(); });

    // Activate "All" chip by default
    document.querySelector('.filter-chip[data-filter="all"]')?.classList.add('active');

    // Mobile menu toggle
    const toggle  = document.getElementById('mobile-menu-toggle');
    const navMenu = document.querySelector('.nav-menu');
    if (toggle && navMenu) {
        toggle.addEventListener('click', () => {
            navMenu.classList.toggle('active');
            const icon = toggle.querySelector('i');
            icon.className = navMenu.classList.contains('active') ? 'fas fa-times' : 'fas fa-bars';
        });
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', () => {
                navMenu.classList.remove('active');
                const icon = toggle.querySelector('i');
                if (icon) icon.className = 'fas fa-bars';
            });
        });
    }
});

// ─── Exports for global callbacks / inline onclick handlers ──────────────────
window.performSearch      = performSearch;
window.clearSearch        = clearSearch;
window.filterByType       = filterByType;
window.filterMapByCity    = filterMapByCity;
window.filterMapByType    = filterMapByType;
window.viewPropertyDetails = viewPropertyDetails;
window.launchPropertyAR   = launchPropertyAR;
