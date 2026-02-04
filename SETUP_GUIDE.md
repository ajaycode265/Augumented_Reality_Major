# RentAR - Setup & Deployment Guide

## 📋 Prerequisites

### Required
- **Node.js**: v14.0.0 or higher
- **Modern Browser**: Chrome 90+, Safari 14+, Firefox 88+
- **Mobile Device**: iOS 13+ or Android 8+
- **HTTPS**: Required for camera and GPS access

### Optional
- **Google Maps API Key**: For map view functionality
- **SSL Certificate**: For local HTTPS testing

---

## 🚀 Quick Start

### 1. Install Dependencies

```bash
cd AR_project
npm install
```

This installs:
- `three@0.128.0` - 3D rendering library
- `http-server` - Local development server

---

### 2. Start Development Server

#### Option A: HTTP (Limited Functionality)
```bash
npm start
```
Access at: `http://localhost:8080`

**Note**: Camera and GPS may not work over HTTP on some browsers.

#### Option B: HTTPS (Recommended)

**Generate Self-Signed Certificate:**
```bash
# Using OpenSSL
openssl req -newkey rsa:2048 -new -nodes -x509 -days 365 -keyout key.pem -out cert.pem
```

**Start HTTPS Server:**
```bash
npm run start-https
```
Access at: `https://localhost:8443`

**Accept Certificate Warning:**
- Chrome: Click "Advanced" → "Proceed to localhost"
- Safari: Click "Show Details" → "visit this website"

---

### 3. Access on Mobile Device

#### Find Your Local IP:

**Windows:**
```bash
ipconfig
# Look for "IPv4 Address"
```

**Mac/Linux:**
```bash
ifconfig
# Look for "inet" under your network interface
```

#### Access from Mobile:
```
https://YOUR_IP_ADDRESS:8443
```

Example: `https://192.168.1.100:8443`

**Important**: Ensure mobile device is on the same WiFi network.

---

## 🔧 Configuration

### Google Maps API (Optional)

1. **Get API Key:**
   - Visit: https://console.cloud.google.com/
   - Enable "Maps JavaScript API"
   - Create credentials → API Key

2. **Add to Project:**
   
   Edit `index.html`:
   ```html
   <script src="https://maps.googleapis.com/maps/api/js?key=YOUR_ACTUAL_API_KEY&callback=initMap"></script>
   ```

3. **Restrict API Key (Recommended):**
   - Application restrictions: HTTP referrers
   - Add: `https://your-domain.com/*`

### API Configuration

Edit `js/layers/api.js`:

```javascript
constructor() {
    this.apiBaseUrl = 'https://api.rentar.com/v1'; // Your API endpoint
    this.useMockData = false; // Set to false for production
}
```

---

## 📱 Testing on Mobile

### iOS (Safari)

1. **Enable Location Services:**
   - Settings → Privacy → Location Services → Safari → While Using

2. **Enable Camera:**
   - Settings → Safari → Camera → Allow

3. **Enable Motion & Orientation:**
   - Settings → Safari → Motion & Orientation Access → On

4. **Access via HTTPS:**
   - Open Safari
   - Navigate to `https://YOUR_IP:8443`
   - Accept certificate warning

### Android (Chrome)

1. **Enable Location:**
   - Settings → Apps → Chrome → Permissions → Location → Allow

2. **Enable Camera:**
   - Settings → Apps → Chrome → Permissions → Camera → Allow

3. **Access via HTTPS:**
   - Open Chrome
   - Navigate to `https://YOUR_IP:8443`
   - Accept certificate warning

---

## 🐛 Troubleshooting

### Camera Not Working

**Symptoms**: Black screen or "Camera access denied"

**Solutions:**
1. Ensure HTTPS is enabled
2. Check browser permissions
3. Try different browser
4. Restart browser after granting permissions

**Check Permissions:**
```javascript
// Open browser console (F12)
navigator.mediaDevices.getUserMedia({ video: true })
    .then(() => console.log('Camera OK'))
    .catch(err => console.error('Camera Error:', err));
```

---

### GPS Not Acquiring

**Symptoms**: "Acquiring GPS..." stuck for >30 seconds

**Solutions:**
1. Move outdoors (GPS requires sky view)
2. Wait 1-2 minutes for initial lock
3. Check location permissions
4. Restart device location services

**Test GPS:**
```javascript
// Open browser console
navigator.geolocation.getCurrentPosition(
    pos => console.log('GPS OK:', pos.coords),
    err => console.error('GPS Error:', err)
);
```

---

### Compass Not Working

**Symptoms**: Pins don't rotate with device

**Solutions:**
1. Calibrate compass (move device in figure-8)
2. Move away from magnetic interference
3. Check device orientation permissions (iOS)

**Test Orientation:**
```javascript
// Open browser console
window.addEventListener('deviceorientation', e => {
    console.log('Alpha:', e.alpha, 'Beta:', e.beta, 'Gamma:', e.gamma);
});
```

---

### AR Pins Not Appearing

**Symptoms**: Camera works, but no pins visible

**Solutions:**
1. Wait for GPS lock (check top-left indicator)
2. Ensure properties are within 5km range
3. Check browser console for errors
4. Verify Three.js loaded correctly

**Debug:**
```javascript
// Check if properties loaded
console.log('Properties:', app.properties.length);

// Check AR renderer
console.log('Pins:', app.arRenderer.pins.size);
```

---

### Performance Issues

**Symptoms**: Laggy AR view, low FPS

**Solutions:**
1. Close other apps/tabs
2. Reduce number of visible pins (edit `maxRange` in geospatial.js)
3. Lower device screen resolution
4. Use newer device (requires WebGL support)

---

## 🌐 Deployment to Production

### Option 1: Static Hosting (Netlify, Vercel)

**Netlify:**
```bash
# Install Netlify CLI
npm install -g netlify-cli

# Deploy
netlify deploy --prod
```

**Vercel:**
```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel --prod
```

### Option 2: Traditional Web Server (Apache, Nginx)

**Nginx Configuration:**
```nginx
server {
    listen 443 ssl http2;
    server_name rentar.yourdomain.com;
    
    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;
    
    root /var/www/rentar;
    index index.html;
    
    location / {
        try_files $uri $uri/ /index.html;
    }
    
    # Enable CORS if needed
    add_header Access-Control-Allow-Origin *;
}
```

**Apache Configuration:**
```apache
<VirtualHost *:443>
    ServerName rentar.yourdomain.com
    DocumentRoot /var/www/rentar
    
    SSLEngine on
    SSLCertificateFile /path/to/cert.pem
    SSLCertificateKeyFile /path/to/key.pem
    
    <Directory /var/www/rentar>
        Options Indexes FollowSymLinks
        AllowOverride All
        Require all granted
    </Directory>
</VirtualHost>
```

### Option 3: Cloud Platforms

**AWS S3 + CloudFront:**
1. Upload files to S3 bucket
2. Enable static website hosting
3. Create CloudFront distribution with HTTPS
4. Point domain to CloudFront

**Google Cloud Storage:**
1. Create bucket with public access
2. Upload files
3. Enable website configuration
4. Use Cloud CDN for HTTPS

---

## 🔒 Security Checklist

### Before Production Deployment

- [ ] Replace mock data with real API
- [ ] Add user authentication
- [ ] Implement rate limiting
- [ ] Enable CORS properly
- [ ] Use environment variables for API keys
- [ ] Add CSP (Content Security Policy) headers
- [ ] Enable HTTPS only (no HTTP)
- [ ] Validate all user inputs
- [ ] Implement error logging
- [ ] Add analytics (optional)

### Environment Variables

Create `.env` file:
```
GOOGLE_MAPS_API_KEY=your_key_here
API_BASE_URL=https://api.rentar.com/v1
ENVIRONMENT=production
```

Update code to use:
```javascript
const apiKey = process.env.GOOGLE_MAPS_API_KEY;
```

---

## 📊 Monitoring & Analytics

### Browser Console Logging

**Enable Debug Mode:**

Edit `js/main.js`:
```javascript
const DEBUG = true;

if (DEBUG) {
    console.log('GPS Data:', gpsData);
    console.log('Properties:', properties);
}
```

### Performance Monitoring

```javascript
// Add to main.js
const stats = {
    fps: 0,
    renderTime: 0,
    pinCount: 0
};

// Track FPS
let lastTime = performance.now();
function updateStats() {
    const now = performance.now();
    stats.fps = 1000 / (now - lastTime);
    lastTime = now;
    console.log('FPS:', stats.fps.toFixed(1));
}
```

### Error Tracking

Consider integrating:
- **Sentry**: Error tracking
- **Google Analytics**: User behavior
- **LogRocket**: Session replay

---

## 🧪 Testing

### Manual Testing Checklist

- [ ] Camera initializes correctly
- [ ] GPS acquires location within 30s
- [ ] Compass rotates AR view smoothly
- [ ] Pins appear at correct positions
- [ ] Tap interaction works
- [ ] Info card displays correctly
- [ ] Navigate button opens maps
- [ ] Contact button shows owner info
- [ ] Map view toggles correctly
- [ ] Works on multiple devices

### Automated Testing (Future)

```javascript
// Example unit test (Jest)
import { GeospatialEngine } from './layers/geospatial.js';

test('calculates distance correctly', () => {
    const geo = new GeospatialEngine();
    const distance = geo.calculateDistance(
        12.9352, 77.6245,  // Koramangala
        12.9716, 77.6412   // Indiranagar
    );
    expect(distance).toBeGreaterThan(4000);
    expect(distance).toBeLessThan(5000);
});
```

---

## 📚 Additional Resources

### Documentation
- [Three.js Docs](https://threejs.org/docs/)
- [MDN Web APIs](https://developer.mozilla.org/en-US/docs/Web/API)
- [WebXR Device API](https://immersive-web.github.io/webxr/)

### Learning Resources
- [WebAR Tutorial](https://web.dev/ar/)
- [Geospatial Calculations](https://www.movable-type.co.uk/scripts/latlong.html)
- [Three.js Journey](https://threejs-journey.com/)

### Community
- [Three.js Forum](https://discourse.threejs.org/)
- [Stack Overflow - WebAR](https://stackoverflow.com/questions/tagged/webar)

---

## 🆘 Getting Help

### Common Issues

1. **"Cannot read property of undefined"**
   - Check if Three.js loaded: `console.log(THREE)`
   - Verify script order in HTML

2. **"getUserMedia is not defined"**
   - Must use HTTPS
   - Check browser compatibility

3. **"Geolocation permission denied"**
   - Check device settings
   - Try different browser

### Support Channels

- GitHub Issues: Report bugs
- Email: support@rentar.com
- Documentation: See README.md and ARCHITECTURE.md

---

## ✅ Pre-Launch Checklist

### Development
- [x] All layers implemented
- [x] Mock data working
- [x] UI responsive
- [x] Error handling in place

### Testing
- [ ] Tested on iOS Safari
- [ ] Tested on Android Chrome
- [ ] Tested on different screen sizes
- [ ] Tested in various locations (GPS accuracy)

### Deployment
- [ ] HTTPS configured
- [ ] API keys secured
- [ ] Error logging enabled
- [ ] Performance optimized
- [ ] Documentation complete

### Legal
- [ ] Privacy policy added
- [ ] Terms of service added
- [ ] GDPR compliance (if EU users)
- [ ] Camera/GPS usage disclosure

---

**Ready to launch? Follow the deployment steps above and test thoroughly on real devices!**
