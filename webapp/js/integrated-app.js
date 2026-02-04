// Integrated Application - Maps, Search, Featured Properties, and AR
let map;
let markers = [];
let allProperties = [];
let filteredProperties = [];
let infoWindow;
let mapInitialized = false;
let propertiesLoaded = false;

// Initialize Google Map
function initMap() {
    // Check if map container exists
    const mapContainer = document.getElementById('main-map');
    if (!mapContainer) {
        console.error('Map container not found');
        return;
    }
    
    // Center on Uttarakhand
    const uttarakhandCenter = { lat: 29.9457, lng: 78.1642 };
    
    try {
        map = new google.maps.Map(mapContainer, {
            zoom: 8,
            center: uttarakhandCenter,
            styles: [
                {
                    featureType: 'poi',
                    elementType: 'labels',
                    stylers: [{ visibility: 'off' }]
                }
            ],
            mapTypeControl: true,
            streetViewControl: true,
            fullscreenControl: true
        });
        
        infoWindow = new google.maps.InfoWindow();
        mapInitialized = true;
        
        console.log('✅ Map initialized successfully');
        
        // Load properties after map is ready
        loadAllProperties();
    } catch (error) {
        console.error('Map initialization error:', error);
        // Retry after a short delay
        setTimeout(() => {
            if (!mapInitialized) {
                console.log('Retrying map initialization...');
                initMap();
            }
        }, 1000);
    }
}

// Load all properties
function loadAllProperties() {
    // Check if properties data is available
    if (typeof uttarakhandProperties === 'undefined') {
        console.error('Properties data not loaded yet, retrying...');
        setTimeout(loadAllProperties, 500);
        return;
    }
    
    allProperties = uttarakhandProperties;
    filteredProperties = [...allProperties];
    propertiesLoaded = true;
    
    console.log(`✅ Loaded ${allProperties.length} properties`);
    
    // Update UI
    renderFeaturedProperties(filteredProperties);
    
    // Only render map markers if map is initialized
    if (mapInitialized && map) {
        renderMapMarkers(filteredProperties);
    } else {
        console.log('Map not ready yet, will render markers when ready');
    }
    
    updatePropertyCount();
}

// Render featured properties cards
function renderFeaturedProperties(properties) {
    const grid = document.getElementById('featured-grid');
    const noResults = document.getElementById('no-results');
    
    if (properties.length === 0) {
        grid.innerHTML = '';
        noResults.classList.remove('hidden');
        return;
    }
    
    noResults.classList.add('hidden');
    
    grid.innerHTML = properties.map(property => `
        <div class="featured-card" data-property-id="${property.id}">
            <img src="${property.image}" alt="${property.name}" class="featured-image">
            <div class="featured-content">
                <div class="featured-header">
                    <div>
                        <h3 class="featured-title">${property.name}</h3>
                        <div class="featured-location">
                            <i class="fas fa-map-marker-alt"></i>
                            ${property.location}
                        </div>
                    </div>
                    <span class="listing-badge">${property.listingType}</span>
                </div>
                <div class="featured-price">₹${property.rent.toLocaleString()}/month</div>
                <div class="featured-details">
                    <div class="detail-item">
                        <i class="fas fa-bed"></i>
                        <span>${property.bedrooms} Beds</span>
                    </div>
                    <div class="detail-item">
                        <i class="fas fa-bath"></i>
                        <span>${property.bathrooms} Baths</span>
                    </div>
                    <div class="detail-item">
                        <i class="fas fa-ruler-combined"></i>
                        <span>${property.area}</span>
                    </div>
                </div>
                <div class="featured-actions">
                    <button class="btn-view-details" onclick="viewPropertyDetails(${property.id})">
                        <i class="fas fa-info-circle"></i> Details
                    </button>
                    <button class="btn-ar-view" onclick="launchPropertyAR(${property.id})">
                        <i class="fas fa-cube"></i> AR
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

// Render map markers
function renderMapMarkers(properties) {
    // Check if map is initialized
    if (!map || !mapInitialized) {
        console.log('⚠️ Map not initialized, skipping marker rendering');
        return;
    }
    
    // Clear existing markers
    markers.forEach(marker => marker.setMap(null));
    markers = [];
    
    // Create new markers
    properties.forEach(property => {
        const marker = new google.maps.Marker({
            position: { lat: property.lat, lng: property.lon },
            map: map,
            title: property.name,
            icon: {
                url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
                    <svg xmlns="http://www.w3.org/2000/svg" width="40" height="50" viewBox="0 0 40 50">
                        <path fill="#f97316" stroke="#fff" stroke-width="2" d="M20 0C11.716 0 5 6.716 5 15c0 8.284 15 35 15 35s15-26.716 15-35C35 6.716 28.284 0 20 0z"/>
                        <circle cx="20" cy="15" r="6" fill="#fff"/>
                    </svg>
                `),
                scaledSize: new google.maps.Size(40, 50),
                anchor: new google.maps.Point(20, 50)
            },
            animation: google.maps.Animation.DROP
        });
        
        // Add click listener
        marker.addListener('click', () => {
            showMarkerInfo(property, marker);
        });
        
        markers.push(marker);
    });
    
    // Update visible count
    document.getElementById('visible-markers').textContent = properties.length;
    
    // Fit bounds if properties exist
    if (properties.length > 0) {
        const bounds = new google.maps.LatLngBounds();
        properties.forEach(property => {
            bounds.extend({ lat: property.lat, lng: property.lon });
        });
        map.fitBounds(bounds);
    }
}

// Show marker info window
function showMarkerInfo(property, marker) {
    const content = `
        <div style="padding: 1rem; max-width: 300px;">
            <h3 style="margin: 0 0 0.5rem 0; color: #1e293b; font-size: 1.1rem;">${property.name}</h3>
            <p style="margin: 0 0 0.5rem 0; color: #64748b; font-size: 0.9rem;">
                <i class="fas fa-map-marker-alt"></i> ${property.location}
            </p>
            <p style="margin: 0 0 0.75rem 0; color: #f97316; font-size: 1.25rem; font-weight: 700;">
                ₹${property.rent.toLocaleString()}/month
            </p>
            <div style="display: flex; gap: 0.5rem; margin-bottom: 0.75rem;">
                <span style="background: #f1f5f9; padding: 0.25rem 0.5rem; border-radius: 4px; font-size: 0.85rem;">
                    <i class="fas fa-bed"></i> ${property.bedrooms} Beds
                </span>
                <span style="background: #f1f5f9; padding: 0.25rem 0.5rem; border-radius: 4px; font-size: 0.85rem;">
                    <i class="fas fa-bath"></i> ${property.bathrooms} Baths
                </span>
            </div>
            <button 
                onclick="launchPropertyAR(${property.id})" 
                style="width: 100%; padding: 0.75rem; background: linear-gradient(135deg, #f97316 0%, #ea580c 100%); color: white; border: none; border-radius: 8px; font-weight: 600; cursor: pointer; font-size: 0.95rem;">
                <i class="fas fa-cube"></i> View in AR
            </button>
        </div>
    `;
    
    infoWindow.setContent(content);
    infoWindow.open(map, marker);
}

// Search functionality
function performSearch() {
    const searchTerm = document.getElementById('main-search-input').value.toLowerCase().trim();
    
    if (!searchTerm) {
        filteredProperties = [...allProperties];
    } else {
        filteredProperties = allProperties.filter(property => {
            return (
                property.name.toLowerCase().includes(searchTerm) ||
                property.location.toLowerCase().includes(searchTerm) ||
                property.city.toLowerCase().includes(searchTerm) ||
                property.type.toLowerCase().includes(searchTerm) ||
                property.listingType.toLowerCase().includes(searchTerm)
            );
        });
    }
    
    // If no results found, show message but keep original properties visible
    if (filteredProperties.length === 0 && searchTerm) {
        // Show no results message
        const grid = document.getElementById('featured-grid');
        const noResults = document.getElementById('no-results');
        
        noResults.classList.remove('hidden');
        grid.innerHTML = '';
        
        // Keep map showing all properties
        renderMapMarkers(allProperties);
    } else {
        // Show filtered results
        renderFeaturedProperties(filteredProperties);
        renderMapMarkers(filteredProperties);
    }
    
    updatePropertyCount();
    
    // Scroll to results
    document.getElementById('featured').scrollIntoView({ behavior: 'smooth' });
}

// Filter by type
function filterByType(type) {
    // Update active filter chip
    document.querySelectorAll('.filter-chip').forEach(chip => {
        chip.classList.remove('active');
    });
    event.target.classList.add('active');
    
    if (type === 'all') {
        filteredProperties = [...allProperties];
    } else if (type === 'rent' || type === 'lease') {
        filteredProperties = allProperties.filter(p => 
            p.listingType.toLowerCase() === type
        );
    } else {
        filteredProperties = allProperties.filter(p => 
            p.type.toLowerCase() === type.toLowerCase()
        );
    }
    
    renderFeaturedProperties(filteredProperties);
    renderMapMarkers(filteredProperties);
    updatePropertyCount();
}

// Filter map by city
function filterMapByCity() {
    const city = document.getElementById('city-filter').value;
    
    if (city === 'all') {
        filteredProperties = [...allProperties];
    } else {
        filteredProperties = allProperties.filter(p => p.city === city);
    }
    
    renderFeaturedProperties(filteredProperties);
    renderMapMarkers(filteredProperties);
    updatePropertyCount();
}

// Filter map by type
function filterMapByType() {
    const type = document.getElementById('type-filter').value;
    
    if (type === 'all') {
        filteredProperties = [...allProperties];
    } else {
        filteredProperties = allProperties.filter(p => p.type === type);
    }
    
    renderFeaturedProperties(filteredProperties);
    renderMapMarkers(filteredProperties);
    updatePropertyCount();
}

// Update property count
function updatePropertyCount() {
    document.getElementById('total-properties').textContent = allProperties.length;
    document.getElementById('visible-markers').textContent = filteredProperties.length;
}

// View property details
function viewPropertyDetails(propertyId) {
    const property = allProperties.find(p => p.id === propertyId);
    if (!property) return;
    
    // Store property in session storage
    sessionStorage.setItem('selectedProperty', JSON.stringify(property));
    
    // For now, show alert (you can create a modal or detail page)
    alert(`Property Details:\n\n${property.name}\n${property.location}\n\n${property.description}\n\nAmenities:\n${property.amenities.join(', ')}`);
}

// Launch AR for specific property
function launchPropertyAR(propertyId) {
    const property = allProperties.find(p => p.id === propertyId);
    if (!property) return;
    
    // Store property in session storage for AR view
    sessionStorage.setItem('arProperty', JSON.stringify(property));
    
    // Redirect to AR view
    window.location.href = '../ar-property.html?id=' + propertyId;
}

// Clear search and reset to all properties
function clearSearch() {
    document.getElementById('main-search-input').value = '';
    filteredProperties = [...allProperties];
    
    // Reset active filter
    document.querySelectorAll('.filter-chip').forEach(chip => {
        chip.classList.remove('active');
    });
    const allFilter = document.querySelector('.filter-chip[data-filter="all"]');
    if (allFilter) {
        allFilter.classList.add('active');
    }
    
    // Render all properties
    renderFeaturedProperties(filteredProperties);
    renderMapMarkers(filteredProperties);
    updatePropertyCount();
    
    // Hide no results message
    document.getElementById('no-results').classList.add('hidden');
}

// Search on Enter key
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 Page loaded, initializing...');
    
    // Load properties immediately even if map isn't ready
    setTimeout(() => {
        if (!propertiesLoaded) {
            console.log('⚠️ Properties not loaded yet, forcing load...');
            loadAllProperties();
        }
    }, 2000);
    
    const searchInput = document.getElementById('main-search-input');
    if (searchInput) {
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                performSearch();
            }
        });
        
        // Add input event to show clear button
        searchInput.addEventListener('input', (e) => {
            const clearBtn = document.getElementById('clear-search-btn');
            if (clearBtn) {
                clearBtn.style.display = e.target.value ? 'block' : 'none';
            }
        });
    }
    
    // Set first filter as active
    const firstFilter = document.querySelector('.filter-chip[data-filter="all"]');
    if (firstFilter) {
        firstFilter.classList.add('active');
    }
});

// Page visibility handler - reload properties when returning to page
document.addEventListener('visibilitychange', () => {
    if (!document.hidden && allProperties.length > 0) {
        // Page became visible again (user returned from AR view)
        // Reload the current filtered state
        if (filteredProperties.length === 0) {
            filteredProperties = [...allProperties];
        }
        renderFeaturedProperties(filteredProperties);
        renderMapMarkers(filteredProperties);
    }
});

// Mobile menu toggle
const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
const navMenu = document.querySelector('.nav-menu');

if (mobileMenuToggle && navMenu) {
    mobileMenuToggle.addEventListener('click', () => {
        navMenu.classList.toggle('active');
        const icon = mobileMenuToggle.querySelector('i');
        if (navMenu.classList.contains('active')) {
            icon.classList.remove('fa-bars');
            icon.classList.add('fa-times');
        } else {
            icon.classList.remove('fa-times');
            icon.classList.add('fa-bars');
        }
    });
    
    // Close menu when clicking on a link
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', () => {
            navMenu.classList.remove('active');
            const icon = mobileMenuToggle.querySelector('i');
            icon.classList.remove('fa-times');
            icon.classList.add('fa-bars');
        });
    });
}

// Export for global access
window.initMap = initMap;
window.performSearch = performSearch;
window.clearSearch = clearSearch;
window.filterByType = filterByType;
window.filterMapByCity = filterMapByCity;
window.filterMapByType = filterMapByType;
window.viewPropertyDetails = viewPropertyDetails;
window.launchPropertyAR = launchPropertyAR;
