# RentAR - Web-Based AR Property Discovery Platform

## 📋 Project Overview

**RentAR** is a web-based augmented reality platform that enables users to discover rental and lease properties in real-time using their mobile device's camera, GPS, compass, and gyroscope sensors. This is a B.Tech CSE Final Year Major Project demonstrating the integration of WebAR technologies with geospatial computing.

### Key Features

- 🎯 **Location-Based AR Visualization**: View nearby rental properties through your device camera
- 📍 **GPS-Powered Discovery**: Real-time property detection based on user location
- 🧭 **Compass-Driven Placement**: Accurate directional placement of AR pins
- 📊 **Trust & Verification System**: Confidence scoring for property reliability
- 🗺️ **Hybrid View Mode**: Toggle between AR view and traditional map view
- 📱 **Mobile-First Design**: Optimized for mobile browser experience

---

## 🏗️ System Architecture

### Layered Architecture Design

The system follows a clean, modular architecture with clear separation of concerns:

```
┌─────────────────────────────────────────────────────────┐
│                    USER INTERFACE                        │
│              (HTML5 Canvas + Video Feed)                 │
└─────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────┐
│                  MAIN CONTROLLER                         │
│              (Application Orchestrator)                  │
└─────────────────────────────────────────────────────────┘
                            ↓
        ┌───────────────────┴───────────────────┐
        ↓                   ↓                   ↓
┌──────────────┐   ┌──────────────┐   ┌──────────────┐
│ SENSOR LAYER │   │   AR LAYER   │   │  DATA LAYER  │
│              │   │              │   │              │
│ • GPS        │   │ • Three.js   │   │ • API Calls  │
│ • Compass    │   │ • Rendering  │   │ • Mock Data  │
│ • Gyroscope  │   │ • Raycasting │   │ • Scoring    │
│ • Smoothing  │   │ • Pins       │   │ • Caching    │
└──────────────┘   └──────────────┘   └──────────────┘
        ↓                   ↓                   ↓
        └───────────────────┴───────────────────┘
                            ↓
                ┌──────────────────────┐
                │  GEOSPATIAL ENGINE   │
                │                      │
                │ • Haversine Distance │
                │ • Bearing Calculation│
                │ • Coordinate Mapping │
                └──────────────────────┘
```

### Layer Descriptions

#### 1. **Sensor Layer** (`js/layers/sensor.js`)
- **Purpose**: Manages all device sensors
- **Components**:
  - GPS tracking via Geolocation API
  - Device orientation (compass heading)
  - Gyroscope data (device tilt)
  - Exponential smoothing for jitter reduction
- **Output**: Real-time sensor data streams

#### 2. **Geospatial Engine** (`js/layers/geospatial.js`)
- **Purpose**: Handles all geographic calculations
- **Components**:
  - Haversine distance formula
  - Bearing angle calculation
  - AR coordinate transformation
  - Distance-based scaling
- **Output**: AR-ready 3D coordinates

#### 3. **AR Rendering Layer** (`js/layers/ar-renderer.js`)
- **Purpose**: Visualizes properties in 3D space
- **Components**:
  - Three.js scene management
  - Camera synchronization
  - Pin rendering and animation
  - Raycasting for interaction
- **Output**: Real-time AR visualization

#### 4. **API/Data Layer** (`js/layers/api.js`)
- **Purpose**: Manages property data and business logic
- **Components**:
  - Mock property database
  - Confidence score calculation
  - API abstraction layer
  - Data formatting utilities
- **Output**: Enriched property data

---

## 📐 Mathematical Foundation

### 1. Haversine Distance Formula

The Haversine formula calculates the great-circle distance between two points on Earth's surface.

**Formula:**
```
a = sin²(Δφ/2) + cos(φ₁) · cos(φ₂) · sin²(Δλ/2)
c = 2 · atan2(√a, √(1−a))
d = R · c
```

**Where:**
- `φ₁, φ₂` = latitude of point 1 and point 2 (in radians)
- `Δφ` = φ₂ − φ₁
- `Δλ` = λ₂ − λ₁ (difference in longitude)
- `R` = Earth's radius (6,371 km or 6,371,000 m)
- `d` = distance between the two points

**Implementation:**
```javascript
calculateDistance(lat1, lon1, lat2, lon2) {
    const φ1 = toRadians(lat1);
    const φ2 = toRadians(lat2);
    const Δφ = toRadians(lat2 - lat1);
    const Δλ = toRadians(lon2 - lon1);

    const a = Math.sin(Δφ / 2) ** 2 +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ / 2) ** 2;
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return EARTH_RADIUS_M * c;
}
```

**Accuracy:**
- Assumes Earth is a perfect sphere
- Error: <0.5% for distances <500 km
- Suitable for city-scale applications

---

### 2. Bearing Calculation

Bearing (azimuth) is the compass direction from point A to point B.

**Formula:**
```
θ = atan2(sin(Δλ) · cos(φ₂), 
          cos(φ₁) · sin(φ₂) − sin(φ₁) · cos(φ₂) · cos(Δλ))
```

**Where:**
- `θ` = bearing in radians (convert to degrees: θ × 180/π)
- Result range: 0° to 360°
  - 0° = North
  - 90° = East
  - 180° = South
  - 270° = West

**Implementation:**
```javascript
calculateBearing(lat1, lon1, lat2, lon2) {
    const φ1 = toRadians(lat1);
    const φ2 = toRadians(lat2);
    const Δλ = toRadians(lon2 - lon1);

    const y = Math.sin(Δλ) * Math.cos(φ2);
    const x = Math.cos(φ1) * Math.sin(φ2) −
              Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
    
    let θ = Math.atan2(y, x);
    return (toDegrees(θ) + 360) % 360;
}
```

---

### 3. AR Coordinate Mapping

Converts geographic bearing and distance into Three.js 3D coordinates.

**Coordinate System:**
```
Three.js Right-Handed System:
  Y (Up)
  |
  |
  |_____ X (East)
 /
Z (South, into screen)
```

**Transformation:**
```javascript
bearingDistanceToARCoordinates(bearing, distance) {
    const bearingRad = toRadians(bearing);
    const scale = distance / 100; // Scale factor
    
    return {
        x: Math.sin(bearingRad) * scale,  // East-West
        y: 0,                              // Fixed height
        z: -Math.cos(bearingRad) * scale  // North-South (inverted)
    };
}
```

**Scaling Strategy:**
- Divide distance by 100 to fit in AR scene
- Closer objects: larger scale (1.5x)
- Distant objects: smaller scale (0.3x)
- Prevents AR pins from being too far/close

---

## 🔐 Trust & Verification System

### Confidence Score Algorithm

Properties are scored 0-100 based on reliability factors:

| Factor | Points | Condition |
|--------|--------|-----------|
| Base Score | 50 | Always applied |
| Owner Verified | +30 | Identity confirmed |
| Recent Update (<7 days) | +20 | Data freshness |
| Recent Update (<30 days) | +10 | Moderate freshness |
| Has Photos | +10 | Visual evidence |
| Complete Information | +10 | All fields filled |
| Negative Reviews | -20 | User complaints |

**Implementation:**
```javascript
calculateConfidenceScore(property) {
    let score = 50;
    
    if (property.ownerVerified) score += 30;
    
    const daysSinceUpdate = getDaysSinceUpdate(property.lastUpdated);
    if (daysSinceUpdate < 7) score += 20;
    else if (daysSinceUpdate < 30) score += 10;
    
    if (property.hasPhotos) score += 10;
    if (property.hasCompleteInfo) score += 10;
    if (property.negativeReviews) score -= 20;
    
    return Math.max(0, Math.min(100, score));
}
```

**Visual Representation:**
- 80-100: Green (Highly Reliable)
- 60-79: Yellow (Moderately Reliable)
- 0-59: Red (Low Reliability)

---

## 🚀 Getting Started

### Prerequisites

- Modern mobile browser (Chrome, Safari, Firefox)
- HTTPS connection (required for camera/GPS access)
- Location services enabled
- Camera permissions granted

### Installation

1. **Clone the repository:**
```bash
git clone https://github.com/yourusername/rentar.git
cd rentar
```

2. **Serve over HTTPS:**
```bash
# Using Python
python -m http.server 8000

# Using Node.js (http-server)
npx http-server -p 8000 -S -C cert.pem -K key.pem
```

3. **Access on mobile device:**
```
https://your-ip-address:8000
```

### Configuration

**Google Maps API (Optional):**
- Replace `YOUR_API_KEY` in `index.html` with your Google Maps API key
- Or use the fallback map view

**API Endpoint (Production):**
- Update `apiBaseUrl` in `js/layers/api.js`
- Set `useMockData = false` to use real API

---

## 📱 Usage Guide

### Step 1: Grant Permissions
- Allow camera access
- Allow location access
- Allow device orientation (iOS 13+)

### Step 2: Wait for GPS Lock
- App will display "Acquiring GPS..."
- Accuracy improves over 10-30 seconds
- Best used outdoors with clear sky view

### Step 3: Explore Properties
- Point camera in any direction
- AR pins appear for nearby properties
- Pins show:
  - Property name
  - Monthly rent
  - Distance from you

### Step 4: View Details
- Tap any AR pin
- Info card slides up with:
  - Full property details
  - Confidence score
  - Amenities list
  - Owner verification status

### Step 5: Take Action
- **Navigate**: Opens Google Maps directions
- **Contact Owner**: Shows contact information
- **Toggle View**: Switch to map view

---

## ⚠️ Limitations of WebAR

### Current Limitations

1. **GPS Accuracy: 5-50 meters**
   - Native AR: <1 meter (ARCore Geospatial API)
   - Affected by: Buildings, weather, satellite visibility

2. **Compass Drift: ±5-15 degrees**
   - Native AR: ±1 degree (sensor fusion)
   - Requires: Magnetometer calibration

3. **No SLAM (Simultaneous Localization and Mapping)**
   - Cannot track environment features
   - No persistent anchors
   - No surface detection

4. **No Occlusion**
   - AR pins always visible
   - Cannot hide behind buildings
   - No depth sensing

5. **No Lighting Estimation**
   - AR objects don't match real-world lighting
   - No shadows or reflections

### Why These Limitations Exist

| Feature | WebAR | Native AR (ARCore/ARKit) |
|---------|-------|--------------------------|
| Camera Access | Basic video feed | Full camera API + depth |
| Sensor Fusion | Browser APIs only | OS-level sensor fusion |
| Environment Understanding | None | SLAM, plane detection |
| Positioning | GPS only | GPS + VPS + Visual SLAM |
| Performance | JavaScript | Native code (C++/Swift) |

---

## 🔮 Future Scope - Native AR Conversion

### Android (ARCore) Migration

**Replace WebAR components with:**

1. **Geospatial API**
   ```kotlin
   val earth = session.earth
   if (earth?.trackingState == TrackingState.TRACKING) {
       val cameraGeospatialPose = earth.cameraGeospatialPose
       // Accuracy: <1 meter
   }
   ```

2. **Sceneform for 3D Rendering**
   ```kotlin
   val anchorNode = AnchorNode(anchor)
   anchorNode.setParent(arFragment.arSceneView.scene)
   ```

3. **VPS (Visual Positioning System)**
   - Centimeter-level accuracy in supported cities
   - Uses Google Street View data

### iOS (ARKit) Migration

**Replace WebAR components with:**

1. **Location Anchors**
   ```swift
   let anchor = ARGeoAnchor(
       coordinate: CLLocationCoordinate2D(
           latitude: 12.9352,
           longitude: 77.6245
       )
   )
   session.add(anchor: anchor)
   ```

2. **RealityKit for Rendering**
   ```swift
   let entity = ModelEntity(mesh: .generateBox(size: 0.1))
   arView.scene.addAnchor(anchor)
   ```

### Enhanced Features (Native AR)

- **Occlusion**: Hide AR objects behind real-world surfaces
- **Plane Detection**: Place properties on ground level
- **Light Estimation**: Match AR lighting to environment
- **Persistent Anchors**: Save AR placements across sessions
- **Collaborative AR**: Multiple users see same AR objects

---

## 📂 Project Structure

```
AR_project/
├── index.html                 # Main HTML file
├── styles/
│   └── main.css              # Styling and UI
├── js/
│   ├── main.js               # Application controller
│   └── layers/
│       ├── sensor.js         # Sensor management
│       ├── geospatial.js     # Geographic calculations
│       ├── ar-renderer.js    # Three.js AR rendering
│       └── api.js            # Data and API layer
├── README.md                 # This file
└── ARCHITECTURE.md           # Detailed architecture docs
```

---

## 🧪 Testing Recommendations

### Unit Testing
```javascript
// Test Haversine distance
const distance = geospatial.calculateDistance(
    12.9352, 77.6245,  // Koramangala
    12.9716, 77.6412   // Indiranagar
);
assert(distance > 4000 && distance < 5000); // ~4.5 km
```

### Integration Testing
- Test sensor initialization flow
- Verify AR pin placement accuracy
- Test confidence score calculation

### User Acceptance Testing
- Test on multiple devices (iOS, Android)
- Verify GPS accuracy in different locations
- Test camera permissions flow

---

## 🎓 Academic Significance

### Learning Outcomes

1. **Computer Vision**: Understanding camera-based AR
2. **Geospatial Computing**: GPS, bearing, distance calculations
3. **Sensor Fusion**: Combining multiple sensor inputs
4. **3D Graphics**: Three.js rendering pipeline
5. **System Design**: Modular architecture patterns
6. **Web Technologies**: Modern browser APIs

### Report Sections

**Recommended chapters for project report:**
1. Introduction & Problem Statement
2. Literature Review (ARCore, ARKit, WebXR)
3. System Architecture & Design
4. Mathematical Formulations (Haversine, Bearing)
5. Implementation Details
6. Testing & Results
7. Limitations & Future Scope
8. Conclusion

---

## 🤝 Contributing

This is an academic project. For improvements:
1. Fork the repository
2. Create feature branch
3. Commit changes
4. Submit pull request

---

## 📄 License

MIT License - Free for academic and commercial use

---

## 👨‍💻 Author

**B.Tech CSE Final Year Project**  
Developed as a major project demonstrating WebAR and geospatial technologies

---

## 📞 Support

For questions or issues:
- Open a GitHub issue
- Email: your.email@example.com

---

## 🙏 Acknowledgments

- **Three.js**: 3D rendering library
- **MDN Web Docs**: Browser API documentation
- **Movable Type Scripts**: Geodesy formulas reference
- **ARCore/ARKit Documentation**: Native AR insights

---

**Note**: This is a proof-of-concept WebAR application designed for academic purposes. For production deployment, consider migrating to native AR frameworks (ARCore/ARKit) for improved accuracy and features.
