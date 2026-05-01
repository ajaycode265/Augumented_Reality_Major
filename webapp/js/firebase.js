// firebase.js  –  Firebase Modular SDK v10 Initialization
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js';
import { getFirestore }   from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';
import { getAuth }        from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js';

const firebaseConfig = {
    apiKey:            'AIzaSyArdjiHZa7ZnSUSWTuHpMqGmpjW-MJi3OE',
    authDomain:        'property-map-app-6645a.firebaseapp.com',
    projectId:         'property-map-app-6645a',
    storageBucket:     'property-map-app-6645a.firebasestorage.app',
    messagingSenderId: '963564711688',
    appId:             '1:963564711688:web:2d2a71430abf776a5e06bd'
};

const app = initializeApp(firebaseConfig);

export const db   = getFirestore(app);
export const auth = getAuth(app);
