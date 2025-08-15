# LinkedIn Cookie Extension

A Chrome extension for capturing and managing LinkedIn cookies and tokens with secure pairing mechanism.

## Features

- **Secure Pairing**: Connect extension with your dashboard account
- **Token Extraction**: Extract LinkedIn cookies, localStorage, and sessionStorage
- **Auto-Detection**: Automatically detect LinkedIn pages and extract tokens
- **Backend Integration**: Send tokens to your dashboard backend
- **Local Storage**: Store captured data securely in extension storage
- **Status Monitoring**: Real-time status of LinkedIn connection and pairing
- **Data Management**: Clear stored data when needed

## Installation

1. **Clone or download** this extension folder
2. **Open Chrome** and navigate to `chrome://extensions/`
3. **Enable Developer mode** (toggle in top right)
4. **Click "Load unpacked"** and select this extension folder
5. **Pin the extension** to your toolbar for easy access

## Pairing Process

### Step 1: Dashboard Login

1. Log in to your prospect-panel dashboard
2. Navigate to the Profile page
3. Click "Connect Extension" button

### Step 2: Extension Pairing

1. A new window will open with the extension pairing page
2. The extension will validate your authentication token
3. Upon successful validation, the extension will be paired with your account
4. You'll see a success message confirming the pairing

### Step 3: LinkedIn Token Extraction

1. Navigate to any LinkedIn page (linkedin.com)
2. The extension will automatically detect the page
3. Tokens will be extracted and sent to your backend
4. You'll receive notifications when tokens are captured

## Usage

### Manual Token Extraction

1. **Navigate to LinkedIn**: Go to any LinkedIn page (linkedin.com)
2. **Open the extension**: Click the extension icon in your toolbar
3. **Check status**: The extension will show pairing and LinkedIn status
4. **Capture tokens**: Click "Capture Cookies" to manually extract tokens
5. **View information**: See details about captured tokens
6. **Clear data**: Use "Clear Data" to remove stored information

### Automatic Token Extraction

- Once paired, the extension automatically extracts tokens when you visit LinkedIn
- Tokens are sent to your backend in real-time
- You'll receive browser notifications when tokens are captured

## File Structure

```
linkedin-cookie-extension/
├── manifest.json              # Extension configuration
├── popup.html                 # Extension popup interface
├── popup.js                   # Popup functionality
├── background.js              # Background service worker
├── content.js                 # Content script for LinkedIn pages
├── linkedinTokenExtractor.js  # Token extraction script
├── pair.html                  # Pairing interface
├── pair.js                    # Pairing logic
├── style.css                  # Extension styling
├── icons/                     # Extension icons
│   ├── icon16.png
│   ├── icon32.png
│   ├── icon48.png
│   └── icon128.png
└── README.md                  # This file
```

## API Integration

### Backend Endpoints Required

#### Token Verification

```http
POST /api/auth/verify-token
Content-Type: application/json

{
  "token": "jwt_token",
  "userId": "user_id"
}
```

#### Token Storage

```http
POST /api/users/linkedin-tokens
Content-Type: application/json

{
  "userId": "user_id",
  "tokens": {
    "cookies": {...},
    "localStorage": {...},
    "sessionStorage": {...},
    "linkedinData": {...},
    "networkData": {...},
    "meta": {...}
  },
  "extractedAt": "2024-01-01T00:00:00.000Z"
}
```

### Token Data Structure

```javascript
{
  "cookies": {
    "li_at": "access_token_value",
    "JSESSIONID": "session_id",
    "bcookie": "browser_cookie",
    // ... other LinkedIn cookies
  },
  "localStorage": {
    "li_at": "access_token_value",
    // ... other localStorage items
  },
  "sessionStorage": {
    // ... sessionStorage items
  },
  "linkedinData": {
    "csrfToken": "csrf_token",
    "userInfo": {...},
    "profileData": {...}
  },
  "networkData": {
    "requests": [...],
    "headers": {...}
  },
  "meta": {
    "url": "https://linkedin.com/...",
    "timestamp": "2024-01-01T00:00:00.000Z",
    "userAgent": "..."
  }
}
```

## Development

### Prerequisites

- Google Chrome browser
- Basic knowledge of HTML, CSS, and JavaScript
- Backend server running on localhost:5000

### Local Development

1. Make changes to the extension files
2. Go to `chrome://extensions/`
3. Click the refresh icon on the extension
4. Test your changes

### Key Files to Modify

- `popup.html` - User interface
- `popup.js` - Extension logic
- `background.js` - Background processes
- `content.js` - LinkedIn page interaction
- `linkedinTokenExtractor.js` - Token extraction
- `pair.html` & `pair.js` - Pairing mechanism
- `style.css` - Visual styling
- `manifest.json` - Extension configuration

## Permissions

This extension requires the following permissions:

- `activeTab` - Access to the current tab
- `storage` - Store data locally
- `cookies` - Access to browser cookies
- `tabs` - Monitor tab updates
- `scripting` - Inject scripts into pages
- `https://*.linkedin.com/*` - Access to LinkedIn domains
- `http://localhost:5000/*` - Access to backend API

## Security

- **Secure Pairing**: Uses JWT tokens for authentication
- **Token Validation**: Backend verifies pairing tokens
- **Local Storage**: Sensitive data stored locally
- **HTTPS Only**: All API calls use secure connections
- **Token Encryption**: Tokens encrypted server-side
- **Clear Data**: Complete data removal functionality

## Troubleshooting

### Extension not pairing?

1. Check if you're logged into the dashboard
2. Ensure the backend server is running
3. Check browser console for errors
4. Verify the extension ID in the pairing URL

### No tokens extracted?

1. Make sure you're logged into LinkedIn
2. Check if the extension is paired
3. Try refreshing the LinkedIn page
4. Check browser console for errors

### Backend connection issues?

1. Verify backend is running on localhost:5000
2. Check CORS configuration
3. Ensure API endpoints are available
4. Check network connectivity

### Extension not working?

1. Check if you're on a LinkedIn page
2. Ensure you're logged into LinkedIn
3. Try refreshing the extension
4. Check Chrome's developer console for errors

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is open source and available under the [MIT License](LICENSE).

## Support

For issues or questions:

1. Check the troubleshooting section
2. Review Chrome's extension documentation
3. Open an issue in the repository
