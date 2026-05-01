# RentAR — System Architecture Documentation

> B.Tech CSE Final Year Major Project  
> Full-stack WebAR + Firebase + React PWA

## Table of Contents
1. [High-Level Architecture](#1-high-level-architecture)
2. [Component Breakdown](#2-component-breakdown)
3. [Authentication Flow](#3-authentication-flow)
4. [WebAR Engine Layers](#4-webar-engine-layers)
5. [Data Flow — Property Listing](#5-data-flow--property-listing)
6. [Data Flow — AR View](#6-data-flow--ar-view)
7. [CSS Architecture](#7-css-architecture)
8. [Firebase Schema](#8-firebase-schema)
9. [Security Design](#9-security-design)
10. [Mathematical Models](#10-mathematical-models)

---

## 1. High-Level Architecture

```
                        ┌─────────────────────────────────┐
                        │         FIREBASE BACKEND         │
                        │  ┌────────────┐ ┌─────────────┐  │
                        │  │    Auth    │ │  Firestore  │  │
                        │  │ Google     │ │ properties/ │  │
                        │  │ Email/Pwd  │ │ contacts/   │  │
                        │  └────────────┘ └─────────────┘  │
                        └──────────┬──────────────┬────────┘
                                   │              │
              ┌────────────────────┘              └────────────────────┐
              ▼                                                         ▼
┌─────────────────────────────┐                      ┌────────────────────────────┐
│     WEBAPP (vanilla)        │                      │   USER APP (React PWA)     │
│     webapp/                 │                      │   user-app/                │
│                             │                      │                            │
│  Pages:                     │                      │  React 18 + Vite           │
│  • index.html (listings)    │                      │  TailwindCSS               │
│  • login.html (auth)        │                      │                            │
│  • admin-dashboard.html     │                      │  Pages:                    │
│  • ar-view.html             │                      │  • Home (listings)         │
│  • ar-property.html         │                      │  • Property Detail         │
│  • contact.html             │                      │  • AR Launch               │
│  • about.html               │                      │  • Profile                 │
│  • user-dashboard.html      │                      │                            │
│                             │                      │  Built → dist/             │
└──────────────┬──────────────┘                      └────────────────────────────┘
               │
               ▼
┌──────────────────────────────────────────────────────┐
│              WebAR ENGINE (ar-location.html)          │
│                                                        │
│   Sensor ──► Geospatial ──► AR Renderer ──► Display   │
│    (GPS)    (Haversine)     (Three.js)    (WebGL)      │
└──────────────────────────────────────────────────────┘
```

---

## 2. Component Breakdown

### 2.1 Webapp — Pages & Responsibilities

| Page | File | Purpose |
|---|---|---|
| **Home** | `index.html` | Hero, search, property grid, stats, CTA |
| **About** | `about.html` | Project info, team, tech stack |
| **Contact** | `contact.html` | Contact form → Firestore |
| **Login** | `login.html` | Google Sign-In (user) + Email/Pwd (admin) |
| **Admin Dashboard** | `admin-dashboard.html` | CRUD: add/edit/delete properties in Firestore |
| **AR View** | `ar-view.html` | Launcher + permission prompts for AR |
| **AR Property** | `ar-property.html` | Camera feed + Three.js WebAR overlay |
| **User Dashboard** | `user-dashboard.html` | User profile, saved properties |

### 2.2 Webapp — JavaScript Modules

| File | Role |
|---|---|
| `firebase.js` | Initialise Firebase app (shared instance) |
| `auth.js` | Google Sign-In + admin email/password; `signOut()` on page load |
| `integrated-app.js` | Fetch properties from Firestore, render cards, search/filter |
| `admin-dashboard.js` | Admin CRUD operations on Firestore `properties` collection |
| `page-transitions.js` | Scroll reveal (IntersectionObserver), navbar scroll effect, link transitions |
| `properties-data.js` | Static seed data fallback |
| `contact.js` | Submit contact form data to Firestore `contacts` collection |
| `dashboard.js` | User-facing dashboard state and renders |

### 2.3 User App (React PWA)

```
user-app/src/
├── App.jsx              # Router + auth guard
├── main.jsx             # React 18 entry point
├── firebase.js          # Firebase client (same project)
├── components/
│   ├── Navbar.jsx
│   ├── PropertyCard.jsx
│   ├── ARButton.jsx
│   └── ...
├── pages/
│   ├── Home.jsx
│   ├── PropertyDetail.jsx
│   ├── ARLauncher.jsx
│   └── Profile.jsx
├── contexts/
│   └── AuthContext.jsx  # Firebase onAuthStateChanged
└── hooks/
    └── useProperties.js # Firestore real-time listener
```

---

## 3. Authentication Flow

```
User visits login.html
       │
       ▼
signOut(auth) ── clears any cached session ── prevents auto-redirect
       │
       ├── User tab ──────► Google Sign-In Popup
       │                          │
       │                    signInWithPopup()
       │                          │
       │                    success → redirect → user-app/dist/
       │
       └── Admin tab ─────► Email + Password Form
                                  │
                             signInWithEmailAndPassword()
                                  │
                            success → setTimeout(600ms)
                                  │
                            redirect → admin-dashboard.html
```

**Session persistence**: Firebase uses `localStorage` by default (sessions survive page refresh). `signOut()` on login page load prevents cached sessions from bypassing the login form.

---

## 4. WebAR Engine Layers

```
  Device Sensors          Geospatial           Three.js             Browser
┌──────────────┐      ┌──────────────┐      ┌──────────────┐      ┌──────────┐
│  sensor.js   │─────►│geospatial.js │─────►│ar-renderer.js│─────►│  Canvas  │
│              │      │              │      │              │      │  (WebGL) │
│ GPS          │      │ Haversine    │      │ Scene setup  │      └──────────┘
│ Compass      │      │ Bearing calc │      │ Camera sync  │
│ Gyroscope    │      │ AR coords    │      │ Pin render   │
│ Smoothing    │      │ Scale factor │      │ Raycasting   │
└──────────────┘      └──────────────┘      └──────────────┘
       │                     │                     │
       └─────────────────────┼─────────────────────┘
                             ▼
                        api.js
                    ┌──────────────┐
                    │ Firestore /  │
                    │ mock data    │
                    │ Confidence   │
                    │ scoring      │
                    └──────────────┘
```

### Layer Responsibilities

| Layer | File | Inputs | Outputs |
|---|---|---|---|
| **Sensor** | `sensor.js` | Browser APIs | GPS coords, compass heading, tilt |
| **Geospatial** | `geospatial.js` | GPS pair | Haversine distance, bearing angle, AR 3D coords |
| **AR Renderer** | `ar-renderer.js` | 3D coords + property data | Three.js scene, interactive pins |
| **Data/API** | `api.js` | Firestore query | Enriched property list with confidence scores |

---

## 5. Data Flow — Property Listing

```
Browser load index.html
       │
       ▼
integrated-app.js initialises
       │
       ├── onSnapshot(db, 'properties') ──► real-time Firestore listener
       │
       ▼
Properties received
       │
       ├── Render property cards (DOM)
       ├── Apply search filter (text match)
       ├── Apply sort/filter (price, type, city)
       └── Render Google Maps pins (Maps JS API)
```

---

## 6. Data Flow — AR View

```
User taps "Try AR View"
       │
       ▼
ar-view.html — permission prompts
  • Camera (MediaDevices.getUserMedia)
  • Location (Geolocation API)
  • Orientation (DeviceOrientationEvent)
       │
       ▼
ar-property.html loads
       │
       ├── sensor.js: start GPS watch + compass listener
       ├── api.js: fetch properties from Firestore
       │
       ▼
Each animation frame (requestAnimationFrame):
  1. sensor.js → current GPS, heading, tilt
  2. geospatial.js → for each property:
        distance = haversine(user, property)
        bearing  = calculateBearing(user, property)
        {x,y,z}  = bearingDistanceToAR(bearing, distance)
  3. ar-renderer.js → update Three.js pin positions
  4. Three.js renders → WebGL canvas overlay on camera feed

User taps AR pin
  → raycasting detects hit
  → property info card slides up (DOM)
  → "Navigate" → Google Maps intent
```

---

## 7. CSS Architecture

CSS is layered in this load order (later = higher priority):

```
design-system.css      ← CSS custom properties (--ds-primary, etc.)
       ↓
style.css              ← Layout, navbar, hero, cards, footer
       ↓
responsive.css         ← Tablet + desktop breakpoints (>768px)
       ↓
mobile-fix.css         ← Mobile overrides (≤968px), display:none/flex menu
       ↓
transitions.css        ← Page fade-in, scroll reveal (.reveal → .visible)
       ↓
about.css / contact.css / auth.css   ← Page-specific overrides
```

**Mobile menu strategy:**
- Desktop: `.nav-menu { display: flex }` — all links visible
- Mobile (≤968px): `.nav-menu { display: none !important }` — hidden; `.btn-mobile-login { display: inline-flex }` — Login button shown directly
- No hamburger toggling needed on mobile: Login is always visible

---

## 8. Firebase Schema

### Firestore Collections

```
properties/
  {propertyId}/
    title:          string
    location:       string
    city:           string
    price:          number
    type:           "1BHK" | "2BHK" | "3BHK" | "Villa" | ...
    lat:            number
    lng:            number
    description:    string
    amenities:      string[]
    images:         string[]   (Storage URLs)
    ownerName:      string
    ownerPhone:     string
    ownerVerified:  boolean
    hasPhotos:      boolean
    lastUpdated:    timestamp
    createdAt:      timestamp
    addedBy:        string     (admin UID)

contacts/
  {contactId}/
    name:           string
    email:          string
    message:        string
    timestamp:      timestamp
    read:           boolean
```

---

## 9. Security Design

| Concern | Solution |
|---|---|
| **HTTPS required** | Self-signed TLS cert via `node-forge`; `http-server -S -C cert.pem` |
| **Admin access** | Email/Password Firebase auth; single hardcoded `ADMIN_EMAIL` constant |
| **Session bypass** | `signOut(auth)` on login page load — prevents cached session auto-redirect |
| **API keys** | Firebase config in `firebase.js` (use Firebase Security Rules + domain restriction in production) |
| **Firestore rules** | Admin write operations gated by `request.auth.token.email == adminEmail` |
| **Camera/GPS** | Browser permissions prompt; HTTPS required for these APIs |

---

## 10. Mathematical Models

### Haversine Distance

```
Given: (φ₁, λ₁) = user GPS,  (φ₂, λ₂) = property GPS

a = sin²((φ₂−φ₁)/2) + cos(φ₁)·cos(φ₂)·sin²((λ₂−λ₁)/2)
d = 2R · atan2(√a, √(1−a))          R = 6,371,000 m

Accuracy: <0.5% error for d < 500 km
```

### Compass Bearing

```
y = sin(λ₂−λ₁) · cos(φ₂)
x = cos(φ₁)·sin(φ₂) − sin(φ₁)·cos(φ₂)·cos(λ₂−λ₁)
θ = (atan2(y, x) · 180/π + 360) % 360

0° = North, 90° = East, 180° = South, 270° = West
```

### AR Coordinate Mapping (geographic → Three.js)

```
bearingRad = θ · π/180
scale      = distance / 100       (fit in AR scene)

x = sin(bearingRad) · scale       (East-West axis)
y = 0                              (fixed height)
z = −cos(bearingRad) · scale      (North-South, inverted Z)
```

### Confidence Score

```
score = 50
if ownerVerified:         score += 30
if daysSinceUpdate <  7:  score += 20
if daysSinceUpdate < 30:  score += 10
if hasPhotos:             score += 10
if hasCompleteInfo:       score += 10
if negativeReviews:       score -= 20
score = clamp(score, 0, 100)

80–100 → Green (Highly Reliable)
60–79  → Yellow (Moderately Reliable)
 0–59  → Red (Low Reliability)
```

---

*For setup instructions and tech stack overview, see [README.md](README.md).*
