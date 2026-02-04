# RentAR - System Architecture Documentation

## Table of Contents
1. [Architecture Overview](#architecture-overview)
2. [Layer-by-Layer Analysis](#layer-by-layer-analysis)
3. [Data Flow Diagrams](#data-flow-diagrams)
4. [Design Patterns](#design-patterns)
5. [Performance Considerations](#performance-considerations)
6. [Security Architecture](#security-architecture)
7. [Scalability & Extensibility](#scalability--extensibility)

---

## Architecture Overview

### High-Level Architecture

RentAR follows a **layered architecture pattern** with clear separation of concerns. Each layer has a specific responsibility and communicates through well-defined interfaces.

```
┌─────────────────────────────────────────────────────────────┐
│                    PRESENTATION LAYER                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  HTML5 UI    │  │  CSS Styles  │  │  Video Feed  │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                   APPLICATION LAYER                          │
│                  (Main Controller - main.js)                 │
│  • Orchestrates all layers                                   │
│  • Manages application lifecycle                             │
│  • Handles user interactions                                 │
└─────────────────────────────────────────────────────────────┘
                            ↓
        ┌───────────────────┴───────────────────┬──────────────┐
        ↓                   ↓                   ↓              ↓
┌──────────────┐   ┌──────────────┐   ┌──────────────┐  ┌──────────────┐
│ SENSOR LAYER │   │   AR LAYER   │   │  DATA LAYER  │  │  GEOSPATIAL  │
│              │   │              │   │              │  │    ENGINE    │
│ sensor.js    │   │ar-renderer.js│   │   api.js     │  │geospatial.js │
└──────────────┘   └──────────────┘   └──────────────┘  └──────────────┘
        ↓                   ↓                   ↓              ↓
┌─────────────────────────────────────────────────────────────┐
│                    BROWSER APIs LAYER                        │
│  • Geolocation API    • WebGL (Three.js)                    │
│  • DeviceOrientation  • MediaDevices (Camera)               │
│  • DeviceMotion       • Canvas API                          │
└─────────────────────────────────────────────────────────────┘
```

### Architecture Principles

1. **Separation of Concerns**: Each layer handles a specific aspect
2. **Loose Coupling**: Layers communicate through interfaces
3. **High Cohesion**: Related functionality grouped together
4. **Dependency Injection**: Dependencies passed to constructors
5. **Single Responsibility**: Each module has one clear purpose

---

## Layer-by-Layer Analysis

### 1. Sensor Layer (`sensor.js`)

**Responsibility**: Abstract device sensors and provide clean data streams

**Key Components:**
```javascript
class SensorManager {
    // Data structures
    gpsData: { latitude, longitude, accuracy, ... }
    orientationData: { alpha, beta, gamma }
    motionData: { acceleration, rotationRate }
    
    // Core methods
    initialize()              // Request permissions & start sensors
    startGPSTracking()        // Continuous GPS updates
    startOrientationTracking() // Compass & gyroscope
    startMotionTracking()     // Accelerometer
    
    // Data access
    getGPSData()
    getCompassHeading()
    hasValidGPS()
}
```

**Design Decisions:**

1. **Observer Pattern**: Uses event listeners for real-time updates
   ```javascript
   sensorManager.on('gps', (data) => {
       // Handle GPS update
   });
   ```

2. **Exponential Smoothing**: Reduces sensor jitter
   ```javascript
   smoothedAlpha = 0.8 * smoothedAlpha + 0.2 * rawAlpha
   ```
   - Smoothing factor: 0.8 (80% old value, 20% new value)
   - Balances responsiveness vs stability

3. **Error Handling**: Graceful degradation
   - GPS timeout: 10 seconds
   - Permission denied: Clear error messages
   - Sensor unavailable: Fallback modes

**Data Flow:**
```
Device Sensors → Browser APIs → SensorManager → Event Listeners → App Controller
```

---

### 2. Geospatial Engine (`geospatial.js`)

**Responsibility**: Convert geographic data to AR-ready coordinates

**Key Components:**
```javascript
class GeospatialEngine {
    // Constants
    EARTH_RADIUS_KM = 6371
    EARTH_RADIUS_M = 6371000
    
    // Core calculations
    calculateDistance(lat1, lon1, lat2, lon2)  // Haversine
    calculateBearing(lat1, lon1, lat2, lon2)   // Azimuth
    bearingDistanceToARCoordinates(bearing, distance)
    
    // Utilities
    formatDistance(meters)
    getCardinalDirection(bearing)
    calculateScaleFactor(distance)
}
```

**Mathematical Pipeline:**

```
Step 1: Calculate Distance
GPS Coords (lat1, lon1) + (lat2, lon2)
         ↓
    Haversine Formula
         ↓
    Distance (meters)

Step 2: Calculate Bearing
GPS Coords (lat1, lon1) + (lat2, lon2)
         ↓
    Bearing Formula
         ↓
    Angle (0-360°)

Step 3: Convert to AR Coordinates
Bearing + Distance
         ↓
    Trigonometric Transformation
         ↓
    3D Coordinates (x, y, z)
```

**Coordinate System Transformation:**

```
Geographic Coordinates (WGS84)
    ↓
Relative Position (bearing, distance)
    ↓
Three.js Coordinates (x, y, z)

Mapping:
- Bearing 0° (North)   → z = -scale, x = 0
- Bearing 90° (East)   → z = 0, x = scale
- Bearing 180° (South) → z = scale, x = 0
- Bearing 270° (West)  → z = 0, x = -scale
```

**Accuracy Considerations:**

| Distance | Haversine Error | Acceptable For |
|----------|----------------|----------------|
| < 1 km   | < 0.5 m        | ✅ City navigation |
| < 10 km  | < 5 m          | ✅ Regional search |
| < 100 km | < 50 m         | ✅ Inter-city |
| > 500 km | > 0.5%         | ❌ Long distance |

---

### 3. AR Rendering Layer (`ar-renderer.js`)

**Responsibility**: Visualize properties in 3D AR space

**Key Components:**
```javascript
class ARRenderer {
    // Three.js objects
    scene: THREE.Scene
    camera: THREE.PerspectiveCamera
    renderer: THREE.WebGLRenderer
    raycaster: THREE.Raycaster
    
    // AR elements
    pins: Map<propertyId, pinObject>
    
    // Core methods
    initialize()
    createPin(propertyId, property, coordinates, distance)
    updateCameraOrientation(alpha, beta, gamma)
    handleInteraction(event)
}
```

**Rendering Pipeline:**

```
1. Scene Setup
   ├── Create THREE.Scene
   ├── Setup PerspectiveCamera (FOV: 75°)
   ├── Initialize WebGLRenderer (alpha: true)
   └── Add ambient + directional lights

2. Pin Creation
   ├── Create 3D geometry (cone + sphere)
   ├── Generate canvas texture with property info
   ├── Create sprite for text label
   ├── Position at AR coordinates
   └── Add to scene

3. Camera Update (every frame)
   ├── Read device orientation (alpha, beta, gamma)
   ├── Convert to Euler angles
   ├── Update camera rotation
   └── Render scene

4. Interaction Detection
   ├── Convert touch/click to normalized coordinates
   ├── Perform raycasting
   ├── Detect intersections with pins
   └── Trigger callback
```

**Three.js Scene Graph:**

```
Scene
├── AmbientLight (0xffffff, intensity: 0.8)
├── DirectionalLight (0xffffff, intensity: 0.5)
└── PropertyPins (Group)
    ├── Pin 1 (Group)
    │   ├── Cone Mesh (marker)
    │   ├── Sphere Mesh (top indicator)
    │   └── Sprite (text label)
    ├── Pin 2 (Group)
    └── Pin N (Group)
```

**Performance Optimizations:**

1. **Object Pooling**: Reuse pin objects instead of creating new ones
2. **Frustum Culling**: Three.js automatically culls off-screen objects
3. **Level of Detail**: Scale pins based on distance
4. **Texture Caching**: Reuse canvas textures when possible

---

### 4. API/Data Layer (`api.js`)

**Responsibility**: Manage property data and business logic

**Key Components:**
```javascript
class APIService {
    mockProperties: Array<Property>
    apiBaseUrl: string
    useMockData: boolean
    
    // Data operations
    fetchNearbyProperties(lat, lon, radius)
    getPropertyById(id)
    calculateConfidenceScore(property)
    
    // Future: Real API integration
    updatePropertyAvailability(propertyId, status)
    contactOwner(propertyId, message)
}
```

**Data Model:**

```typescript
interface Property {
    id: string
    title: string
    latitude: number
    longitude: number
    rent: number
    currency: string
    type: 'apartment' | 'villa' | 'studio' | 'penthouse'
    bedrooms: number
    bathrooms: number
    area: number
    amenities: string[]
    availability: 'available' | 'occupied'
    ownerVerified: boolean
    lastUpdated: Date
    hasPhotos: boolean
    hasCompleteInfo: boolean
    negativeReviews: boolean
    owner: {
        name: string
        phone: string
        email: string
    }
    confidenceScore?: number  // Calculated field
}
```

**Confidence Score Algorithm:**

```
Base Score: 50 points

Positive Factors:
+ Owner Verified         → +30 points
+ Updated < 7 days       → +20 points
+ Updated < 30 days      → +10 points
+ Has Photos             → +10 points
+ Complete Information   → +10 points

Negative Factors:
- Negative Reviews       → -20 points

Final Score: max(0, min(100, total))
```

**API Abstraction Pattern:**

```javascript
// Development: Mock data
if (useMockData) {
    return mockProperties;
}

// Production: Real API
const response = await fetch(`${apiBaseUrl}/properties/nearby`);
return response.json();
```

This allows seamless transition from development to production.

---

## Data Flow Diagrams

### Initialization Flow

```
User Opens App
      ↓
Request Permissions
      ↓
   ┌──────────────────┐
   │ Camera Permission │
   └──────────────────┘
      ↓
   ┌──────────────────┐
   │ Location Permission│
   └──────────────────┘
      ↓
   ┌──────────────────┐
   │ Orientation Perm. │
   └──────────────────┘
      ↓
Initialize Sensors
      ↓
Wait for GPS Lock (10-30s)
      ↓
Initialize AR Renderer
      ↓
Fetch Nearby Properties
      ↓
Create AR Pins
      ↓
Start Update Loop
      ↓
Show AR View
```

### Real-Time Update Flow

```
Every 1 second:

GPS Update
    ↓
Calculate Distance & Bearing for each property
    ↓
Convert to AR Coordinates
    ↓
Update Pin Positions
    ↓
Update Pin Scales

Every Frame (60 FPS):

Device Orientation Update
    ↓
Update Camera Rotation
    ↓
Render Scene
```

### User Interaction Flow

```
User Taps Screen
      ↓
Convert Touch to Normalized Coords
      ↓
Perform Raycasting
      ↓
Intersects with Pin?
      ├─ No → Ignore
      └─ Yes
          ↓
      Get Property Data
          ↓
      Calculate Distance
          ↓
      Show Info Card
          ↓
      User Actions:
      ├─ Navigate → Open Google Maps
      ├─ Contact → Show Owner Info
      └─ Close → Hide Card
```

---

## Design Patterns

### 1. Observer Pattern (Event-Driven Architecture)

**Used in**: Sensor Layer

```javascript
// Publisher
class SensorManager {
    listeners = { gps: [], orientation: [], error: [] }
    
    on(type, callback) {
        this.listeners[type].push(callback);
    }
    
    notifyListeners(type, data) {
        this.listeners[type].forEach(cb => cb(data));
    }
}

// Subscriber
sensorManager.on('gps', (data) => {
    updatePropertyPins(data);
});
```

**Benefits:**
- Loose coupling between components
- Easy to add new listeners
- Real-time data propagation

---

### 2. Singleton Pattern

**Used in**: Main Application Controller

```javascript
let app;

window.addEventListener('DOMContentLoaded', () => {
    app = new RentARApp(); // Single instance
    app.initialize();
});
```

**Benefits:**
- Single point of control
- Shared state management
- Prevents multiple initializations

---

### 3. Strategy Pattern

**Used in**: API Layer (Mock vs Real Data)

```javascript
class APIService {
    async fetchNearbyProperties(lat, lon, radius) {
        if (this.useMockData) {
            return this.mockStrategy();
        } else {
            return this.realAPIStrategy();
        }
    }
}
```

**Benefits:**
- Easy to switch between implementations
- Testable in isolation
- Clean separation of concerns

---

### 4. Factory Pattern

**Used in**: AR Pin Creation

```javascript
createPin(propertyId, property, coordinates, distance) {
    // Factory creates complex pin objects
    const pinGroup = new THREE.Group();
    const geometry = this.createGeometry(property);
    const material = this.createMaterial(property);
    const sprite = this.createSprite(property, distance);
    
    pinGroup.add(geometry, sprite);
    return pinGroup;
}
```

**Benefits:**
- Encapsulates complex object creation
- Consistent pin structure
- Easy to modify pin design

---

## Performance Considerations

### 1. Sensor Data Smoothing

**Problem**: Raw sensor data is noisy and jittery

**Solution**: Exponential Moving Average (EMA)

```javascript
smoothedValue = α × currentValue + (1 - α) × previousValue

Where α = 0.2 (smoothing factor)
```

**Trade-offs:**
- Higher α: More responsive, more jitter
- Lower α: Smoother, more lag
- Chosen α = 0.2: Good balance

---

### 2. Update Frequency

| Component | Update Rate | Reason |
|-----------|-------------|--------|
| Device Orientation | 60 FPS | Smooth camera rotation |
| GPS Position | 1 Hz | GPS updates slowly |
| Property Pins | 1 Hz | Positions change slowly |
| AR Rendering | 60 FPS | Smooth visuals |

---

### 3. Memory Management

**Pin Lifecycle:**
```javascript
// Create
createPin(id, property, coords, distance)

// Update (reuse existing)
updatePin(id, coords, distance)

// Destroy (cleanup)
removePin(id) {
    pin.traverse(obj => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) obj.material.dispose();
    });
}
```

**Benefits:**
- Prevents memory leaks
- Reuses objects when possible
- Explicit cleanup on destroy

---

### 4. Network Optimization

**Strategies:**
1. **Caching**: Store fetched properties
2. **Lazy Loading**: Load details on demand
3. **Debouncing**: Limit API calls during movement
4. **Compression**: Use gzip for API responses

---

## Security Architecture

### 1. Permission Model

```
Camera Access
    ├─ Required: Yes
    ├─ Prompt: On first use
    └─ Fallback: Show error screen

Location Access
    ├─ Required: Yes
    ├─ Prompt: On first use
    └─ Fallback: Show error screen

Device Orientation
    ├─ Required: Yes (iOS 13+)
    ├─ Prompt: Explicit request
    └─ Fallback: Limited functionality
```

### 2. Data Privacy

**Current Implementation:**
- All data processed client-side
- No server-side tracking
- GPS coordinates not stored

**Future Considerations:**
- User authentication
- Encrypted API communication (HTTPS)
- GDPR compliance for user data
- Owner verification system

---

## Scalability & Extensibility

### Horizontal Scaling (Future)

```
Current: Single-user, client-side only

Future: Multi-user, cloud-backed

┌─────────────┐
│ Mobile App  │
└──────┬──────┘
       │
       ↓
┌─────────────┐
│ Load Balancer│
└──────┬──────┘
       │
   ┌───┴───┐
   ↓       ↓
┌──────┐ ┌──────┐
│ API 1│ │ API 2│
└──────┘ └──────┘
   ↓       ↓
┌─────────────┐
│  Database   │
└─────────────┘
```

### Extensibility Points

**1. New Property Types:**
```javascript
// Add to api.js
type: 'apartment' | 'villa' | 'studio' | 'penthouse' | 'commercial' | 'land'
```

**2. Additional Sensors:**
```javascript
// Add to sensor.js
startBarometerTracking() {
    // Altitude detection
}
```

**3. Advanced AR Features:**
```javascript
// Add to ar-renderer.js
enableOcclusion() {
    // Depth API integration
}

detectPlanes() {
    // WebXR plane detection
}
```

**4. Backend Integration:**
```javascript
// Replace mock data in api.js
setUseMockData(false);
apiBaseUrl = 'https://api.rentar.com/v1';
```

---

## Migration Path to Native AR

### Phase 1: Current (WebAR)
- Three.js rendering
- Browser APIs
- Mock data

### Phase 2: Hybrid (WebAR + Backend)
- Real API integration
- User authentication
- Cloud storage

### Phase 3: Native AR (ARCore/ARKit)
- Replace sensor.js with ARCore/ARKit APIs
- Replace ar-renderer.js with Sceneform/RealityKit
- Keep geospatial.js (reusable)
- Keep api.js (reusable)

**Code Reusability:**
- Geospatial calculations: 100% reusable
- Business logic: 100% reusable
- UI/UX patterns: 80% reusable
- Sensor/AR code: 0% reusable (platform-specific)

---

## Conclusion

RentAR's architecture is designed with:
- **Modularity**: Easy to modify individual layers
- **Testability**: Each layer can be tested independently
- **Extensibility**: Clear paths for adding features
- **Maintainability**: Well-documented and organized code
- **Academic Value**: Demonstrates real-world software engineering principles

This architecture serves as a solid foundation for both academic learning and potential commercial development.
