// admin-dashboard.js  –  Firebase-powered Admin Dashboard (Modular SDK v10)
import { db, auth } from './firebase.js';
import { signOut, onAuthStateChanged }
    from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js';
import {
    collection, addDoc, deleteDoc, doc,
    onSnapshot, query, orderBy, serverTimestamp
} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';

// ─── State ───────────────────────────────────────────────────────────────────
let adminMap       = null;
let propMarker     = null;
let autocomplete   = null;
let selectedLat    = null;
let selectedLng    = null;
let selectedAddr   = '';
let pendingDeleteId = null;
let unsubscribeProps = null;

// ─── Auth Guard ───────────────────────────────────────────────────────────────
onAuthStateChanged(auth, (user) => {
    if (!user) {
        window.location.href = 'login.html';
        return;
    }
    // Show the dashboard
    document.getElementById('auth-loading').style.display     = 'none';
    document.getElementById('dashboard-container').style.display = '';

    // Display user initials
    const initials = (user.displayName || user.email || 'AD')
        .split(/[\s@]/)[0].substring(0, 2).toUpperCase();
    document.getElementById('user-initials').textContent = initials;

    // Boot app
    bootDashboard();
});

// ─── Boot ────────────────────────────────────────────────────────────────────
function bootDashboard() {
    setupNavigation();
    setupLogout();
    setupDeleteModal();
    setupAddPropertyForm();
    startPropertiesListener();

    // Show overview by default
    showSection('overview');

    // Register Maps callback (called by global bridge when API is ready)
    window._adminMapInit = initPropertyMap;
    // If Maps API already loaded before module ran
    if (window._adminMapsReady) initPropertyMap();
}

// ─── SPA Navigation ──────────────────────────────────────────────────────────
const SECTION_META = {
    'overview':     ['Admin Dashboard',      'Manage properties and users'],
    'add-property': ['Add New Property',     'Fill in property details and location'],
    'manage':       ['Property Management',  'View and manage all listings'],
};

function showSection(name) {
    document.querySelectorAll('[data-section]').forEach(el =>
        el.classList.toggle('active', el.dataset.section === name));
    document.querySelectorAll('.page-section').forEach(s => s.classList.remove('active'));
    document.getElementById(`section-${name}`)?.classList.add('active');

    const [title, sub] = SECTION_META[name] || ['Dashboard', ''];
    document.getElementById('page-title').textContent    = title;
    document.getElementById('page-subtitle').textContent = sub;

    // Resize map when section becomes visible
    if (name === 'add-property' && adminMap) {
        setTimeout(() => google.maps.event.trigger(adminMap, 'resize'), 100);
    }
}

function setupNavigation() {
    document.querySelectorAll('[data-section]').forEach(item => {
        item.addEventListener('click', e => {
            e.preventDefault();
            showSection(item.dataset.section);
        });
    });
    document.getElementById('btn-goto-add')?.addEventListener('click',  () => showSection('add-property'));
    document.getElementById('empty-add-btn')?.addEventListener('click', () => showSection('add-property'));
}

// ─── Logout ───────────────────────────────────────────────────────────────────
function setupLogout() {
    document.getElementById('btn-logout')?.addEventListener('click', async () => {
        if (unsubscribeProps) unsubscribeProps();
        await signOut(auth);
        window.location.href = 'login.html';
    });
}

// ─── Firestore Listener ──────────────────────────────────────────────────────
function startPropertiesListener() {
    const q = query(collection(db, 'properties'), orderBy('createdAt', 'desc'));
    unsubscribeProps = onSnapshot(q, (snap) => {
        const props = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        updateStats(props);
        renderTable(props);
        renderRecentActivities(props.slice(0, 6));
    }, err => {
        console.error('Firestore snapshot error:', err);
        showToast('Error fetching properties. Check console.', 'error');
    });
}

// ─── Stats ────────────────────────────────────────────────────────────────────
function updateStats(props) {
    const total  = props.length;
    const cities = new Set(props.map(p => p.city || '').filter(Boolean)).size;
    const rent   = props.filter(p => p.listingType === 'Rent').length;
    const lease  = props.filter(p => p.listingType === 'Lease').length;

    document.getElementById('stat-total-count').textContent  = total;
    document.getElementById('stat-cities').textContent       = cities || '—';
    document.getElementById('stat-rent-count').textContent   = rent;
    document.getElementById('stat-lease-count').textContent  = lease;
    document.getElementById('stat-count-label').textContent  =
        total === 1 ? '1 property in Firebase' : `${total} properties in Firebase`;
}

// ─── Render Table ─────────────────────────────────────────────────────────────
function renderTable(props) {
    const tbody      = document.getElementById('properties-table-body');
    const emptyState = document.getElementById('empty-state');

    if (!props.length) {
        tbody.innerHTML = '';
        emptyState.classList.remove('hidden');
        return;
    }
    emptyState.classList.add('hidden');

    tbody.innerHTML = props.map(p => `
        <tr>
            <td>
                <div class="property-cell">
                    ${p.imageUrl
                        ? `<img class="prop-img-thumb" src="${esc(p.imageUrl)}" alt="${esc(p.title)}"
                               onerror="this.style.display='none';this.nextElementSibling.style.display='flex';">
                           <div class="prop-icon-placeholder" style="display:none;"><i class="fas fa-building"></i></div>`
                        : `<div class="prop-icon-placeholder"><i class="fas fa-building"></i></div>`
                    }
                    <span>${esc(p.title)}</span>
                </div>
            </td>
            <td>${p.locationName ? esc(p.locationName).substring(0, 30) + (p.locationName.length > 30 ? '…' : '') : `${(p.latitude||0).toFixed(4)}, ${(p.longitude||0).toFixed(4)}`}</td>
            <td>₹${Number(p.price).toLocaleString('en-IN')}/mo</td>
            <td><span class="badge available">${esc(p.propertyType || 'Property')}</span></td>
            <td>${p.createdAt ? fmtDate(p.createdAt.toDate()) : '—'}</td>
            <td>
                <button class="btn-delete" title="Delete property" data-id="${p.id}">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');

    // Attach delete listeners
    tbody.querySelectorAll('.btn-delete').forEach(btn => {
        btn.addEventListener('click', () => openDeleteModal(btn.dataset.id));
    });
}

// ─── Recent Activities ─────────────────────────────────────────────────────────
function renderRecentActivities(props) {
    const list = document.getElementById('recent-activities-list');
    if (!list) return;

    if (!props.length) {
        list.innerHTML = '<p class="no-activity">No properties yet — add your first one!</p>';
        return;
    }

    list.innerHTML = props.map(p => `
        <div class="activity-item">
            <div class="activity-icon" style="background:#667eea;">
                <i class="fas fa-plus"></i>
            </div>
            <div class="activity-content">
                <h4>${esc(p.title)}</h4>
                <p>₹${Number(p.price).toLocaleString('en-IN')}/mo &bull; ${esc(p.propertyType || 'Property')}
                   ${p.city ? ' &bull; ' + esc(p.city) : ''}</p>
                <span class="activity-time">${p.createdAt ? fmtDate(p.createdAt.toDate()) : '—'}</span>
            </div>
        </div>
    `).join('');
}

// ─── Delete Modal ─────────────────────────────────────────────────────────────
function setupDeleteModal() {
    const modal = document.getElementById('delete-modal');
    document.getElementById('modal-cancel')?.addEventListener('click',  closeDeleteModal);
    document.getElementById('modal-confirm')?.addEventListener('click', confirmDelete);
    modal?.addEventListener('click', e => { if (e.target === modal) closeDeleteModal(); });
}

function openDeleteModal(id) {
    pendingDeleteId = id;
    document.getElementById('delete-modal').classList.add('open');
}

function closeDeleteModal() {
    pendingDeleteId = null;
    document.getElementById('delete-modal').classList.remove('open');
}

async function confirmDelete() {
    if (!pendingDeleteId) return;
    const id = pendingDeleteId;
    closeDeleteModal();
    try {
        await deleteDoc(doc(db, 'properties', id));
        showToast('Property deleted successfully.', 'success');
    } catch (err) {
        console.error('Delete error:', err);
        showToast('Failed to delete. Please try again.', 'error');
    }
}

// ─── Google Maps for Add-Property ────────────────────────────────────────────
function initPropertyMap() {
    const container = document.getElementById('add-property-map');
    if (!container || !window.google?.maps) return;

    adminMap = new google.maps.Map(container, {
        zoom:              8,
        center:            { lat: 29.9457, lng: 78.1642 },
        mapTypeControl:    false,
        streetViewControl: false,
        fullscreenControl: false,
        zoomControlOptions: { position: google.maps.ControlPosition.RIGHT_CENTER },
    });

    // Click on map → drop marker
    adminMap.addListener('click', e => {
        const lat = e.latLng.lat();
        const lng = e.latLng.lng();
        setLocation(lat, lng, `${lat.toFixed(5)}, ${lng.toFixed(5)}`);
    });

    // Places Autocomplete
    const searchEl = document.getElementById('location-search-input');
    if (searchEl && window.google.maps.places) {
        autocomplete = new google.maps.places.Autocomplete(searchEl, {
            types: ['geocode', 'establishment'],
        });
        autocomplete.addListener('place_changed', () => {
            const place = autocomplete.getPlace();
            if (!place.geometry?.location) {
                showFormMsg('No location found. Try a different search.', 'error');
                return;
            }
            const lat  = place.geometry.location.lat();
            const lng  = place.geometry.location.lng();
            const addr = place.formatted_address || place.name || '';
            setLocation(lat, lng, addr);
            adminMap.panTo({ lat, lng });
            adminMap.setZoom(14);
        });
    }
}

function setLocation(lat, lng, label) {
    selectedLat  = lat;
    selectedLng  = lng;
    selectedAddr = label;

    // Sync coordinate inputs
    const latEl = document.getElementById('prop-lat');
    const lngEl = document.getElementById('prop-lng');
    if (latEl) latEl.value = lat.toFixed(6);
    if (lngEl) lngEl.value = lng.toFixed(6);

    // Move / create marker
    if (propMarker) {
        propMarker.setPosition({ lat, lng });
    } else {
        propMarker = new google.maps.Marker({
            position:  { lat, lng },
            map:       adminMap,
            animation: google.maps.Animation.DROP,
            title:     'Property Location',
        });
    }

    // Show green confirmed bar
    const display = document.getElementById('selected-location-display');
    const textEl  = document.getElementById('selected-location-text');
    if (display && textEl) {
        textEl.textContent = label.length > 70 ? label.substring(0, 70) + '…' : label;
        display.classList.remove('hidden');
    }
    clearFormMsg();
}

// ─── Add Property Form ───────────────────────────────────────────────────────
function setupAddPropertyForm() {
    // Manual lat/lng inputs
    ['prop-lat', 'prop-lng'].forEach(id => {
        document.getElementById(id)?.addEventListener('change', syncManualCoords);
    });

    document.getElementById('add-property-form')
        ?.addEventListener('submit', handleAddProperty);
}

function syncManualCoords() {
    const lat = parseFloat(document.getElementById('prop-lat')?.value);
    const lng = parseFloat(document.getElementById('prop-lng')?.value);
    if (!isNaN(lat) && !isNaN(lng)) {
        setLocation(lat, lng, `${lat.toFixed(5)}, ${lng.toFixed(5)}`);
        adminMap?.panTo({ lat, lng });
    }
}

async function handleAddProperty(e) {
    e.preventDefault();

    if (selectedLat === null || selectedLng === null) {
        showFormMsg('Please select a location — search, click the map, or enter coordinates.', 'error');
        return;
    }

    const title       = document.getElementById('prop-title').value.trim();
    const description = document.getElementById('prop-desc').value.trim();
    const priceRaw    = document.getElementById('prop-price').value;
    const price       = parseFloat(priceRaw);
    const imageUrl    = document.getElementById('prop-image').value.trim();
    const propType    = document.getElementById('prop-type').value;
    const listingType = document.getElementById('prop-listing-type').value;
    const bedroomsRaw = document.getElementById('prop-bedrooms').value;
    const bathroomsRaw= document.getElementById('prop-bathrooms').value;
    const city        = document.getElementById('prop-city').value.trim();

    // Validation
    if (!title)                          { showFormMsg('Property title is required.', 'error'); return; }
    if (!description)                    { showFormMsg('Description is required.', 'error'); return; }
    if (isNaN(price) || price <= 0)      { showFormMsg('Enter a valid price greater than 0.', 'error'); return; }

    const btn = document.getElementById('btn-submit-property');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving to Firebase…';

    try {
        await addDoc(collection(db, 'properties'), {
            title,
            description,
            price,
            imageUrl:     imageUrl || '',
            locationName: selectedAddr || '',
            latitude:     selectedLat,
            longitude:    selectedLng,
            propertyType: propType,
            listingType,
            city:         city || '',
            bedrooms:     bedroomsRaw  ? parseInt(bedroomsRaw,  10) : null,
            bathrooms:    bathroomsRaw ? parseInt(bathroomsRaw, 10) : null,
            createdAt:    serverTimestamp(),
        });

        showFormMsg('Property added successfully! It is now live on the homepage.', 'success');
        resetAddForm();
        showToast('Property added to Firebase!', 'success');
        setTimeout(() => showSection('manage'), 2000);

    } catch (err) {
        console.error('Add property error:', err);
        showFormMsg('Failed to save property. ' + err.message, 'error');
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-plus"></i> Add Property to Firebase';
    }
}

function resetAddForm() {
    document.getElementById('add-property-form').reset();
    selectedLat  = null;
    selectedLng  = null;
    selectedAddr = '';
    if (propMarker) { propMarker.setMap(null); propMarker = null; }
    document.getElementById('selected-location-display')?.classList.add('hidden');
}

// ─── Form message helpers ─────────────────────────────────────────────────────
function showFormMsg(text, type) {
    const el = document.getElementById('form-message');
    if (!el) return;
    el.innerHTML = `<div class="form-msg form-msg--${type}">
        <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>${text}
    </div>`;
    if (type === 'success') setTimeout(clearFormMsg, 5000);
}
function clearFormMsg() {
    const el = document.getElementById('form-message');
    if (el) el.innerHTML = '';
}

// ─── Toast ────────────────────────────────────────────────────────────────────
let toastTimer = null;
function showToast(msg, type) {
    const el = document.getElementById('toast-el');
    if (!el) return;
    clearTimeout(toastTimer);
    el.className = `toast toast--${type}`;
    el.innerHTML = `<i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>${msg}`;
    requestAnimationFrame(() => el.classList.add('show'));
    toastTimer = setTimeout(() => el.classList.remove('show'), 3500);
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
function esc(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;')
        .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function fmtDate(date) {
    const diff  = Date.now() - date.getTime();
    const mins  = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days  = Math.floor(diff / 86400000);
    if (mins  < 1)  return 'Just now';
    if (mins  < 60) return `${mins}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days  < 7)  return `${days}d ago`;
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}
