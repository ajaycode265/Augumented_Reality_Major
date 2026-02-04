// Mock property data
const properties = [
    {
        id: 1,
        title: '2BHK Modern Apartment',
        location: 'Koramangala, Bangalore',
        lat: 12.9352,
        lon: 77.6245,
        price: 25000,
        type: 'apartment',
        bedrooms: 2,
        bathrooms: 2,
        area: 1200,
        image: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800',
        available: true,
        verified: true,
        amenities: ['WiFi', 'Parking', 'Security', 'Gym']
    },
    {
        id: 2,
        title: '3BHK Luxury Villa',
        location: 'Whitefield, Bangalore',
        lat: 12.9698,
        lon: 77.7500,
        price: 45000,
        type: 'villa',
        bedrooms: 3,
        bathrooms: 3,
        area: 2500,
        image: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800',
        available: true,
        verified: true,
        amenities: ['WiFi', 'Parking', 'Security', 'Pool', 'Garden']
    },
    {
        id: 3,
        title: '1BHK Cozy Studio',
        location: 'Indiranagar, Bangalore',
        lat: 12.9716,
        lon: 77.6412,
        price: 18000,
        type: 'studio',
        bedrooms: 1,
        bathrooms: 1,
        area: 650,
        image: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800',
        available: true,
        verified: true,
        amenities: ['WiFi', 'Parking', 'Security']
    },
    {
        id: 4,
        title: '2BHK Premium Flat',
        location: 'HSR Layout, Bangalore',
        lat: 12.9121,
        lon: 77.6446,
        price: 28000,
        type: 'apartment',
        bedrooms: 2,
        bathrooms: 2,
        area: 1350,
        image: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800',
        available: true,
        verified: true,
        amenities: ['WiFi', 'Parking', 'Security', 'Gym', 'Club House']
    },
    {
        id: 5,
        title: '4BHK Penthouse',
        location: 'MG Road, Bangalore',
        lat: 12.9759,
        lon: 77.6061,
        price: 75000,
        type: 'apartment',
        bedrooms: 4,
        bathrooms: 4,
        area: 3200,
        image: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800',
        available: true,
        verified: true,
        amenities: ['WiFi', 'Parking', 'Security', 'Gym', 'Pool', 'Terrace']
    },
    {
        id: 6,
        title: '1BHK Budget Apartment',
        location: 'Electronic City, Bangalore',
        lat: 12.8456,
        lon: 77.6603,
        price: 15000,
        type: 'apartment',
        bedrooms: 1,
        bathrooms: 1,
        area: 550,
        image: 'https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=800',
        available: true,
        verified: true,
        amenities: ['WiFi', 'Parking', 'Security']
    }
];

let map;
let markers = [];

// Load properties on page load
document.addEventListener('DOMContentLoaded', () => {
    loadProperties(properties);
    setupScrollAnimation();
});

// Load and display properties
function loadProperties(propertiesToShow) {
    const grid = document.getElementById('property-grid');
    if (!grid) return;
    
    grid.innerHTML = '';
    
    propertiesToShow.forEach(property => {
        const card = createPropertyCard(property);
        grid.appendChild(card);
    });
}

// Create property card HTML
function createPropertyCard(property) {
    const card = document.createElement('div');
    card.className = 'property-card';
    card.onclick = () => viewProperty(property.id);
    
    card.innerHTML = `
        <div style="position: relative;">
            <img src="${property.image}" alt="${property.title}" class="property-image">
            <span class="property-badge">${property.available ? 'Available' : 'Rented'}</span>
        </div>
        <div class="property-content">
            <h3 class="property-title">${property.title}</h3>
            <p class="property-location">
                <i class="fas fa-map-marker-alt"></i>
                ${property.location}
            </p>
            <div class="property-features">
                <span class="feature-item">
                    <i class="fas fa-bed"></i> ${property.bedrooms} Beds
                </span>
                <span class="feature-item">
                    <i class="fas fa-bath"></i> ${property.bathrooms} Baths
                </span>
                <span class="feature-item">
                    <i class="fas fa-ruler-combined"></i> ${property.area} sqft
                </span>
            </div>
            <div class="property-footer">
                <div class="property-price">
                    ₹${property.price.toLocaleString()}<span>/month</span>
                </div>
                <button class="btn-view" onclick="event.stopPropagation(); viewProperty(${property.id})">
                    View Details
                </button>
            </div>
        </div>
    `;
    
    return card;
}

// View property details
function viewProperty(id) {
    localStorage.setItem('selectedProperty', id);
    window.location.href = 'property-details.html';
}

// Apply filters
function applyFilters() {
    const searchTerm = document.getElementById('search-input').value.toLowerCase();
    const typeFilter = document.getElementById('filter-type').value;
    const priceFilter = document.getElementById('filter-price').value;
    
    let filtered = properties.filter(property => {
        const matchesSearch = property.title.toLowerCase().includes(searchTerm) || 
                            property.location.toLowerCase().includes(searchTerm);
        
        const matchesType = !typeFilter || property.type === typeFilter;
        
        let matchesPrice = true;
        if (priceFilter) {
            if (priceFilter === '0-20000') {
                matchesPrice = property.price <= 20000;
            } else if (priceFilter === '20000-40000') {
                matchesPrice = property.price > 20000 && property.price <= 40000;
            } else if (priceFilter === '40000+') {
                matchesPrice = property.price > 40000;
            }
        }
        
        return matchesSearch && matchesType && matchesPrice;
    });
    
    loadProperties(filtered);
}

// Toggle map view
function toggleMapView() {
    const mapSection = document.getElementById('map-section');
    const propertiesSection = document.querySelector('.properties');
    
    if (mapSection.classList.contains('hidden')) {
        mapSection.classList.remove('hidden');
        propertiesSection.style.display = 'none';
        initMap();
    } else {
        mapSection.classList.add('hidden');
        propertiesSection.style.display = 'block';
    }
}

// Initialize Google Map
function initMap() {
    if (map) return; // Already initialized
    
    const mapElement = document.getElementById('map');
    if (!mapElement) return;
    
    // Center on Bangalore
    const center = { lat: 12.9716, lng: 77.5946 };
    
    map = new google.maps.Map(mapElement, {
        zoom: 12,
        center: center,
        styles: [
            {
                featureType: 'poi',
                elementType: 'labels',
                stylers: [{ visibility: 'off' }]
            }
        ]
    });
    
    // Add markers for each property
    properties.forEach(property => {
        const marker = new google.maps.Marker({
            position: { lat: property.lat, lng: property.lon },
            map: map,
            title: property.title,
            icon: {
                url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
                    <svg width="40" height="50" xmlns="http://www.w3.org/2000/svg">
                        <path d="M20 0C12 0 5 7 5 15c0 10 15 35 15 35s15-25 15-35c0-8-7-15-15-15z" fill="%23667eea"/>
                        <circle cx="20" cy="15" r="7" fill="white"/>
                    </svg>
                `),
                scaledSize: new google.maps.Size(40, 50)
            }
        });
        
        const infoWindow = new google.maps.InfoWindow({
            content: `
                <div style="padding: 10px; max-width: 250px;">
                    <h3 style="margin: 0 0 10px 0; color: #667eea;">${property.title}</h3>
                    <p style="margin: 5px 0; color: #6b7280;">${property.location}</p>
                    <p style="margin: 10px 0; font-size: 1.25rem; font-weight: bold; color: #667eea;">
                        ₹${property.price.toLocaleString()}/month
                    </p>
                    <button onclick="viewProperty(${property.id})" style="
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        color: white;
                        border: none;
                        padding: 8px 16px;
                        border-radius: 20px;
                        cursor: pointer;
                        font-weight: 600;
                        margin-top: 10px;
                    ">View Details</button>
                </div>
            `
        });
        
        marker.addListener('click', () => {
            infoWindow.open(map, marker);
        });
        
        markers.push(marker);
    });
}

// Scroll to properties section
function scrollToProperties() {
    document.getElementById('properties').scrollIntoView({ behavior: 'smooth' });
}

// Setup scroll animations
function setupScrollAnimation() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, { threshold: 0.1 });
    
    document.querySelectorAll('.feature-card, .property-card').forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(20px)';
        el.style.transition = 'all 0.6s ease';
        observer.observe(el);
    });
}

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
    
    // Close menu when clicking outside
    document.addEventListener('click', (e) => {
        if (!navMenu.contains(e.target) && !mobileMenuToggle.contains(e.target)) {
            navMenu.classList.remove('active');
            const icon = mobileMenuToggle.querySelector('i');
            icon.classList.remove('fa-times');
            icon.classList.add('fa-bars');
        }
    });
}

// Search on enter key
document.getElementById('search-input')?.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        applyFilters();
    }
});

// Scroll to map function
function scrollToMap() {
    const mapSection = document.getElementById('map-section');
    if (mapSection) {
        toggleMapView();
        setTimeout(() => {
            mapSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 300);
    }
}

// Initialize hero map
function initHeroMap() {
    const heroMapElement = document.getElementById('hero-map');
    if (!heroMapElement || typeof google === 'undefined') return;
    
    const center = { lat: 12.9716, lng: 77.5946 };
    
    const heroMap = new google.maps.Map(heroMapElement, {
        zoom: 12,
        center: center,
        disableDefaultUI: true,
        zoomControl: true,
        styles: [
            {
                featureType: 'poi',
                elementType: 'labels',
                stylers: [{ visibility: 'off' }]
            }
        ]
    });
    
    // Add sample markers
    properties.slice(0, 6).forEach(property => {
        new google.maps.Marker({
            position: { lat: property.lat, lng: property.lon },
            map: heroMap,
            title: property.title,
            icon: {
                url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
                    <svg width="30" height="40" xmlns="http://www.w3.org/2000/svg">
                        <path d="M15 0C9 0 4 5 4 11c0 8 11 29 11 29s11-21 11-29c0-6-5-11-11-11z" fill="%236366f1"/>
                        <circle cx="15" cy="11" r="5" fill="white"/>
                    </svg>
                `),
                scaledSize: new google.maps.Size(30, 40)
            }
        });
    });
}

// Navbar scroll effect
window.addEventListener('scroll', () => {
    const navbar = document.querySelector('.navbar');
    if (window.scrollY > 50) {
        navbar.classList.add('scrolled');
    } else {
        navbar.classList.remove('scrolled');
    }
});

// Initialize hero map when Google Maps loads
if (typeof google !== 'undefined') {
    initHeroMap();
}

// Export for global access
window.viewProperty = viewProperty;
window.applyFilters = applyFilters;
window.toggleMapView = toggleMapView;
window.scrollToProperties = scrollToProperties;
window.scrollToMap = scrollToMap;
window.initMap = initMap;
window.initHeroMap = initHeroMap;
