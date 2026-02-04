// Check authentication
function checkAuth() {
    const user = JSON.parse(localStorage.getItem('user') || sessionStorage.getItem('user') || '{}');
    
    if (!user.loggedIn) {
        window.location.href = 'login.html';
        return null;
    }
    
    return user;
}

// Logout function
function logout() {
    localStorage.removeItem('user');
    sessionStorage.removeItem('user');
    window.location.href = 'login.html';
}

// Load user data
const user = checkAuth();
if (user) {
    document.getElementById('user-name').textContent = user.name;
}

// Mock property data for dashboard
const recentProperties = [
    {
        id: 1,
        title: '2BHK Modern Apartment',
        location: 'Koramangala, Bangalore',
        price: 25000,
        image: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=400',
        bedrooms: 2,
        bathrooms: 2,
        area: 1200
    },
    {
        id: 2,
        title: '3BHK Luxury Villa',
        location: 'Whitefield, Bangalore',
        price: 45000,
        image: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=400',
        bedrooms: 3,
        bathrooms: 3,
        area: 2500
    },
    {
        id: 3,
        title: '1BHK Cozy Studio',
        location: 'Indiranagar, Bangalore',
        price: 18000,
        image: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=400',
        bedrooms: 1,
        bathrooms: 1,
        area: 650
    }
];

// Load properties into dashboard
function loadDashboardProperties() {
    const recentGrid = document.getElementById('recent-properties');
    const savedGrid = document.getElementById('saved-properties');
    
    if (recentGrid) {
        recentGrid.innerHTML = recentProperties.map(prop => createPropertyCard(prop)).join('');
    }
    
    if (savedGrid) {
        savedGrid.innerHTML = recentProperties.slice(0, 2).map(prop => createPropertyCard(prop)).join('');
    }
}

// Create property card
function createPropertyCard(property) {
    return `
        <div class="property-card" onclick="viewProperty(${property.id})">
            <img src="${property.image}" alt="${property.title}" style="width: 100%; height: 200px; object-fit: cover; border-radius: 15px 15px 0 0;">
            <div style="padding: 1.5rem;">
                <h3 style="font-size: 1.25rem; color: var(--dark); margin-bottom: 0.5rem;">${property.title}</h3>
                <p style="color: var(--gray); margin-bottom: 1rem; display: flex; align-items: center; gap: 0.5rem;">
                    <i class="fas fa-map-marker-alt"></i> ${property.location}
                </p>
                <div style="display: flex; gap: 1rem; margin-bottom: 1rem; padding-bottom: 1rem; border-bottom: 1px solid var(--light);">
                    <span style="color: var(--gray); font-size: 0.9rem;">
                        <i class="fas fa-bed"></i> ${property.bedrooms} Beds
                    </span>
                    <span style="color: var(--gray); font-size: 0.9rem;">
                        <i class="fas fa-bath"></i> ${property.bathrooms} Baths
                    </span>
                    <span style="color: var(--gray); font-size: 0.9rem;">
                        <i class="fas fa-ruler-combined"></i> ${property.area} sqft
                    </span>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div style="font-size: 1.5rem; font-weight: 700; color: var(--primary);">
                        ₹${property.price.toLocaleString()}<span style="font-size: 0.9rem; color: var(--gray); font-weight: 400;">/mo</span>
                    </div>
                    <button onclick="event.stopPropagation(); viewProperty(${property.id})" style="background: linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%); color: white; border: none; padding: 0.75rem 1.5rem; border-radius: 12px; font-weight: 600; cursor: pointer;">
                        View
                    </button>
                </div>
            </div>
        </div>
    `;
}

// View property
function viewProperty(id) {
    localStorage.setItem('selectedProperty', id);
    window.location.href = 'property-details.html';
}

// Add property card styles
const style = document.createElement('style');
style.textContent = `
    .property-card {
        background: white;
        border-radius: 20px;
        box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
        transition: all 0.3s;
        cursor: pointer;
        overflow: hidden;
    }
    
    .property-card:hover {
        transform: translateY(-5px);
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
    }
`;
document.head.appendChild(style);

// Load properties on page load
document.addEventListener('DOMContentLoaded', () => {
    loadDashboardProperties();
});

// Export functions
window.logout = logout;
window.viewProperty = viewProperty;
