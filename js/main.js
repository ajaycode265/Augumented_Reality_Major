/**
 * MAIN APPLICATION CONTROLLER
 * 
 * This is the central orchestrator that coordinates all layers:
 * - Sensor Layer: GPS, compass, gyroscope
 * - Geospatial Layer: Distance and bearing calculations
 * - AR Renderer: Three.js visualization
 * - API Layer: Property data management
 * 
 * INITIALIZATION FLOW:
 * 1. Request sensor permissions
 * 2. Initialize camera feed
 * 3. Start GPS tracking
 * 4. Initialize AR renderer
 * 5. Fetch nearby properties
 * 6. Create AR pins
 * 7. Start update loop
 * 
 * UPDATE LOOP:
 * - Monitor device orientation changes
 * - Update camera rotation in AR scene
 * - Recalculate property positions when user moves
 * - Update pin positions and scales
 */

import { SensorManager } from './layers/sensor.js';
import { GeospatialEngine } from './layers/geospatial.js';
import { ARRenderer } from './layers/ar-renderer.js';
import { APIService } from './layers/api.js';

class RentARApp {
    constructor() {
        this.sensorManager = new SensorManager();
        this.geospatialEngine = new GeospatialEngine();
        this.arRenderer = null;
        this.apiService = new APIService();

        this.properties = [];
        this.selectedProperty = null;
        this.isARViewActive = false;

        this.updateInterval = null;
        this.cameraStream = null;

        this.initializeUI();
    }

    /**
     * Initialize UI elements and event listeners
     */
    initializeUI() {
        this.elements = {
            loadingScreen: document.getElementById('loading-screen'),
            arView: document.getElementById('ar-view'),
            mapView: document.getElementById('map-view'),
            errorScreen: document.getElementById('error-screen'),
            cameraFeed: document.getElementById('camera-feed'),
            arCanvas: document.getElementById('ar-canvas'),
            userLocation: document.getElementById('user-location'),
            compassValue: document.getElementById('compass-value'),
            propertyCount: document.getElementById('property-count'),
            arInfoCard: document.getElementById('ar-info-card'),
            toggleViewBtn: document.getElementById('toggle-view'),
            closeCardBtn: document.getElementById('close-card'),
            navigateBtn: document.getElementById('navigate-btn'),
            contactBtn: document.getElementById('contact-btn'),
            backToARBtn: document.getElementById('back-to-ar'),
            retryBtn: document.getElementById('retry-btn'),
            errorMessage: document.getElementById('error-message')
        };

        this.elements.toggleViewBtn?.addEventListener('click', () => this.toggleView());
        this.elements.closeCardBtn?.addEventListener('click', () => this.hideInfoCard());
        this.elements.navigateBtn?.addEventListener('click', () => this.navigateToProperty());
        this.elements.contactBtn?.addEventListener('click', () => this.contactOwner());
        this.elements.backToARBtn?.addEventListener('click', () => this.showARView());
        this.elements.retryBtn?.addEventListener('click', () => this.initialize());
    }

    /**
     * Check if running on desktop (no mobile sensors)
     */
    isDesktop() {
        const isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
        const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
        console.log('Device detection:', { isMobile, hasTouch, userAgent: navigator.userAgent });
        return !isMobile && !hasTouch;
    }

    /**
     * Main initialization method
     */
    async initialize() {
        try {
            if (this.isDesktop()) {
                await this.initializeDesktopDemo();
                return;
            }

            this.showLoading('Starting sensors...');
            
            // Start GPS tracking in background
            this.sensorManager.initialize().catch(err => {
                console.warn('Sensor init error:', err);
            });
            
            // Wait just 3 seconds for initial GPS reading
            await new Promise(resolve => setTimeout(resolve, 3000));
            
            // Use whatever GPS data we have, or fallback to mock
            if (!this.sensorManager.hasValidGPS()) {
                console.warn('No GPS yet, using mock location');
                this.sensorManager.gpsData = {
                    latitude: 12.9352,
                    longitude: 77.6245,
                    accuracy: 50,
                    altitude: null,
                    heading: null,
                    speed: null,
                    timestamp: Date.now()
                };
            }

            this.showLoading('Initializing AR...');
            this.arRenderer = new ARRenderer(this.elements.arCanvas);
            this.arRenderer.initialize();
            this.arRenderer.onPinClick((propertyId, property) => {
                this.showPropertyInfo(property);
            });

            this.showLoading('Loading properties...');
            await this.loadProperties();

            this.setupSensorListeners();

            this.startUpdateLoop();

            this.showARView();

        } catch (error) {
            console.error('Initialization error:', error);
            console.error('Error message:', error.message);
            console.error('Error stack:', error.stack);
            this.showError(error.message || error.toString() || 'Failed to initialize AR. Refresh to try again.');
        }
    }

    /**
     * Initialize desktop demo mode (no camera/GPS required)
     */
    async initializeDesktopDemo() {
        try {
            this.showLoading('Initializing Desktop Demo Mode...');

            this.sensorManager.gpsData = {
                latitude: 12.9352,
                longitude: 77.6245,
                accuracy: 10,
                altitude: null,
                heading: null,
                speed: null,
                timestamp: Date.now()
            };

            this.showLoading('Initializing AR renderer...');
            this.arRenderer = new ARRenderer(this.elements.arCanvas);
            this.arRenderer.initialize();
            this.arRenderer.onPinClick((propertyId, property) => {
                this.showPropertyInfo(property);
            });

            this.showLoading('Loading properties...');
            await this.loadProperties();

            this.updatePropertyPins();

            let demoHeading = 0;
            setInterval(() => {
                demoHeading = (demoHeading + 1) % 360;
                if (this.arRenderer) {
                    this.arRenderer.updateCameraOrientation(demoHeading, 0, 0);
                }
            }, 50);

            this.elements.loadingScreen.classList.add('hidden');
            this.elements.arView.classList.remove('hidden');
            
            this.elements.userLocation.textContent = 'Demo: Koramangala, Bangalore';
            
            setTimeout(() => {
                alert('🖥️ Desktop Demo Mode\n\n✅ AR pins are now visible and rotating\n✅ Click on any pin to view property details\n\n📱 For full AR experience with camera and GPS, open this URL on your mobile device:\n\nhttp://' + window.location.hostname + ':8080');
            }, 500);
        } catch (error) {
            console.error('Desktop demo error:', error);
            console.error('Error message:', error.message);
            console.error('Error stack:', error.stack);
            this.elements.loadingScreen.classList.add('hidden');
            this.showError('Desktop Demo Error: ' + (error.message || error.toString()));
        }
    }

    /**
     * Initialize device camera
     */
    async initializeCamera() {
        try {
            const constraints = {
                video: {
                    facingMode: 'environment',
                    width: { ideal: 1920 },
                    height: { ideal: 1080 }
                }
            };

            this.cameraStream = await navigator.mediaDevices.getUserMedia(constraints);
            this.elements.cameraFeed.srcObject = this.cameraStream;

            return new Promise((resolve) => {
                this.elements.cameraFeed.onloadedmetadata = () => {
                    resolve();
                };
            });
        } catch (error) {
            throw new Error('Camera access denied. Please enable camera permissions.');
        }
    }

    /**
     * Wait for GPS to acquire valid position
     */
    async waitForGPS() {
        return new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
                reject(new Error('GPS timeout. Please check location settings.'));
            }, 15000);

            const checkGPS = () => {
                if (this.sensorManager.hasValidGPS()) {
                    clearTimeout(timeout);
                    resolve();
                } else {
                    setTimeout(checkGPS, 500);
                }
            };

            checkGPS();
        });
    }

    /**
     * Load nearby properties from API
     */
    async loadProperties() {
        const gpsData = this.sensorManager.getGPSData();
        
        this.properties = await this.apiService.fetchNearbyProperties(
            gpsData.latitude,
            gpsData.longitude,
            5000
        );

        this.updatePropertyPins();
        this.updatePropertyCount();
    }

    /**
     * Setup sensor event listeners
     */
    setupSensorListeners() {
        this.sensorManager.on('gps', (gpsData) => {
            this.updateLocationDisplay(gpsData);
            this.updatePropertyPins();
        });

        this.sensorManager.on('orientation', (orientationData) => {
            this.updateCompassDisplay(orientationData.alpha);
            
            if (this.arRenderer) {
                this.arRenderer.updateCameraOrientation(
                    orientationData.alpha,
                    orientationData.beta,
                    orientationData.gamma
                );
            }
        });

        this.sensorManager.on('error', (error) => {
            console.error('Sensor error:', error);
        });
    }

    /**
     * Update AR pins for all properties
     */
    updatePropertyPins() {
        if (!this.arRenderer) {
            console.warn('AR Renderer not initialized yet');
            return;
        }

        const gpsData = this.sensorManager.getGPSData();
        if (!gpsData.latitude || !gpsData.longitude) return;

        const userLocation = {
            latitude: gpsData.latitude,
            longitude: gpsData.longitude
        };

        this.properties.forEach(property => {
            const propertyLocation = {
                latitude: property.latitude,
                longitude: property.longitude
            };

            const relativePosition = this.geospatialEngine.calculateRelativePosition(
                userLocation,
                propertyLocation
            );

            if (this.geospatialEngine.isWithinRange(relativePosition.distance)) {
                this.arRenderer.createPin(
                    property.id,
                    property,
                    relativePosition.arCoordinates,
                    relativePosition.distance
                );
            } else {
                this.arRenderer.removePin(property.id);
            }
        });
    }

    /**
     * Start main update loop
     */
    startUpdateLoop() {
        this.updateInterval = setInterval(() => {
            this.updatePropertyPins();
        }, 1000);
    }

    /**
     * Show property information card
     */
    showPropertyInfo(property) {
        this.selectedProperty = property;

        document.getElementById('card-title').textContent = property.title;
        document.getElementById('card-price').textContent = 
            this.apiService.formatRent(property.rent, property.currency);
        
        const availabilityEl = document.getElementById('card-availability');
        availabilityEl.textContent = property.availability === 'available' ? 'Available' : 'Occupied';
        availabilityEl.className = `availability ${property.availability}`;

        const trustFill = document.getElementById('trust-fill');
        trustFill.style.width = `${property.confidenceScore}%`;
        document.getElementById('trust-value').textContent = property.confidenceScore;

        const verifiedBadge = document.getElementById('verified-badge');
        if (property.ownerVerified) {
            verifiedBadge.classList.remove('hidden');
        } else {
            verifiedBadge.classList.add('hidden');
        }

        const amenitiesEl = document.getElementById('card-amenities');
        amenitiesEl.innerHTML = '<h3>Amenities</h3><div class="amenity-list">' +
            property.amenities.map(a => `<span class="amenity-tag">${a}</span>`).join('') +
            '</div>';

        const gpsData = this.sensorManager.getGPSData();
        const distance = this.geospatialEngine.calculateDistance(
            gpsData.latitude,
            gpsData.longitude,
            property.latitude,
            property.longitude
        );
        document.getElementById('card-distance').textContent = 
            this.geospatialEngine.formatDistance(distance);

        this.elements.arInfoCard.classList.remove('hidden');
    }

    /**
     * Hide property information card
     */
    hideInfoCard() {
        this.elements.arInfoCard.classList.add('hidden');
        this.selectedProperty = null;
    }

    /**
     * Navigate to selected property
     */
    navigateToProperty() {
        if (!this.selectedProperty) return;

        const url = `https://www.google.com/maps/dir/?api=1&destination=${this.selectedProperty.latitude},${this.selectedProperty.longitude}`;
        window.open(url, '_blank');
    }

    /**
     * Contact property owner
     */
    async contactOwner() {
        if (!this.selectedProperty) return;

        const result = await this.apiService.contactOwner(
            this.selectedProperty.id,
            'I am interested in this property'
        );

        if (result.success) {
            alert(`Contact: ${this.selectedProperty.owner.phone}\nEmail: ${this.selectedProperty.owner.email}`);
        } else {
            alert('Failed to contact owner. Please try again.');
        }
    }

    /**
     * Toggle between AR view and map view
     */
    toggleView() {
        if (this.isARViewActive) {
            this.showMapView();
        } else {
            this.showARView();
        }
    }

    /**
     * Show AR view
     */
    showARView() {
        this.elements.arView.classList.remove('hidden');
        this.elements.mapView.classList.add('hidden');
        this.isARViewActive = true;
    }

    /**
     * Show map view
     */
    showMapView() {
        this.elements.arView.classList.add('hidden');
        this.elements.mapView.classList.remove('hidden');
        this.isARViewActive = false;

        this.initializeMap();
    }

    /**
     * Initialize Google Maps (or alternative)
     */
    initializeMap() {
        const gpsData = this.sensorManager.getGPSData();
        
        if (typeof google !== 'undefined' && google.maps) {
            const mapContainer = document.getElementById('map-container');
            const map = new google.maps.Map(mapContainer, {
                center: { lat: gpsData.latitude, lng: gpsData.longitude },
                zoom: 14
            });

            new google.maps.Marker({
                position: { lat: gpsData.latitude, lng: gpsData.longitude },
                map: map,
                title: 'Your Location',
                icon: {
                    path: google.maps.SymbolPath.CIRCLE,
                    scale: 8,
                    fillColor: '#4285F4',
                    fillOpacity: 1,
                    strokeColor: '#ffffff',
                    strokeWeight: 2
                }
            });

            this.properties.forEach(property => {
                new google.maps.Marker({
                    position: { lat: property.latitude, lng: property.longitude },
                    map: map,
                    title: property.title
                });
            });
        } else {
            console.warn('Google Maps not loaded. Using fallback.');
            document.getElementById('map-container').innerHTML = 
                '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#666;">Map view requires Google Maps API</div>';
        }
    }

    /**
     * Update location display
     */
    updateLocationDisplay(gpsData) {
        const accuracy = this.sensorManager.getGPSAccuracyLevel();
        this.elements.userLocation.textContent = 
            `${gpsData.latitude.toFixed(4)}, ${gpsData.longitude.toFixed(4)} (${accuracy})`;
    }

    /**
     * Update compass display
     */
    updateCompassDisplay(alpha) {
        this.elements.compassValue.textContent = Math.round(alpha);
    }

    /**
     * Update property count display
     */
    updatePropertyCount() {
        this.elements.propertyCount.textContent = this.properties.length;
    }

    /**
     * Show loading screen
     */
    showLoading(message) {
        this.elements.loadingScreen.classList.remove('hidden');
        this.elements.loadingScreen.querySelector('p').textContent = message;
    }

    /**
     * Show error screen
     */
    showError(message) {
        this.elements.loadingScreen.classList.add('hidden');
        this.elements.arView.classList.add('hidden');
        this.elements.errorScreen.classList.remove('hidden');
        this.elements.errorMessage.textContent = message;
    }

    /**
     * Cleanup and destroy app
     */
    destroy() {
        if (this.updateInterval) {
            clearInterval(this.updateInterval);
        }

        if (this.cameraStream) {
            this.cameraStream.getTracks().forEach(track => track.stop());
        }

        if (this.arRenderer) {
            this.arRenderer.destroy();
        }

        if (this.sensorManager) {
            this.sensorManager.destroy();
        }
    }
}

let app;

window.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, starting app...');
    app = new RentARApp();
    app.initialize();
    
    // Emergency timeout - if still loading after 15 seconds, force demo mode
    setTimeout(() => {
        const loadingScreen = document.getElementById('loading-screen');
        if (loadingScreen && !loadingScreen.classList.contains('hidden')) {
            console.warn('Initialization timeout, forcing demo mode');
            loadingScreen.classList.add('hidden');
            app.initializeDesktopDemo();
        }
    }, 15000);
});

window.addEventListener('beforeunload', () => {
    if (app) {
        app.destroy();
    }
});
