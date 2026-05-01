# RentAR — AR-Powered Rental Property Discovery Platform

> **B.Tech CSE Final Year Major Project** — India's First AR-Powered Rental Platform  
> Full-stack web application with WebAR, Firebase backend, React user-app, and admin dashboard.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Firebase](https://img.shields.io/badge/Backend-Firebase-orange)](https://firebase.google.com)
[![Three.js](https://img.shields.io/badge/AR-Three.js-black)](https://threejs.org)
[![React](https://img.shields.io/badge/User%20App-React%20+%20Vite-61DAFB)](https://react.dev)

---

## 📋 Project Overview

**RentAR** is a full-stack web application that lets users **discover, browse, and experience rental properties through Augmented Reality** — directly from a mobile browser, without installing any app. Built as a B.Tech CSE Final Year Major Project, it demonstrates the integration of WebAR (Three.js + GPS + Compass), Firebase (Auth + Firestore), a React PWA user portal, and a complete admin management dashboard.

### ✨ Key Features

| Feature | Description |
|---|---|
| 🥽 **WebAR Property View** | Point your camera and see nearby properties as 3D AR pins |
| 📍 **GPS-Based Discovery** | Haversine distance + compass bearing for real-time placement |
| 🔐 **Firebase Authentication** | Google Sign-In for users, Email/Password for admins |
| 🏠 **Property Listings** | Browse, search, and filter rental properties |
| 📊 **Admin Dashboard** | Full CRUD management of properties via Firestore |
| � **User Portal (React PWA)** | React + Vite + TailwindCSS user-facing app |
| 🗺️ **Google Maps Integration** | Embedded map view with property pins |
| 📱 **Mobile-First Responsive** | Optimized for all screen sizes including smartphones |
| 🎨 **Modern UI/UX** | Design system with CSS variables, smooth transitions |

---

## 🏗️ System Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                     CLIENT — WEBAPP (vanilla HTML/CSS/JS)         │
│                                                                    │
│  index.html  about.html  contact.html  login.html                 │
│  admin-dashboard.html  ar-view.html  ar-property.html             │
│                                                                    │
│  CSS:  design-system ▸ style ▸ responsive ▸ mobile-fix            │
│        transitions ▸ auth ▸ about ▸ contact                       │
│                                                                    │
│  JS:   firebase.js  auth.js  integrated-app.js                    │
│        admin-dashboard.js  page-transitions.js                    │
│        properties-data.js  contact.js                             │
└────────────┬─────────────────────┬────────────────────────────────┘
             │                     │
             ▼                     ▼
┌────────────────────┐   ┌─────────────────────────────────────────┐
│  USER APP (React)  │   │          FIREBASE BACKEND               │
│  user-app/src/     │   │                                         │
│  React + Vite +    │   │  • Authentication (Google + Email/Pwd)  │
│  TailwindCSS       │   │  • Firestore (property data)            │
│  Built → dist/     │   │  • Storage (property images)            │
└────────────────────┘   └─────────────────────────────────────────┘
             │
             ▼
┌──────────────────────────────────────────────────────────────────┐
│                      WebAR ENGINE                                 │
│                                                                    │
│  ar-location.html + js/layers/                                    │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌────────────┐  │
│  │ sensor.js  │  │geospatial  │  │ar-renderer │  │  api.js    │  │
│  │ GPS        │  │Haversine   │  │Three.js    │  │  Firestore │  │
│  │ Compass    │  │Bearing     │  │WebGL       │  │  data      │  │
│  │ Gyroscope  │  │Coord map   │  │Raycasting  │  │  cache     │  │
│  └────────────┘  └────────────┘  └────────────┘  └────────────┘  │
└──────────────────────────────────────────────────────────────────┘
```

---

## 📂 Project Structure

```
major_project_webapp/
│
├── webapp/                        # Main website (vanilla HTML/CSS/JS)
│   ├── index.html                 # Home page — listings, hero, search
│   ├── about.html                 # About page
│   ├── contact.html               # Contact form (Firebase)
│   ├── login.html                 # Auth — Google (user) / Email (admin)
│   ├── admin-dashboard.html       # Admin — CRUD properties, Firestore
│   ├── ar-view.html               # AR launcher page
│   ├── ar-property.html           # AR property detail view
│   ├── user-dashboard.html        # User profile/dashboard
│   │
│   ├── css/
│   │   ├── design-system.css      # CSS variables, tokens, base
│   │   ├── style.css              # Main layout & components
│   │   ├── responsive.css         # Tablet / desktop breakpoints
│   │   ├── mobile-fix.css         # Mobile-first critical overrides
│   │   ├── transitions.css        # Page transitions & scroll reveal
│   │   ├── auth.css               # Login page styles
│   │   ├── about.css              # About page styles
│   │   └── contact.css            # Contact page styles
│   │
│   └── js/
│       ├── firebase.js            # Firebase app initialisation
│       ├── auth.js                # Auth — Google sign-in + admin email/pwd
│       ├── integrated-app.js      # Property listing, search, filter
│       ├── admin-dashboard.js     # Admin CRUD (Firestore)
│       ├── page-transitions.js    # Scroll reveal, navbar, transitions
│       ├── properties-data.js     # Static seed data for properties
│       ├── contact.js             # Contact form submission
│       └── dashboard.js           # User dashboard logic
│
├── user-app/                      # React PWA (Vite + TailwindCSS)
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   ├── firebase.js
│   │   ├── components/            # Reusable React components
│   │   ├── pages/                 # Route pages
│   │   ├── contexts/              # React context (auth, etc.)
│   │   └── hooks/                 # Custom hooks
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── dist/                      # Built output (served by HTTPS server)
│
├── ar-location.html               # WebAR viewer (Three.js + GPS)
├── js/layers/                     # AR engine layers
│   ├── sensor.js                  # GPS, compass, gyroscope
│   ├── geospatial.js              # Haversine, bearing, AR coords
│   ├── ar-renderer.js             # Three.js scene, pins, raycasting
│   └── api.js                     # Property data + confidence scoring
│
├── package.json                   # Node scripts (HTTPS server)
├── generate-cert.js               # Self-signed TLS cert generator
├── cert.pem / key.pem             # TLS certificate (git-ignored)
├── ARCHITECTURE.md                # Full architecture documentation
└── README.md                      # This file
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** ≥ 14
- **Firebase project** with Authentication + Firestore enabled
- Mobile device and PC on the **same Wi-Fi network**

### 1. Clone & Install

```bash
git clone https://github.com/ajaycode265/Augumented_Reality_Major.git
cd Augumented_Reality_Major
npm install
```

### 2. Generate TLS Certificate (required for camera + GPS)

```bash
node generate-cert.js
```
This creates `cert.pem` and `key.pem` in the root directory.

### 3. Configure Firebase

Edit `webapp/js/firebase.js` and replace the config object with your Firebase project credentials:

```js
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

### 4. Start HTTPS Server

```bash
npm run start-https
```

The server starts on port **8443**. Output will list all available IPs:

```
Available on:
  https://127.0.0.1:8443         ← localhost only
  https://192.168.1.x:8443       ← use THIS on your phone (same Wi-Fi)
```

### 5. Open on Mobile

1. Connect phone to **the same Wi-Fi** as your PC
2. Open Chrome on Android: `https://192.168.1.x:8443/webapp/index.html`
3. Tap **Advanced → Proceed** to accept the self-signed certificate
4. Allow camera + location permissions when prompted

### 6. Build React User App (optional)

```bash
cd user-app
npm install
npm run build        # outputs to user-app/dist/
```

---

## 🔐 Authentication

| Role | Method | Redirects to |
|---|---|---|
| **User** | Google Sign-In (OAuth) | `user-app/dist/` (React PWA) |
| **Admin** | Email + Password (Firebase) | `admin-dashboard.html` |

> The login page **always signs out any existing session** on load, ensuring credentials are always required.

---

## 📐 Mathematical Foundation (WebAR)

### Haversine Distance Formula

Calculates great-circle distance between two GPS coordinates:

```
a = sin²(Δφ/2) + cos(φ₁)·cos(φ₂)·sin²(Δλ/2)
d = 2R · atan2(√a, √(1−a))
```
Error: < 0.5% for distances < 500 km. Suitable for city-scale AR.

### Bearing (Compass Direction)

```
θ = atan2(sin(Δλ)·cos(φ₂),  cos(φ₁)·sin(φ₂) − sin(φ₁)·cos(φ₂)·cos(Δλ))
```
Output: 0° (North) → 90° (East) → 180° (South) → 270° (West)

### AR Coordinate Mapping (bearing → Three.js)

```js
x = sin(bearing_rad) * (distance / 100)   // East-West
z = -cos(bearing_rad) * (distance / 100)  // North-South
y = 0                                      // fixed height
```

### Confidence Score Algorithm

| Factor | Weight |
|---|---|
| Base | +50 |
| Owner Verified | +30 |
| Updated < 7 days | +20 |
| Updated < 30 days | +10 |
| Has Photos | +10 |
| Complete Info | +10 |
| Negative Reviews | −20 |

---

## ⚠️ WebAR Limitations

| Aspect | WebAR (This Project) | Native ARCore/ARKit |
|---|---|---|
| GPS Accuracy | 5–50 m | < 1 m (Geospatial API) |
| Compass Drift | ±5–15° | ±1° (sensor fusion) |
| Surface Detection | ❌ No SLAM | ✅ Plane detection |
| Occlusion | ❌ None | ✅ Full depth |
| Performance | JavaScript | Native C++/Swift |

---

## 🧪 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, Vanilla JS |
| AR Engine | Three.js, WebGL, Device Orientation API |
| User App | React 18, Vite, TailwindCSS |
| Backend | Firebase (Auth + Firestore + Storage) |
| Maps | Google Maps JavaScript API |
| Server | Node.js `http-server` (HTTPS, self-signed TLS) |
| Icons | Font Awesome 6 |

---

## 🎓 Academic Details

**Degree**: B.Tech Computer Science & Engineering  
**Project Type**: Final Year Major Project  
**Topic**: Web-Based Augmented Reality for Real-Time Rental Property Discovery

**Recommended Report Chapters:**
1. Introduction & Problem Statement
2. Literature Review (ARCore, ARKit, WebXR, Firebase)
3. System Architecture & Design
4. Mathematical Formulations (Haversine, Bearing, AR Coordinates)
5. Implementation — WebAR + Firebase + React
6. Testing & Results
7. Limitations & Future Scope (Native AR migration)
8. Conclusion

---

## 👨‍💻 Author

**Ajay Kumar**  
B.Tech CSE Final Year | GitHub: [@ajaycode265](https://github.com/ajaycode265)

---

## 📄 License

MIT License — free for academic and personal use.

---

## 🙏 Acknowledgments

- [Three.js](https://threejs.org) — 3D/WebGL rendering
- [Firebase](https://firebase.google.com) — Backend-as-a-Service
- [Google Maps API](https://developers.google.com/maps) — Map integration
- [Font Awesome](https://fontawesome.com) — Icons
- [Vite](https://vitejs.dev) + [TailwindCSS](https://tailwindcss.com) — React user app tooling

---

*See [ARCHITECTURE.md](ARCHITECTURE.md) for detailed layer-by-layer analysis and data-flow diagrams.*
