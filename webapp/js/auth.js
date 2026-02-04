// Demo credentials
const users = {
    'user@rentar.com': { password: 'password123', type: 'user', name: 'John Doe' },
    'admin@rentar.com': { password: 'admin123', type: 'admin', name: 'Admin User' }
};

let selectedAccountType = 'user';

// Account type selector
document.querySelectorAll('.account-type-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.account-type-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        selectedAccountType = btn.dataset.type;
    });
});

// Login form submission
document.getElementById('login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const remember = document.getElementById('remember').checked;
    
    // Validate credentials
    if (users[email] && users[email].password === password) {
        const user = users[email];
        
        // Check if account type matches
        if (user.type !== selectedAccountType) {
            alert(`This email is registered as ${user.type}. Please select the correct account type.`);
            return;
        }
        
        // Store user session
        const userData = {
            email: email,
            name: user.name,
            type: user.type,
            loggedIn: true
        };
        
        if (remember) {
            localStorage.setItem('user', JSON.stringify(userData));
        } else {
            sessionStorage.setItem('user', JSON.stringify(userData));
        }
        
        // Show success message
        showSuccessMessage('Login successful! Redirecting...');
        
        // Redirect based on user type
        setTimeout(() => {
            if (user.type === 'admin') {
                window.location.href = 'admin-dashboard.html';
            } else {
                window.location.href = 'user-dashboard.html';
            }
        }, 1500);
    } else {
        showErrorMessage('Invalid email or password. Please try again.');
    }
});

// Social login buttons (demo)
document.querySelectorAll('.btn-social').forEach(btn => {
    btn.addEventListener('click', () => {
        alert('Social login coming soon! For now, please use the demo credentials.');
    });
});

// Show success message
function showSuccessMessage(message) {
    const existingMsg = document.querySelector('.message-box');
    if (existingMsg) existingMsg.remove();
    
    const msgBox = document.createElement('div');
    msgBox.className = 'message-box success';
    msgBox.innerHTML = `
        <i class="fas fa-check-circle"></i>
        <span>${message}</span>
    `;
    document.querySelector('.auth-box').insertBefore(msgBox, document.querySelector('.auth-form'));
    
    setTimeout(() => msgBox.remove(), 3000);
}

// Show error message
function showErrorMessage(message) {
    const existingMsg = document.querySelector('.message-box');
    if (existingMsg) existingMsg.remove();
    
    const msgBox = document.createElement('div');
    msgBox.className = 'message-box error';
    msgBox.innerHTML = `
        <i class="fas fa-exclamation-circle"></i>
        <span>${message}</span>
    `;
    document.querySelector('.auth-box').insertBefore(msgBox, document.querySelector('.auth-form'));
    
    setTimeout(() => msgBox.remove(), 3000);
}

// Add message box styles dynamically
const style = document.createElement('style');
style.textContent = `
    .message-box {
        padding: 1rem 1.5rem;
        border-radius: 12px;
        margin-bottom: 1.5rem;
        display: flex;
        align-items: center;
        gap: 0.75rem;
        font-weight: 600;
        animation: slideIn 0.3s ease;
    }
    
    .message-box.success {
        background: #d1fae5;
        color: #065f46;
        border: 2px solid #10b981;
    }
    
    .message-box.error {
        background: #fee2e2;
        color: #991b1b;
        border: 2px solid #ef4444;
    }
    
    .message-box i {
        font-size: 1.5rem;
    }
    
    @keyframes slideIn {
        from {
            opacity: 0;
            transform: translateY(-10px);
        }
        to {
            opacity: 1;
            transform: translateY(0);
        }
    }
`;
document.head.appendChild(style);
