// Contact Form Handler

// Initialize office map
function initOfficeMap() {
    const mapElement = document.getElementById('office-map');
    if (!mapElement) return;
    
    const officeLocation = { lat: 12.9352, lng: 77.6245 };
    
    const map = new google.maps.Map(mapElement, {
        zoom: 15,
        center: officeLocation,
        styles: [
            {
                featureType: 'poi',
                elementType: 'labels',
                stylers: [{ visibility: 'off' }]
            }
        ]
    });
    
    new google.maps.Marker({
        position: officeLocation,
        map: map,
        title: 'RentAR Office',
        icon: {
            url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
                <svg width="40" height="50" xmlns="http://www.w3.org/2000/svg">
                    <path d="M20 0C12 0 5 7 5 15c0 10 15 35 15 35s15-25 15-35c0-8-7-15-15-15z" fill="%236366f1"/>
                    <circle cx="20" cy="15" r="7" fill="white"/>
                </svg>
            `),
            scaledSize: new google.maps.Size(40, 50)
        }
    });
}

// Contact form submission
document.getElementById('contact-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const formData = {
        name: document.getElementById('name').value,
        email: document.getElementById('email').value,
        phone: document.getElementById('phone').value,
        subject: document.getElementById('subject').value,
        message: document.getElementById('message').value
    };
    
    // Show success message
    showSuccessMessage();
    
    // Reset form
    e.target.reset();
    
    // Log form data (in production, this would send to backend)
    console.log('Contact form submitted:', formData);
});

// Show success message
function showSuccessMessage() {
    const existingMessage = document.querySelector('.success-message');
    if (existingMessage) existingMessage.remove();
    
    const message = document.createElement('div');
    message.className = 'success-message';
    message.innerHTML = `
        <i class="fas fa-check-circle"></i>
        <div class="message-content">
            <h4>Message Sent Successfully!</h4>
            <p>We'll get back to you within 24 hours.</p>
        </div>
    `;
    
    document.body.appendChild(message);
    
    setTimeout(() => {
        message.style.animation = 'slideOutRight 0.5s ease-out';
        setTimeout(() => message.remove(), 500);
    }, 5000);
}

// Initialize map when page loads
if (typeof google !== 'undefined') {
    initOfficeMap();
} else {
    window.addEventListener('load', () => {
        setTimeout(initOfficeMap, 1000);
    });
}

// Add slideOutRight animation
const style = document.createElement('style');
style.textContent = `
    @keyframes slideOutRight {
        to {
            opacity: 0;
            transform: translateX(100px);
        }
    }
`;
document.head.appendChild(style);
