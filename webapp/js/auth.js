// auth.js  –  Firebase Authentication (Modular SDK v10)
import { auth } from './firebase.js';
import {
    signInWithEmailAndPassword,
    signInWithPopup,
    signOut,
    GoogleAuthProvider
} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js';

const ADMIN_EMAIL    = 'admin@rentar.com';
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// React app built and served from the same origin as login.html (same-origin = shared auth state)
const REACT_APP_BASE = '/user-app/dist/';

// Always sign out any existing session when the login page loads.
// This prevents auto-redirect to admin if a previous session is still cached.
signOut(auth).catch(() => {});

// ─── Google Sign-In (User tab) ───────────────────────────────────────────────
const GOOGLE_BTN_INNER = `
    <svg width="20" height="20" viewBox="0 0 48 48" style="flex-shrink:0">
        <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h12.5c-.5 2.9-2.2 5.4-4.7 7v5.8h7.6c4.4-4.1 7-10.1 7-16.8z"/>
        <path fill="#34A853" d="M24 47c6.5 0 11.9-2.1 15.8-5.8l-7.6-5.8c-2.1 1.4-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9H2.7v6C6.6 41.8 14.7 47 24 47z"/>
        <path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.7-2.9-.7-4.5s.2-3.1.7-4.5v-6H2.7C1 17.1 0 20.4 0 24s1 6.9 2.7 9.8l7.8-5.1z"/>
        <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C36 2.7 30.4.5 24 .5 14.7.5 6.6 5.7 2.7 14.2l7.8 6c1.9-5.7 7.2-10.7 13.5-10.7z"/>
    </svg>
    Continue with Google`;

const googleBtn = document.getElementById('btn-google-user');
if (googleBtn) {
    googleBtn.innerHTML = GOOGLE_BTN_INNER;

    googleBtn.addEventListener('click', async () => {
        googleBtn.disabled  = true;
        googleBtn.innerHTML = '<span style="display:inline-block;width:18px;height:18px;border:3px solid #ddd;border-top-color:#667eea;border-radius:50%;animation:_spin .7s linear infinite"></span>&nbsp; Signing in…';
        clearMsg();
        try {
            const result = await signInWithPopup(auth, googleProvider);
            const user   = result.user;
            showMsg('Signed in! Redirecting…', 'success');
            if (user.email === ADMIN_EMAIL) {
                window.location.href = 'admin-dashboard.html';
            } else {
                window.location.href = REACT_APP_BASE;
            }
        } catch (err) {
            console.error('Google sign-in error:', err.code, err.message);
            googleBtn.disabled  = false;
            googleBtn.innerHTML = GOOGLE_BTN_INNER;
            const msgs = {
                'auth/unauthorized-domain':   `Domain not authorized. Add "${window.location.hostname}" to Firebase Console → Authentication → Authorized Domains.`,
                'auth/operation-not-allowed': 'Google sign-in not enabled. Enable it in Firebase Console → Authentication → Sign-in method.',
                'auth/popup-blocked':         'Popup was blocked. Please allow popups for this site.',
                'auth/network-request-failed':'Network error. Check your connection.',
                'auth/popup-closed-by-user':  null,
                'auth/cancelled-popup-request': null,
            };
            const msg = msgs[err.code];
            if (msg === undefined) showMsg(`Sign-in failed (${err.code}): ${err.message}`, 'error');
            else if (msg)         showMsg(msg, 'error');
        }
    });
}

// ─── Login form ──────────────────────────────────────────────────────────────
document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();

    const email     = document.getElementById('email').value.trim();
    const password  = document.getElementById('password').value;
    const submitBtn = document.querySelector('.btn-submit');

    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing In…';
    clearMsg();

    try {
        await signInWithEmailAndPassword(auth, email, password);
        showMsg('Login successful! Redirecting to dashboard…', 'success');
        setTimeout(() => { window.location.href = 'admin-dashboard.html'; }, 600);
    } catch (err) {
        let message = 'Login failed. Please check your credentials.';
        switch (err.code) {
            case 'auth/user-not-found':          message = 'No account found with this email.'; break;
            case 'auth/wrong-password':           message = 'Incorrect password. Please try again.'; break;
            case 'auth/invalid-email':            message = 'Invalid email address format.'; break;
            case 'auth/invalid-credential':       message = 'Invalid email or password.'; break;
            case 'auth/too-many-requests':        message = 'Too many attempts. Please try again later.'; break;
            case 'auth/network-request-failed':   message = 'Network error. Check your connection.'; break;
        }
        showMsg(message, 'error');
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Sign In';
    }
});

// ─── Message helpers ─────────────────────────────────────────────────────────
function clearMsg() {
    document.querySelector('.auth-msg')?.remove();
}

function showMsg(text, type) {
    clearMsg();
    const box = document.createElement('div');
    box.className = `auth-msg auth-msg--${type}`;
    box.innerHTML = `<i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i><span>${text}</span>`;
    const form = document.querySelector('.auth-form');
    form.parentElement.insertBefore(box, form);
    if (type === 'error') setTimeout(clearMsg, 5000);
}

// ─── Password visibility toggle ──────────────────────────────────────────────
const toggleBtn = document.querySelector('.toggle-password');
const pwdInput  = document.getElementById('password');
const eyeIcon   = document.getElementById('eye-icon');
if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
        const hidden = pwdInput.type === 'password';
        pwdInput.type = hidden ? 'text' : 'password';
        eyeIcon.className = hidden ? 'fas fa-eye-slash' : 'fas fa-eye';
    });
}

// ─── Injected styles ─────────────────────────────────────────────────────────
const styleEl = document.createElement('style');
styleEl.textContent = `
    .auth-msg {
        padding: 0.9rem 1.25rem;
        border-radius: 12px;
        margin-bottom: 1.25rem;
        display: flex;
        align-items: center;
        gap: 0.75rem;
        font-weight: 600;
        font-size: 0.92rem;
        animation: authMsgIn 0.3s ease;
    }
    .auth-msg--success { background: #d1fae5; color: #065f46; border: 2px solid #10b981; }
    .auth-msg--error   { background: #fee2e2; color: #991b1b; border: 2px solid #ef4444; }
    .auth-msg i { font-size: 1.25rem; flex-shrink: 0; }
    @keyframes authMsgIn {
        from { opacity: 0; transform: translateY(-8px); }
        to   { opacity: 1; transform: translateY(0); }
    }
    @keyframes _spin { to { transform: rotate(360deg); } }
`;
document.head.appendChild(styleEl);
