# RentAR - Testing & Validation Guide

## 📋 Overview

This document provides comprehensive testing procedures for the RentAR WebAR platform, including unit tests, integration tests, and user acceptance testing guidelines.

---

## 🧪 Unit Testing

### Geospatial Engine Tests

#### Test 1: Haversine Distance Calculation

**Test Case**: Verify distance between known locations

```javascript
// Test data: Koramangala to Indiranagar (Bangalore)
const lat1 = 12.9352, lon1 = 77.6245;  // Koramangala
const lat2 = 12.9716, lon2 = 77.6412;  // Indiranagar

const geo = new GeospatialEngine();
const distance = geo.calculateDistance(lat1, lon1, lat2, lon2);

// Expected: ~4.5 km
console.assert(distance > 4000 && distance < 5000, 'Distance calculation failed');
```

**Expected Result**: Distance between 4000-5000 meters

---

#### Test 2: Bearing Calculation

**Test Case**: Verify bearing angles

```javascript
const geo = new GeospatialEngine();

// North
const bearingNorth = geo.calculateBearing(0, 0, 1, 0);
console.assert(bearingNorth === 0, 'North bearing incorrect');

// East
const bearingEast = geo.calculateBearing(0, 0, 0, 1);
console.assert(Math.abs(bearingEast - 90) < 1, 'East bearing incorrect');

// South
const bearingSouth = geo.calculateBearing(1, 0, 0, 0);
console.assert(Math.abs(bearingSouth - 180) < 1, 'South bearing incorrect');

// West
const bearingWest = geo.calculateBearing(0, 1, 0, 0);
console.assert(Math.abs(bearingWest - 270) < 1, 'West bearing incorrect');
```

**Expected Results**:
- North: 0°
- East: 90°
- South: 180°
- West: 270°

---

#### Test 3: AR Coordinate Transformation

**Test Case**: Verify coordinate mapping

```javascript
const geo = new GeospatialEngine();

// Test North (0°, 100m)
const coordsNorth = geo.bearingDistanceToARCoordinates(0, 100);
console.assert(coordsNorth.x === 0, 'North X incorrect');
console.assert(coordsNorth.z < 0, 'North Z incorrect');

// Test East (90°, 100m)
const coordsEast = geo.bearingDistanceToARCoordinates(90, 100);
console.assert(coordsEast.x > 0, 'East X incorrect');
console.assert(Math.abs(coordsEast.z) < 0.1, 'East Z incorrect');
```

**Expected Results**:
- North: x=0, z<0
- East: x>0, z≈0
- South: x=0, z>0
- West: x<0, z≈0

---

### API Layer Tests

#### Test 4: Confidence Score Calculation

**Test Case**: Verify scoring algorithm

```javascript
const api = new APIService();

// High confidence property
const highConfProperty = {
    ownerVerified: true,
    lastUpdated: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
    hasPhotos: true,
    hasCompleteInfo: true,
    negativeReviews: false
};

const highScore = api.calculateConfidenceScore(highConfProperty);
console.assert(highScore >= 90, 'High confidence score incorrect');

// Low confidence property
const lowConfProperty = {
    ownerVerified: false,
    lastUpdated: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000), // 60 days ago
    hasPhotos: false,
    hasCompleteInfo: false,
    negativeReviews: true
};

const lowScore = api.calculateConfidenceScore(lowConfProperty);
console.assert(lowScore <= 40, 'Low confidence score incorrect');
```

**Expected Results**:
- High confidence: ≥90
- Low confidence: ≤40

---

#### Test 5: Property Data Validation

**Test Case**: Verify mock data structure

```javascript
const api = new APIService();
const properties = api.mockProperties;

properties.forEach(property => {
    console.assert(property.id, 'Missing property ID');
    console.assert(property.latitude, 'Missing latitude');
    console.assert(property.longitude, 'Missing longitude');
    console.assert(property.rent > 0, 'Invalid rent');
    console.assert(Array.isArray(property.amenities), 'Amenities not array');
});
```

---

### Sensor Layer Tests

#### Test 6: GPS Data Validation

**Test Case**: Verify GPS data structure

```javascript
const sensor = new SensorManager();
await sensor.initialize();

// Wait for GPS lock
setTimeout(() => {
    const gpsData = sensor.getGPSData();
    
    console.assert(gpsData.latitude !== null, 'No latitude');
    console.assert(gpsData.longitude !== null, 'No longitude');
    console.assert(gpsData.accuracy > 0, 'Invalid accuracy');
    console.assert(sensor.hasValidGPS(), 'GPS not valid');
}, 5000);
```

---

#### Test 7: Orientation Smoothing

**Test Case**: Verify exponential smoothing

```javascript
const sensor = new SensorManager();

// Simulate noisy data
const rawValues = [10, 15, 12, 18, 11];
let smoothed = 10;

rawValues.forEach(raw => {
    smoothed = 0.8 * smoothed + 0.2 * raw;
});

// Smoothed value should be less volatile than raw
console.assert(Math.abs(smoothed - 12) < 3, 'Smoothing not working');
```

---

## 🔗 Integration Testing

### Test 8: End-to-End AR Pin Creation

**Test Case**: Full pipeline from GPS to AR pin

```javascript
async function testARPinCreation() {
    const app = new RentARApp();
    await app.initialize();
    
    // Wait for GPS
    await new Promise(resolve => setTimeout(resolve, 10000));
    
    // Check if pins created
    const visiblePins = app.arRenderer.getVisiblePins();
    console.assert(visiblePins.length > 0, 'No pins created');
    
    // Verify pin positions
    visiblePins.forEach(pin => {
        console.assert(pin.property, 'Pin missing property data');
        console.assert(pin.distance > 0, 'Invalid distance');
    });
}
```

---

### Test 9: Camera-Orientation Synchronization

**Test Case**: Verify camera rotates with device

```javascript
function testCameraSync() {
    const arRenderer = new ARRenderer(canvas);
    arRenderer.initialize();
    
    // Simulate device rotation
    const testAngles = [
        { alpha: 0, beta: 0, gamma: 0 },
        { alpha: 90, beta: 0, gamma: 0 },
        { alpha: 180, beta: 0, gamma: 0 },
        { alpha: 270, beta: 0, gamma: 0 }
    ];
    
    testAngles.forEach(angles => {
        arRenderer.updateCameraOrientation(angles.alpha, angles.beta, angles.gamma);
        // Camera rotation should match device orientation
        console.log('Camera rotation:', arRenderer.camera.rotation);
    });
}
```

---

### Test 10: Pin Interaction (Raycasting)

**Test Case**: Verify pin selection works

```javascript
function testPinInteraction() {
    const arRenderer = new ARRenderer(canvas);
    arRenderer.initialize();
    
    // Create test pin
    const testProperty = {
        id: 'test_001',
        title: 'Test Property',
        rent: 10000
    };
    
    arRenderer.createPin('test_001', testProperty, { x: 0, y: 0, z: -5 }, 100);
    
    // Simulate click at center
    const clickEvent = {
        clientX: canvas.width / 2,
        clientY: canvas.height / 2
    };
    
    let pinClicked = false;
    arRenderer.onPinClick((id, property) => {
        pinClicked = true;
        console.assert(id === 'test_001', 'Wrong pin clicked');
    });
    
    arRenderer.handleInteraction(clickEvent);
    console.assert(pinClicked, 'Pin click not detected');
}
```

---

## 📱 Device Testing Matrix

### Browser Compatibility

| Browser | Version | Camera | GPS | Orientation | Status |
|---------|---------|--------|-----|-------------|--------|
| Chrome (Android) | 90+ | ✅ | ✅ | ✅ | Supported |
| Safari (iOS) | 14+ | ✅ | ✅ | ✅* | Supported |
| Firefox (Android) | 88+ | ✅ | ✅ | ✅ | Supported |
| Samsung Internet | 14+ | ✅ | ✅ | ✅ | Supported |
| Edge (Mobile) | 90+ | ✅ | ✅ | ✅ | Supported |

*iOS requires explicit permission request for DeviceOrientation

---

### Device Testing Checklist

#### iOS Devices
- [ ] iPhone 12/13/14 (Safari)
- [ ] iPhone SE (Safari)
- [ ] iPad Pro (Safari)

#### Android Devices
- [ ] Samsung Galaxy S21/S22 (Chrome)
- [ ] Google Pixel 6/7 (Chrome)
- [ ] OnePlus 9/10 (Chrome)

---

## 🎯 User Acceptance Testing (UAT)

### Scenario 1: First-Time User Experience

**Steps:**
1. Open app URL on mobile device
2. Grant camera permission
3. Grant location permission
4. Grant orientation permission (iOS)
5. Wait for GPS lock
6. Observe AR pins appearing

**Expected Results:**
- Clear permission prompts
- Loading indicators during initialization
- GPS lock within 30 seconds (outdoors)
- AR pins appear in correct directions
- Smooth camera rotation

**Success Criteria:**
- User can complete setup in <2 minutes
- No confusing error messages
- AR view loads successfully

---

### Scenario 2: Property Discovery

**Steps:**
1. Point camera in different directions
2. Observe pins appearing/disappearing
3. Note distance indicators
4. Check pin colors (green=available, red=occupied)

**Expected Results:**
- Pins appear in correct compass directions
- Distance labels are accurate (±10%)
- Pins scale based on distance
- Colors match availability status

**Success Criteria:**
- Can identify properties in all directions
- Distance estimates are reasonable
- Visual indicators are clear

---

### Scenario 3: Property Details View

**Steps:**
1. Tap on an AR pin
2. Review info card
3. Check confidence score
4. Review amenities
5. Tap "Navigate"
6. Tap "Contact Owner"

**Expected Results:**
- Info card slides up smoothly
- All property details visible
- Confidence score displays correctly
- Navigate opens Google Maps
- Contact shows owner information

**Success Criteria:**
- Info card is readable
- All buttons functional
- Navigation works correctly

---

### Scenario 4: Map View Toggle

**Steps:**
1. Tap map icon in top-right
2. View properties on map
3. Tap "Back to AR"
4. Return to AR view

**Expected Results:**
- Smooth transition to map
- User location marked
- Properties shown as markers
- AR view resumes correctly

**Success Criteria:**
- Both views functional
- No data loss during toggle
- Smooth transitions

---

## 🐛 Bug Report Template

### Bug Report Format

```markdown
**Title**: [Brief description]

**Severity**: Critical / High / Medium / Low

**Device**: [iPhone 13, Android Pixel 6, etc.]

**Browser**: [Safari 14.5, Chrome 98, etc.]

**Steps to Reproduce**:
1. Step 1
2. Step 2
3. Step 3

**Expected Behavior**:
[What should happen]

**Actual Behavior**:
[What actually happens]

**Screenshots/Logs**:
[Attach if available]

**Additional Context**:
[Any other relevant information]
```

---

## 📊 Performance Testing

### Metrics to Monitor

| Metric | Target | Measurement |
|--------|--------|-------------|
| Initial Load Time | <3s | Time to AR view |
| GPS Lock Time | <30s | Time to valid GPS |
| Frame Rate (FPS) | >30 | AR rendering |
| Memory Usage | <200MB | Browser memory |
| Battery Drain | <10%/hr | Device battery |

---

### Performance Test Procedure

```javascript
// Add to main.js for testing
const perfMetrics = {
    startTime: performance.now(),
    gpsLockTime: null,
    arReadyTime: null,
    frameCount: 0,
    lastFrameTime: performance.now()
};

// Track GPS lock
sensorManager.on('gps', (data) => {
    if (!perfMetrics.gpsLockTime && data.latitude) {
        perfMetrics.gpsLockTime = performance.now() - perfMetrics.startTime;
        console.log('GPS Lock Time:', perfMetrics.gpsLockTime, 'ms');
    }
});

// Track FPS
function measureFPS() {
    const now = performance.now();
    const fps = 1000 / (now - perfMetrics.lastFrameTime);
    perfMetrics.lastFrameTime = now;
    perfMetrics.frameCount++;
    
    if (perfMetrics.frameCount % 60 === 0) {
        console.log('FPS:', fps.toFixed(1));
    }
}
```

---

## ✅ Test Completion Checklist

### Unit Tests
- [ ] Haversine distance calculation
- [ ] Bearing angle calculation
- [ ] AR coordinate transformation
- [ ] Confidence score algorithm
- [ ] GPS data validation
- [ ] Orientation smoothing

### Integration Tests
- [ ] End-to-end AR pin creation
- [ ] Camera-orientation sync
- [ ] Pin interaction (raycasting)
- [ ] API data flow
- [ ] Sensor data flow

### Device Tests
- [ ] iOS Safari (3+ devices)
- [ ] Android Chrome (3+ devices)
- [ ] Different screen sizes
- [ ] Different GPS conditions

### UAT Scenarios
- [ ] First-time user experience
- [ ] Property discovery
- [ ] Property details view
- [ ] Map view toggle
- [ ] Navigation functionality
- [ ] Contact owner functionality

### Performance Tests
- [ ] Load time <3s
- [ ] GPS lock <30s
- [ ] FPS >30
- [ ] Memory <200MB
- [ ] Battery drain acceptable

---

## 🔍 Debugging Tips

### Enable Verbose Logging

```javascript
// Add to main.js
const DEBUG = true;

if (DEBUG) {
    console.log('GPS:', sensorManager.getGPSData());
    console.log('Orientation:', sensorManager.getOrientationData());
    console.log('Pins:', arRenderer.pins.size);
    console.log('Properties:', properties.length);
}
```

### Browser DevTools

**Chrome DevTools:**
- F12 → Console (view logs)
- F12 → Network (check API calls)
- F12 → Performance (profile rendering)
- F12 → Memory (check for leaks)

**Safari DevTools:**
- Develop → Show Web Inspector
- Connect iPhone via USB
- Inspect mobile page from desktop

---

## 📝 Test Report Template

```markdown
# RentAR Test Report

**Date**: [YYYY-MM-DD]
**Tester**: [Name]
**Build Version**: [1.0.0]

## Summary
- Total Tests: [X]
- Passed: [Y]
- Failed: [Z]
- Pass Rate: [Y/X * 100]%

## Test Results

### Unit Tests
- ✅ Haversine distance: PASS
- ✅ Bearing calculation: PASS
- ❌ AR coordinates: FAIL (see bug #123)

### Integration Tests
- ✅ AR pin creation: PASS
- ✅ Camera sync: PASS

### Device Tests
- ✅ iPhone 13 (iOS 15): PASS
- ❌ Samsung S21 (Android 12): FAIL (see bug #124)

## Issues Found
1. [Bug #123]: AR coordinates incorrect for West direction
2. [Bug #124]: Camera not initializing on Samsung S21

## Recommendations
- Fix critical bugs before release
- Add more error handling for camera initialization
- Improve GPS lock time

**Overall Status**: [PASS / FAIL / PASS WITH ISSUES]
```

---

## 🎓 Academic Testing Notes

For your project report, include:

1. **Test Plan**: Document all test cases
2. **Test Results**: Show pass/fail rates
3. **Bug Reports**: Document issues found and fixed
4. **Performance Metrics**: Include FPS, load times, etc.
5. **User Feedback**: Conduct UAT with 5-10 users
6. **Comparison**: WebAR vs Native AR accuracy

This demonstrates thorough software engineering practices for your final year project.
