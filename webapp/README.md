# RentAR Web Application

A beautiful, modern web application for property rental with AR viewing capabilities.

## Features

### 🎨 Beautiful UI
- Modern gradient design with smooth animations
- Responsive layout for all devices
- Professional color scheme and typography
- Intuitive navigation and user experience

### 🔐 Authentication System
- **User Login**: Browse properties, save favorites, apply for rentals
- **Admin Login**: Manage properties, users, and applications
- Demo credentials provided for testing

### 🏠 Property Management
- Browse featured properties with filters
- Search by location, type, and price range
- View property details with images and amenities
- Google Maps integration for location viewing

### 🎯 AR Integration
- Launch AR view button throughout the app
- Seamless transition to AR experience
- View properties in augmented reality

### 📊 Dashboards
- **User Dashboard**: View saved properties, applications, and activity
- **Admin Dashboard**: Manage properties, view analytics, track users

## Demo Credentials

### User Account
- **Email**: user@rentar.com
- **Password**: password123

### Admin Account
- **Email**: admin@rentar.com
- **Password**: admin123

## Setup Instructions

### 1. Google Maps API Key

To enable map functionality:

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable **Maps JavaScript API**
4. Create credentials (API Key)
5. Copy your API key
6. Open `webapp/index.html`
7. Replace `YOUR_GOOGLE_MAPS_API_KEY` with your actual API key:
   ```html
   <script src="https://maps.googleapis.com/maps/api/js?key=YOUR_API_KEY&callback=initMap"></script>
   ```

### 2. Start the Server

From the project root directory:

```bash
cd AR_project
npm start
```

Server will start on `http://localhost:8080`

### 3. Access the Web App

Open your browser and navigate to:
```
http://localhost:8080/webapp/index.html
```

Or on mobile (same WiFi network):
```
http://YOUR_IP_ADDRESS:8080/webapp/index.html
```

## File Structure

```
webapp/
├── index.html              # Landing page
├── login.html              # Login page
├── user-dashboard.html     # User dashboard
├── admin-dashboard.html    # Admin dashboard
├── ar-view.html           # AR launcher page
├── css/
│   ├── style.css          # Main styles
│   ├── auth.css           # Authentication styles
│   └── dashboard.css      # Dashboard styles
└── js/
    ├── main-app.js        # Main app logic
    ├── auth.js            # Authentication logic
    ├── dashboard.js       # User dashboard logic
    └── admin-dashboard.js # Admin dashboard logic
```

## Features Breakdown

### Landing Page (`index.html`)
- Hero section with call-to-action
- Feature highlights
- Property listings with search/filter
- Google Maps integration
- Contact information

### Authentication (`login.html`)
- User/Admin account type selector
- Email/password login
- Social login buttons (demo)
- Remember me functionality
- Demo credentials display

### User Dashboard
- Quick stats (saved properties, applications, views)
- Quick action buttons
- Recently viewed properties
- Saved properties list
- AR view launcher

### Admin Dashboard
- Platform statistics with trends
- User and property analytics
- Recent activity feed
- Property management table
- Chart visualizations (placeholder)

## Technology Stack

- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **Styling**: Custom CSS with CSS Variables
- **Icons**: Font Awesome 6.4.0
- **Maps**: Google Maps JavaScript API
- **AR**: Three.js (integrated via parent project)
- **Storage**: LocalStorage/SessionStorage for auth

## Customization

### Colors
Edit CSS variables in any CSS file:
```css
:root {
    --primary: #667eea;
    --secondary: #764ba2;
    --success: #4ade80;
    --danger: #f87171;
    /* ... */
}
```

### Property Data
Edit mock data in `js/main-app.js`:
```javascript
const properties = [
    {
        id: 1,
        title: 'Your Property',
        location: 'Your Location',
        // ...
    }
];
```

## Integration with AR

The webapp seamlessly integrates with the AR experience:

1. Click "Launch AR View" button
2. Redirects to AR loading screen
3. Automatically opens AR camera view
4. View properties in augmented reality

## Browser Compatibility

- ✅ Chrome 90+
- ✅ Firefox 88+
- ✅ Safari 14+
- ✅ Edge 90+
- ✅ Mobile browsers (iOS Safari, Chrome Mobile)

## Future Enhancements

- Real backend API integration
- Payment gateway integration
- Real-time chat with property owners
- Advanced analytics dashboard
- Property comparison feature
- Virtual tours (360° images)
- Push notifications
- Email verification
- Password reset functionality

## Support

For issues or questions, contact: info@rentar.com

## License

This is a B.Tech CSE Major Project - Educational Use Only

---

**Developed with ❤️ for RentAR - B.Tech Final Year Project**
