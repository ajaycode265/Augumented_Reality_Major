/**
 * API & DATA LAYER
 * 
 * This module handles all data operations:
 * - Property data management
 * - Mock API for development
 * - Trust & verification scoring
 * - Availability confidence calculation
 * 
 * TRUST & VERIFICATION SYSTEM:
 * 
 * Confidence Score Algorithm (0-100):
 * - Base score: 50
 * - Owner verified: +30 points
 * - Recent update (<7 days): +20 points
 * - Recent update (<30 days): +10 points
 * - Has photos: +10 points
 * - Has complete info: +10 points
 * - Negative reviews: -20 points
 * 
 * This scoring system helps users identify reliable property listings
 * and reduces fraud in the rental market.
 * 
 * FUTURE SCOPE - BACKEND INTEGRATION:
 * - Replace mock data with REST API calls
 * - Implement real-time property availability updates via WebSocket
 * - Add user authentication and property owner verification
 * - Integrate with payment gateway for booking
 * - Add ML-based fraud detection
 * - Implement blockchain for ownership verification (optional)
 */

export class APIService {
    constructor() {
        this.mockProperties = this.generateMockProperties();
        this.apiBaseUrl = 'https://api.rentar.com/v1';
        this.useMockData = true;
    }

    /**
     * Generate mock property data for testing
     * In production, this would be replaced with API calls
     */
    generateMockProperties() {
        return [
            {
                id: 'prop_001',
                title: '2BHK Apartment in Koramangala',
                latitude: 12.9352,
                longitude: 77.6245,
                rent: 25000,
                currency: 'INR',
                type: 'apartment',
                bedrooms: 2,
                bathrooms: 2,
                area: 1200,
                amenities: ['WiFi', 'Parking', 'Gym', 'Security'],
                availability: 'available',
                ownerVerified: true,
                lastUpdated: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
                hasPhotos: true,
                hasCompleteInfo: true,
                negativeReviews: false,
                owner: {
                    name: 'Rajesh Kumar',
                    phone: '+91-9876543210',
                    email: 'rajesh@example.com'
                }
            },
            {
                id: 'prop_002',
                title: '3BHK Villa in Whitefield',
                latitude: 12.9698,
                longitude: 77.7500,
                rent: 45000,
                currency: 'INR',
                type: 'villa',
                bedrooms: 3,
                bathrooms: 3,
                area: 2000,
                amenities: ['WiFi', 'Parking', 'Garden', 'Security', 'Pool'],
                availability: 'available',
                ownerVerified: true,
                lastUpdated: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
                hasPhotos: true,
                hasCompleteInfo: true,
                negativeReviews: false,
                owner: {
                    name: 'Priya Sharma',
                    phone: '+91-9876543211',
                    email: 'priya@example.com'
                }
            },
            {
                id: 'prop_003',
                title: '1BHK Studio in Indiranagar',
                latitude: 12.9716,
                longitude: 77.6412,
                rent: 18000,
                currency: 'INR',
                type: 'studio',
                bedrooms: 1,
                bathrooms: 1,
                area: 600,
                amenities: ['WiFi', 'Parking', 'Security'],
                availability: 'available',
                ownerVerified: false,
                lastUpdated: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
                hasPhotos: true,
                hasCompleteInfo: false,
                negativeReviews: false,
                owner: {
                    name: 'Amit Patel',
                    phone: '+91-9876543212',
                    email: 'amit@example.com'
                }
            },
            {
                id: 'prop_004',
                title: '2BHK Apartment in HSR Layout',
                latitude: 12.9121,
                longitude: 77.6446,
                rent: 28000,
                currency: 'INR',
                type: 'apartment',
                bedrooms: 2,
                bathrooms: 2,
                area: 1100,
                amenities: ['WiFi', 'Parking', 'Gym', 'Security', 'Club House'],
                availability: 'occupied',
                ownerVerified: true,
                lastUpdated: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
                hasPhotos: true,
                hasCompleteInfo: true,
                negativeReviews: false,
                owner: {
                    name: 'Sneha Reddy',
                    phone: '+91-9876543213',
                    email: 'sneha@example.com'
                }
            },
            {
                id: 'prop_005',
                title: '3BHK Penthouse in MG Road',
                latitude: 12.9756,
                longitude: 77.6069,
                rent: 65000,
                currency: 'INR',
                type: 'penthouse',
                bedrooms: 3,
                bathrooms: 3,
                area: 2500,
                amenities: ['WiFi', 'Parking', 'Gym', 'Security', 'Terrace', 'Premium'],
                availability: 'available',
                ownerVerified: true,
                lastUpdated: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
                hasPhotos: true,
                hasCompleteInfo: true,
                negativeReviews: false,
                owner: {
                    name: 'Vikram Singh',
                    phone: '+91-9876543214',
                    email: 'vikram@example.com'
                }
            },
            {
                id: 'prop_006',
                title: '1BHK Flat in Jayanagar',
                latitude: 12.9250,
                longitude: 77.5838,
                rent: 15000,
                currency: 'INR',
                type: 'apartment',
                bedrooms: 1,
                bathrooms: 1,
                area: 650,
                amenities: ['Parking', 'Security'],
                availability: 'available',
                ownerVerified: false,
                lastUpdated: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000),
                hasPhotos: false,
                hasCompleteInfo: false,
                negativeReviews: true,
                owner: {
                    name: 'Unknown',
                    phone: '+91-9876543215',
                    email: 'contact@example.com'
                }
            }
        ];
    }

    /**
     * Fetch properties near a given location
     * 
     * @param {number} latitude - User's latitude
     * @param {number} longitude - User's longitude
     * @param {number} radius - Search radius in meters (default: 5000m)
     * @returns {Promise<Array>} Array of properties
     */
    async fetchNearbyProperties(latitude, longitude, radius = 5000) {
        if (this.useMockData) {
            await this.simulateNetworkDelay(500);
            return this.mockProperties.map(property => ({
                ...property,
                confidenceScore: this.calculateConfidenceScore(property)
            }));
        }

        try {
            const response = await fetch(
                `${this.apiBaseUrl}/properties/nearby?lat=${latitude}&lon=${longitude}&radius=${radius}`
            );
            
            if (!response.ok) {
                throw new Error('Failed to fetch properties');
            }

            const data = await response.json();
            return data.properties.map(property => ({
                ...property,
                confidenceScore: this.calculateConfidenceScore(property)
            }));
        } catch (error) {
            console.error('API Error:', error);
            return [];
        }
    }

    /**
     * Calculate confidence score for a property
     * 
     * SCORING ALGORITHM:
     * Base: 50 points
     * + Owner verified: 30 points
     * + Recent update (<7 days): 20 points
     * + Recent update (<30 days): 10 points
     * + Has photos: 10 points
     * + Complete info: 10 points
     * - Negative reviews: -20 points
     * 
     * @param {Object} property - Property object
     * @returns {number} Confidence score (0-100)
     */
    calculateConfidenceScore(property) {
        let score = 50;

        if (property.ownerVerified) {
            score += 30;
        }

        const daysSinceUpdate = this.getDaysSinceUpdate(property.lastUpdated);
        if (daysSinceUpdate < 7) {
            score += 20;
        } else if (daysSinceUpdate < 30) {
            score += 10;
        }

        if (property.hasPhotos) {
            score += 10;
        }

        if (property.hasCompleteInfo) {
            score += 10;
        }

        if (property.negativeReviews) {
            score -= 20;
        }

        return Math.max(0, Math.min(100, score));
    }

    /**
     * Get days since last update
     */
    getDaysSinceUpdate(lastUpdated) {
        const now = new Date();
        const updated = new Date(lastUpdated);
        const diffTime = Math.abs(now - updated);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return diffDays;
    }

    /**
     * Get property by ID
     */
    async getPropertyById(id) {
        if (this.useMockData) {
            await this.simulateNetworkDelay(200);
            const property = this.mockProperties.find(p => p.id === id);
            if (property) {
                return {
                    ...property,
                    confidenceScore: this.calculateConfidenceScore(property)
                };
            }
            return null;
        }

        try {
            const response = await fetch(`${this.apiBaseUrl}/properties/${id}`);
            if (!response.ok) {
                throw new Error('Property not found');
            }
            const property = await response.json();
            return {
                ...property,
                confidenceScore: this.calculateConfidenceScore(property)
            };
        } catch (error) {
            console.error('API Error:', error);
            return null;
        }
    }

    /**
     * Update property availability
     * (Future scope - requires authentication)
     */
    async updatePropertyAvailability(propertyId, availability) {
        if (this.useMockData) {
            await this.simulateNetworkDelay(300);
            const property = this.mockProperties.find(p => p.id === propertyId);
            if (property) {
                property.availability = availability;
                property.lastUpdated = new Date();
                return { success: true };
            }
            return { success: false, error: 'Property not found' };
        }

        try {
            const response = await fetch(`${this.apiBaseUrl}/properties/${propertyId}/availability`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ availability })
            });

            if (!response.ok) {
                throw new Error('Failed to update availability');
            }

            return { success: true };
        } catch (error) {
            console.error('API Error:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Contact property owner
     * (Future scope - requires authentication and messaging system)
     */
    async contactOwner(propertyId, message) {
        if (this.useMockData) {
            await this.simulateNetworkDelay(400);
            console.log(`Contact request for property ${propertyId}: ${message}`);
            return { success: true, message: 'Contact request sent' };
        }

        try {
            const response = await fetch(`${this.apiBaseUrl}/properties/${propertyId}/contact`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ message })
            });

            if (!response.ok) {
                throw new Error('Failed to send contact request');
            }

            return { success: true, message: 'Contact request sent' };
        } catch (error) {
            console.error('API Error:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Simulate network delay for mock data
     */
    simulateNetworkDelay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Toggle between mock and real API
     */
    setUseMockData(useMock) {
        this.useMockData = useMock;
    }

    /**
     * Format rent for display
     */
    formatRent(rent, currency = 'INR') {
        if (currency === 'INR') {
            return `₹${rent.toLocaleString('en-IN')}/month`;
        }
        return `${currency} ${rent.toLocaleString()}/month`;
    }
}
