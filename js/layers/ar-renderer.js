/**
 * AR RENDERING LAYER
 * 
 * This module handles all AR visualization using Three.js:
 * - 3D scene management
 * - AR pin rendering
 * - Camera synchronization with device orientation
 * - User interaction (raycasting for pin selection)
 * 
 * THREE.JS COORDINATE SYSTEM:
 * - X-axis: Right (positive = right)
 * - Y-axis: Up (positive = up)
 * - Z-axis: Backward (positive = toward camera, negative = away from camera)
 * 
 * AR PIN DESIGN:
 * - Sprite-based pins for performance
 * - Distance-based scaling
 * - Color coding by availability status
 * - Smooth animations
 * 
 * RENDERING PIPELINE:
 * 1. Update camera rotation based on device orientation
 * 2. Update pin positions based on user GPS movement
 * 3. Perform raycasting for interaction detection
 * 4. Render scene to canvas overlay
 * 
 * LIMITATIONS (WebAR):
 * - No occlusion (pins always visible, even behind buildings)
 * - No surface detection (cannot place objects on ground)
 * - No lighting estimation
 * - No shadows or realistic rendering
 * 
 * FUTURE SCOPE - NATIVE AR CONVERSION:
 * - Replace with ARCore's Sceneform (Android)
 * - Use ARKit's RealityKit (iOS)
 * - Add occlusion using depth API
 * - Implement plane detection for ground placement
 * - Add realistic lighting and shadows
 */

export class ARRenderer {
    constructor(canvasElement) {
        this.canvas = canvasElement;
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.pins = new Map();
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        
        this.isInitialized = false;
        this.animationFrameId = null;

        this.onPinClickCallback = null;
    }

    /**
     * Initialize Three.js scene
     */
    initialize() {
        const width = this.canvas.clientWidth;
        const height = this.canvas.clientHeight;

        this.scene = new THREE.Scene();

        this.camera = new THREE.PerspectiveCamera(
            75,
            width / height,
            0.1,
            10000
        );
        this.camera.position.set(0, 0, 0);

        this.renderer = new THREE.WebGLRenderer({
            canvas: this.canvas,
            alpha: true,
            antialias: true
        });
        this.renderer.setSize(width, height);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.setClearColor(0x000000, 0);

        this.addLights();

        this.setupInteraction();

        window.addEventListener('resize', () => this.handleResize());

        this.isInitialized = true;
        this.startRenderLoop();
    }

    /**
     * Add ambient lighting to scene
     */
    addLights() {
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
        this.scene.add(ambientLight);

        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.5);
        directionalLight.position.set(0, 10, 0);
        this.scene.add(directionalLight);
    }

    /**
     * Setup interaction handling (touch/click)
     */
    setupInteraction() {
        this.canvas.addEventListener('click', (event) => {
            this.handleInteraction(event);
        });

        this.canvas.addEventListener('touchend', (event) => {
            if (event.changedTouches.length > 0) {
                this.handleInteraction(event.changedTouches[0]);
            }
        });
    }

    /**
     * Handle user interaction (pin selection)
     */
    handleInteraction(event) {
        const rect = this.canvas.getBoundingClientRect();
        this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        this.raycaster.setFromCamera(this.mouse, this.camera);

        const pinObjects = Array.from(this.pins.values()).map(pin => pin.mesh);
        const intersects = this.raycaster.intersectObjects(pinObjects);

        if (intersects.length > 0) {
            const clickedPin = intersects[0].object;
            
            for (const [propertyId, pin] of this.pins.entries()) {
                if (pin.mesh === clickedPin) {
                    if (this.onPinClickCallback) {
                        this.onPinClickCallback(propertyId, pin.property);
                    }
                    break;
                }
            }
        }
    }

    /**
     * Create AR pin for a property
     * 
     * @param {string} propertyId - Unique property ID
     * @param {Object} property - Property data
     * @param {Object} arCoordinates - {x, y, z} position in AR scene
     * @param {number} distance - Distance from user in meters
     */
    createPin(propertyId, property, arCoordinates, distance) {
        if (this.pins.has(propertyId)) {
            this.updatePin(propertyId, arCoordinates, distance);
            return;
        }

        const pinGroup = new THREE.Group();

        const pinGeometry = new THREE.ConeGeometry(0.3, 1, 8);
        const pinMaterial = new THREE.MeshPhongMaterial({
            color: property.availability === 'available' ? 0x4CAF50 : 0xFF5252,
            emissive: property.availability === 'available' ? 0x2E7D32 : 0xC62828,
            emissiveIntensity: 0.3
        });
        const pinMesh = new THREE.Mesh(pinGeometry, pinMaterial);
        pinMesh.position.y = 0.5;
        pinGroup.add(pinMesh);

        const sphereGeometry = new THREE.SphereGeometry(0.35, 16, 16);
        const sphereMaterial = new THREE.MeshPhongMaterial({
            color: 0xFFFFFF,
            emissive: 0xFFFFFF,
            emissiveIntensity: 0.5
        });
        const sphere = new THREE.Mesh(sphereGeometry, sphereMaterial);
        sphere.position.y = 1.2;
        pinGroup.add(sphere);

        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 128;
        const context = canvas.getContext('2d');
        context.fillStyle = 'rgba(255, 255, 255, 0.9)';
        context.fillRect(0, 0, 256, 128);
        context.fillStyle = '#333';
        context.font = 'bold 24px Arial';
        context.textAlign = 'center';
        context.fillText(property.title.substring(0, 20), 128, 40);
        context.font = '20px Arial';
        context.fillStyle = '#667eea';
        context.fillText(`₹${(property.rent / 1000).toFixed(0)}K`, 128, 70);
        context.font = '16px Arial';
        context.fillStyle = '#666';
        context.fillText(`${Math.round(distance)}m`, 128, 95);

        const texture = new THREE.CanvasTexture(canvas);
        const spriteMaterial = new THREE.SpriteMaterial({ map: texture });
        const sprite = new THREE.Sprite(spriteMaterial);
        sprite.scale.set(2, 1, 1);
        sprite.position.y = 2.5;
        pinGroup.add(sprite);

        pinGroup.position.set(arCoordinates.x, arCoordinates.y, arCoordinates.z);

        const scale = this.calculatePinScale(distance);
        pinGroup.scale.set(scale, scale, scale);

        this.scene.add(pinGroup);

        this.pins.set(propertyId, {
            mesh: pinGroup,
            property: property,
            distance: distance
        });
    }

    /**
     * Update existing pin position and scale
     */
    updatePin(propertyId, arCoordinates, distance) {
        const pin = this.pins.get(propertyId);
        if (!pin) return;

        pin.mesh.position.set(arCoordinates.x, arCoordinates.y, arCoordinates.z);

        const scale = this.calculatePinScale(distance);
        pin.mesh.scale.set(scale, scale, scale);

        pin.distance = distance;
    }

    /**
     * Calculate pin scale based on distance
     * Closer pins appear larger
     */
    calculatePinScale(distance) {
        const minScale = 0.5;
        const maxScale = 2.0;
        const normalizedDistance = Math.min(distance / 1000, 5);
        const scale = maxScale - (normalizedDistance / 5) * (maxScale - minScale);
        return Math.max(minScale, Math.min(maxScale, scale));
    }

    /**
     * Remove pin from scene
     */
    removePin(propertyId) {
        const pin = this.pins.get(propertyId);
        if (pin) {
            this.scene.remove(pin.mesh);
            
            pin.mesh.traverse((object) => {
                if (object.geometry) object.geometry.dispose();
                if (object.material) {
                    if (Array.isArray(object.material)) {
                        object.material.forEach(material => material.dispose());
                    } else {
                        object.material.dispose();
                    }
                }
            });

            this.pins.delete(propertyId);
        }
    }

    /**
     * Clear all pins from scene
     */
    clearAllPins() {
        for (const propertyId of this.pins.keys()) {
            this.removePin(propertyId);
        }
    }

    /**
     * Update camera rotation based on device orientation
     * 
     * @param {number} alpha - Compass heading (0-360)
     * @param {number} beta - Front-to-back tilt (-180 to 180)
     * @param {number} gamma - Left-to-right tilt (-90 to 90)
     */
    updateCameraOrientation(alpha, beta, gamma) {
        if (!this.camera) return;

        const alphaRad = THREE.MathUtils.degToRad(alpha);
        const betaRad = THREE.MathUtils.degToRad(beta);
        const gammaRad = THREE.MathUtils.degToRad(gamma);

        this.camera.rotation.set(
            betaRad,
            alphaRad,
            -gammaRad,
            'YXZ'
        );
    }

    /**
     * Start render loop
     */
    startRenderLoop() {
        const animate = () => {
            this.animationFrameId = requestAnimationFrame(animate);
            this.render();
        };
        animate();
    }

    /**
     * Render scene
     */
    render() {
        if (this.renderer && this.scene && this.camera) {
            this.renderer.render(this.scene, this.camera);
        }
    }

    /**
     * Handle window resize
     */
    handleResize() {
        const width = this.canvas.clientWidth;
        const height = this.canvas.clientHeight;

        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();

        this.renderer.setSize(width, height);
    }

    /**
     * Set callback for pin click events
     */
    onPinClick(callback) {
        this.onPinClickCallback = callback;
    }

    /**
     * Get all visible pins
     */
    getVisiblePins() {
        return Array.from(this.pins.entries()).map(([id, pin]) => ({
            id,
            property: pin.property,
            distance: pin.distance
        }));
    }

    /**
     * Cleanup and destroy renderer
     */
    destroy() {
        if (this.animationFrameId) {
            cancelAnimationFrame(this.animationFrameId);
        }

        this.clearAllPins();

        if (this.renderer) {
            this.renderer.dispose();
        }

        window.removeEventListener('resize', () => this.handleResize());

        this.isInitialized = false;
    }
}
