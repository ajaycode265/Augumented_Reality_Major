/**
 * GEOSPATIAL LOGIC LAYER
 * 
 * This module handles all geospatial calculations required for AR property placement.
 * It implements standard geodetic formulas for distance and bearing calculations.
 * 
 * MATHEMATICAL FOUNDATION:
 * 
 * 1. HAVERSINE DISTANCE FORMULA
 *    Used to calculate great-circle distance between two points on Earth's surface.
 *    Formula: a = sin²(Δφ/2) + cos(φ1) * cos(φ2) * sin²(Δλ/2)
 *             c = 2 * atan2(√a, √(1−a))
 *             d = R * c
 *    Where:
 *    - φ is latitude in radians
 *    - λ is longitude in radians
 *    - R is Earth's radius (6371 km)
 * 
 * 2. BEARING CALCULATION
 *    Calculates the initial bearing (forward azimuth) from point A to point B.
 *    Formula: θ = atan2(sin(Δλ) * cos(φ2), 
 *                       cos(φ1) * sin(φ2) − sin(φ1) * cos(φ2) * cos(Δλ))
 *    Result is in degrees (0-360), where:
 *    - 0° = North
 *    - 90° = East
 *    - 180° = South
 *    - 270° = West
 * 
 * 3. AR COORDINATE MAPPING
 *    Converts bearing and distance into 3D AR scene coordinates.
 *    - Bearing determines X-Z plane position (horizontal placement)
 *    - Distance determines scale and depth
 *    - Y-axis is fixed at eye level for simplicity
 * 
 * ACADEMIC NOTES:
 * - These formulas assume Earth is a perfect sphere (acceptable for <500km distances)
 * - For higher accuracy, WGS84 ellipsoid model could be used (future scope)
 * - Bearing is calculated as initial bearing (changes along great circle path)
 * 
 * FUTURE SCOPE - NATIVE AR CONVERSION:
 * - Replace with ARCore's Geospatial API for Android
 * - Use ARKit's Location Anchors for iOS
 * - Implement VPS (Visual Positioning System) for cm-level accuracy
 */

export class GeospatialEngine {
    constructor() {
        this.EARTH_RADIUS_KM = 6371;
        this.EARTH_RADIUS_M = 6371000;
    }

    /**
     * Convert degrees to radians
     */
    toRadians(degrees) {
        return degrees * (Math.PI / 180);
    }

    /**
     * Convert radians to degrees
     */
    toDegrees(radians) {
        return radians * (180 / Math.PI);
    }

    /**
     * Calculate distance between two GPS coordinates using Haversine formula
     * 
     * @param {number} lat1 - Latitude of point 1 (degrees)
     * @param {number} lon1 - Longitude of point 1 (degrees)
     * @param {number} lat2 - Latitude of point 2 (degrees)
     * @param {number} lon2 - Longitude of point 2 (degrees)
     * @returns {number} Distance in meters
     */
    calculateDistance(lat1, lon1, lat2, lon2) {
        const φ1 = this.toRadians(lat1);
        const φ2 = this.toRadians(lat2);
        const Δφ = this.toRadians(lat2 - lat1);
        const Δλ = this.toRadians(lon2 - lon1);

        const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
                  Math.cos(φ1) * Math.cos(φ2) *
                  Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
        
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        
        const distance = this.EARTH_RADIUS_M * c;
        
        return distance;
    }

    /**
     * Calculate bearing (azimuth) from point 1 to point 2
     * 
     * @param {number} lat1 - Latitude of point 1 (degrees)
     * @param {number} lon1 - Longitude of point 1 (degrees)
     * @param {number} lat2 - Latitude of point 2 (degrees)
     * @param {number} lon2 - Longitude of point 2 (degrees)
     * @returns {number} Bearing in degrees (0-360)
     */
    calculateBearing(lat1, lon1, lat2, lon2) {
        const φ1 = this.toRadians(lat1);
        const φ2 = this.toRadians(lat2);
        const Δλ = this.toRadians(lon2 - lon1);

        const y = Math.sin(Δλ) * Math.cos(φ2);
        const x = Math.cos(φ1) * Math.sin(φ2) -
                  Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
        
        let bearing = Math.atan2(y, x);
        bearing = this.toDegrees(bearing);
        
        bearing = (bearing + 360) % 360;
        
        return bearing;
    }

    /**
     * Convert bearing and distance to AR scene coordinates
     * 
     * COORDINATE SYSTEM:
     * - Origin (0, 0, 0) is user's position
     * - X-axis: East-West (positive = East)
     * - Y-axis: Vertical (positive = Up)
     * - Z-axis: North-South (positive = South, into screen)
     * 
     * Three.js uses right-handed coordinate system:
     * - Camera looks down negative Z-axis by default
     * - We adjust bearing to match Three.js conventions
     * 
     * @param {number} bearing - Bearing in degrees (0-360)
     * @param {number} distance - Distance in meters
     * @param {number} baseHeight - Base Y position (default: 0)
     * @returns {Object} {x, y, z} coordinates for Three.js scene
     */
    bearingDistanceToARCoordinates(bearing, distance, baseHeight = 0) {
        const bearingRad = this.toRadians(bearing);
        
        const scale = distance / 100;
        
        const x = Math.sin(bearingRad) * scale;
        const z = -Math.cos(bearingRad) * scale;
        const y = baseHeight;

        return { x, y, z };
    }

    /**
     * Calculate relative position of property from user
     * Returns both distance and bearing for AR placement
     * 
     * @param {Object} userLocation - {latitude, longitude}
     * @param {Object} propertyLocation - {latitude, longitude}
     * @returns {Object} {distance, bearing, arCoordinates}
     */
    calculateRelativePosition(userLocation, propertyLocation) {
        const distance = this.calculateDistance(
            userLocation.latitude,
            userLocation.longitude,
            propertyLocation.latitude,
            propertyLocation.longitude
        );

        const bearing = this.calculateBearing(
            userLocation.latitude,
            userLocation.longitude,
            propertyLocation.latitude,
            propertyLocation.longitude
        );

        const arCoordinates = this.bearingDistanceToARCoordinates(bearing, distance);

        return {
            distance,
            bearing,
            arCoordinates
        };
    }

    /**
     * Format distance for display
     * 
     * @param {number} meters - Distance in meters
     * @returns {string} Formatted distance string
     */
    formatDistance(meters) {
        if (meters < 1000) {
            return `${Math.round(meters)}m`;
        } else {
            return `${(meters / 1000).toFixed(1)}km`;
        }
    }

    /**
     * Get cardinal direction from bearing
     * 
     * @param {number} bearing - Bearing in degrees
     * @returns {string} Cardinal direction (N, NE, E, SE, S, SW, W, NW)
     */
    getCardinalDirection(bearing) {
        const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
        const index = Math.round(bearing / 45) % 8;
        return directions[index];
    }

    /**
     * Check if property is within visible range
     * 
     * @param {number} distance - Distance in meters
     * @param {number} maxRange - Maximum visible range in meters (default: 5000m)
     * @returns {boolean} True if within range
     */
    isWithinRange(distance, maxRange = 5000) {
        return distance <= maxRange;
    }

    /**
     * Calculate scale factor for AR pin based on distance
     * Closer objects appear larger, distant objects smaller
     * 
     * @param {number} distance - Distance in meters
     * @param {number} minScale - Minimum scale factor
     * @param {number} maxScale - Maximum scale factor
     * @returns {number} Scale factor
     */
    calculateScaleFactor(distance, minScale = 0.3, maxScale = 1.5) {
        const normalizedDistance = Math.min(distance / 1000, 5);
        
        const scale = maxScale - (normalizedDistance / 5) * (maxScale - minScale);
        
        return Math.max(minScale, Math.min(maxScale, scale));
    }
}
