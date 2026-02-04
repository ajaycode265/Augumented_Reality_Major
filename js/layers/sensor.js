/**
 * SENSOR LAYER
 * 
 * This module manages all device sensors required for WebAR:
 * - GPS (Geolocation API)
 * - Compass (DeviceOrientation API - alpha)
 * - Gyroscope (DeviceOrientation API - beta, gamma)
 * - Accelerometer (DeviceMotion API)
 * 
 * SENSOR FUSION STRATEGY:
 * - GPS provides absolute position (latitude, longitude)
 * - Compass provides heading (0-360 degrees)
 * - Gyroscope provides device tilt (pitch, roll)
 * - Data is smoothed using exponential moving average to reduce jitter
 * 
 * COORDINATE SYSTEMS:
 * 
 * DeviceOrientation Event:
 * - alpha: Compass heading (0-360°, 0 = North)
 * - beta: Front-to-back tilt (-180 to 180°)
 * - gamma: Left-to-right tilt (-90 to 90°)
 * 
 * LIMITATIONS (WebAR vs Native AR):
 * - GPS accuracy: 5-50m (vs <1m with ARCore Geospatial API)
 * - Compass drift: ±5-15° (vs ±1° with sensor fusion in native)
 * - No SLAM: Cannot track environment features
 * - No depth sensing: Cannot detect surfaces
 * 
 * FUTURE SCOPE - NATIVE AR CONVERSION:
 * - Replace with ARCore's Camera API (Android)
 * - Use ARKit's ARSession (iOS)
 * - Implement VIO (Visual-Inertial Odometry) for drift correction
 * - Add magnetometer calibration UI
 */

export class SensorManager {
    constructor() {
        this.gpsData = {
            latitude: null,
            longitude: null,
            accuracy: null,
            altitude: null,
            heading: null,
            speed: null,
            timestamp: null
        };

        this.orientationData = {
            alpha: 0,
            beta: 0,
            gamma: 0,
            absolute: false
        };

        this.motionData = {
            acceleration: { x: 0, y: 0, z: 0 },
            rotationRate: { alpha: 0, beta: 0, gamma: 0 }
        };

        this.smoothingFactor = 0.8;
        this.smoothedAlpha = 0;

        this.listeners = {
            gps: [],
            orientation: [],
            motion: [],
            error: []
        };

        this.isInitialized = false;
        this.watchId = null;
    }

    /**
     * Initialize all sensors
     * Request permissions and start listening to sensor events
     */
    async initialize() {
        try {
            await this.requestPermissions();
            
            this.startGPSTracking();
            this.startOrientationTracking();
            this.startMotionTracking();

            this.isInitialized = true;
            
            return { success: true };
        } catch (error) {
            this.notifyListeners('error', {
                type: 'INITIALIZATION_FAILED',
                message: error.message,
                error
            });
            return { success: false, error: error.message };
        }
    }

    /**
     * Request necessary permissions for sensors
     * iOS 13+ requires explicit permission for DeviceOrientation
     */
    async requestPermissions() {
        if (typeof DeviceOrientationEvent !== 'undefined' && 
            typeof DeviceOrientationEvent.requestPermission === 'function') {
            try {
                const permission = await DeviceOrientationEvent.requestPermission();
                if (permission !== 'granted') {
                    throw new Error('Device orientation permission denied');
                }
            } catch (error) {
                throw new Error('Failed to request device orientation permission: ' + error.message);
            }
        }

        if (typeof DeviceMotionEvent !== 'undefined' && 
            typeof DeviceMotionEvent.requestPermission === 'function') {
            try {
                const permission = await DeviceMotionEvent.requestPermission();
                if (permission !== 'granted') {
                    console.warn('Device motion permission denied');
                }
            } catch (error) {
                console.warn('Failed to request device motion permission:', error);
            }
        }

        if (!navigator.geolocation) {
            throw new Error('Geolocation is not supported by this browser');
        }
    }

    /**
     * Start GPS tracking using Geolocation API
     * Uses watchPosition for continuous updates
     */
    startGPSTracking() {
        const options = {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0
        };

        this.watchId = navigator.geolocation.watchPosition(
            (position) => {
                this.gpsData = {
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude,
                    accuracy: position.coords.accuracy,
                    altitude: position.coords.altitude,
                    heading: position.coords.heading,
                    speed: position.coords.speed,
                    timestamp: position.timestamp
                };

                this.notifyListeners('gps', this.gpsData);
            },
            (error) => {
                this.notifyListeners('error', {
                    type: 'GPS_ERROR',
                    message: this.getGPSErrorMessage(error.code),
                    error
                });
            },
            options
        );
    }

    /**
     * Start device orientation tracking (compass + gyroscope)
     * Applies exponential smoothing to reduce jitter
     */
    startOrientationTracking() {
        window.addEventListener('deviceorientation', (event) => {
            if (event.alpha !== null) {
                this.smoothedAlpha = this.smoothingFactor * this.smoothedAlpha + 
                                     (1 - this.smoothingFactor) * event.alpha;

                this.orientationData = {
                    alpha: this.smoothedAlpha,
                    beta: event.beta,
                    gamma: event.gamma,
                    absolute: event.absolute
                };

                this.notifyListeners('orientation', this.orientationData);
            }
        }, true);
    }

    /**
     * Start device motion tracking (accelerometer)
     * Useful for detecting user movement and stabilizing AR view
     */
    startMotionTracking() {
        window.addEventListener('devicemotion', (event) => {
            if (event.acceleration) {
                this.motionData = {
                    acceleration: {
                        x: event.acceleration.x || 0,
                        y: event.acceleration.y || 0,
                        z: event.acceleration.z || 0
                    },
                    rotationRate: {
                        alpha: event.rotationRate?.alpha || 0,
                        beta: event.rotationRate?.beta || 0,
                        gamma: event.rotationRate?.gamma || 0
                    }
                };

                this.notifyListeners('motion', this.motionData);
            }
        }, true);
    }

    /**
     * Get current GPS position
     */
    getGPSData() {
        return this.gpsData;
    }

    /**
     * Get current device orientation
     */
    getOrientationData() {
        return this.orientationData;
    }

    /**
     * Get current device motion
     */
    getMotionData() {
        return this.motionData;
    }

    /**
     * Get compass heading (0-360 degrees, 0 = North)
     */
    getCompassHeading() {
        return this.orientationData.alpha;
    }

    /**
     * Check if GPS has valid data
     */
    hasValidGPS() {
        return this.gpsData.latitude !== null && this.gpsData.longitude !== null;
    }

    /**
     * Get GPS accuracy level
     * @returns {string} 'high', 'medium', 'low', or 'none'
     */
    getGPSAccuracyLevel() {
        if (!this.hasValidGPS()) return 'none';
        
        const accuracy = this.gpsData.accuracy;
        if (accuracy < 10) return 'high';
        if (accuracy < 50) return 'medium';
        return 'low';
    }

    /**
     * Subscribe to sensor updates
     * @param {string} type - 'gps', 'orientation', 'motion', or 'error'
     * @param {Function} callback - Callback function
     */
    on(type, callback) {
        if (this.listeners[type]) {
            this.listeners[type].push(callback);
        }
    }

    /**
     * Unsubscribe from sensor updates
     */
    off(type, callback) {
        if (this.listeners[type]) {
            this.listeners[type] = this.listeners[type].filter(cb => cb !== callback);
        }
    }

    /**
     * Notify all listeners of a specific type
     */
    notifyListeners(type, data) {
        if (this.listeners[type]) {
            this.listeners[type].forEach(callback => callback(data));
        }
    }

    /**
     * Get human-readable GPS error message
     */
    getGPSErrorMessage(code) {
        switch (code) {
            case 1:
                return 'Location permission denied. Please enable location access.';
            case 2:
                return 'Location unavailable. Please check your GPS signal.';
            case 3:
                return 'Location request timeout. Please try again.';
            default:
                return 'Unknown GPS error occurred.';
        }
    }

    /**
     * Stop all sensor tracking
     */
    destroy() {
        if (this.watchId !== null) {
            navigator.geolocation.clearWatch(this.watchId);
            this.watchId = null;
        }

        this.listeners = {
            gps: [],
            orientation: [],
            motion: [],
            error: []
        };

        this.isInitialized = false;
    }

    /**
     * Calibrate compass
     * Prompts user to perform figure-8 motion with device
     * Note: This is a placeholder - actual calibration requires native APIs
     */
    async calibrateCompass() {
        return new Promise((resolve) => {
            console.log('Compass calibration: Move device in figure-8 pattern');
            setTimeout(() => {
                resolve({ success: true, message: 'Calibration complete' });
            }, 3000);
        });
    }
}
