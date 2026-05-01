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

    const btn = e.target.querySelector('.btn-submit');
    const originalHTML = btn.innerHTML;

    // Loading state
    btn.classList.add('loading');
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending…';

    const formData = {
        name:    document.getElementById('name').value.trim(),
        email:   document.getElementById('email').value.trim(),
        phone:   document.getElementById('phone')?.value.trim() || '',
        subject: document.getElementById('subject')?.value || 'General Inquiry',
        message: document.getElementById('message').value.trim(),
    };

    // Simulate async send (replace with real API call if needed)
    setTimeout(() => {
        btn.classList.remove('loading');
        btn.innerHTML = originalHTML;
        e.target.reset();

        if (typeof window.showToast === 'function') {
            window.showToast(
                "We'll get back to you within 24 hours.",
                'success'
            );
        }
        console.log('Contact form submitted:', formData);
    }, 900);
});

// Initialize map when page loads
if (typeof google !== 'undefined') {
    initOfficeMap();
} else {
    window.addEventListener('load', () => {
        setTimeout(initOfficeMap, 1000);
    });
}
