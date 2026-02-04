// Check authentication and admin access
function checkAuth() {
    const user = JSON.parse(localStorage.getItem('user') || sessionStorage.getItem('user') || '{}');
    
    if (!user.loggedIn) {
        window.location.href = 'login.html';
        return null;
    }
    
    if (user.type !== 'admin') {
        alert('Access denied. Admin privileges required.');
        window.location.href = 'user-dashboard.html';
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

// Check auth on page load
checkAuth();

// Export functions
window.logout = logout;
