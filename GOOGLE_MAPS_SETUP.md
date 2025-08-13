# 🗺️ Google Maps API Setup Guide

This guide will help you set up Google Maps API for the Emergency Map functionality in your React Native Expo app.

## 📋 Prerequisites

- Google Cloud Platform account
- Expo CLI installed
- React Native development environment

## 🔑 Step 1: Get Google Maps API Key

### 1.1 Create Google Cloud Project
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click "Create Project" or select existing project
3. Name your project (e.g., "SmartX Emergency App")
4. Click "Create"

### 1.2 Enable Required APIs
1. In the Google Cloud Console, go to "APIs & Services" > "Library"
2. Search for and enable these APIs:
   - **Maps SDK for Android**
   - **Maps SDK for iOS** 
   - **Places API** (optional, for enhanced location features)
   - **Geocoding API** (optional, for address lookup)

### 1.3 Create API Key
1. Go to "APIs & Services" > "Credentials"
2. Click "Create Credentials" > "API Key"
3. Copy the generated API key
4. Click "Restrict Key" for security

### 1.4 Configure API Key Restrictions
**For Android:**
1. Select "Android apps"
2. Add package name: `host.exp.exponent` (for Expo Go)
3. Add your app's package name when you build standalone
4. Add SHA-1 certificate fingerprint

**For iOS:**
1. Select "iOS apps"
2. Add bundle identifier: `host.exp.Exponent` (for Expo Go)
3. Add your app's bundle ID when you build standalone

## ⚙️ Step 2: Configure Your App

### 2.1 Update app.json
Replace `YOUR_GOOGLE_MAPS_API_KEY_HERE` in your `app.json` with your actual API key:

```json
{
  "expo": {
    "android": {
      "config": {
        "googleMaps": {
          "apiKey": "REDACTED"
        }
      }
    },
    "ios": {
      "config": {
        "googleMapsApiKey": "REDACTED"
      }
    }
  }
}
```

### 2.2 Environment Variables (Recommended)
For security, use environment variables:

1. Create `.env` file in your project root:
```env
GOOGLE_MAPS_API_KEY=REDACTED
```

2. Update app.json to use environment variable:
```json
{
  "expo": {
    "android": {
      "config": {
        "googleMaps": {
          "apiKey": "${GOOGLE_MAPS_API_KEY}"
        }
      }
    }
  }
}
```

## 🔧 Step 3: Install Dependencies

Make sure you have the required packages:

```bash
npx expo install expo-location react-native-maps
```

## 🏗️ Step 4: Build and Test

### 4.1 Development Build
```bash
# For development build
npx expo run:android
npx expo run:ios
```

### 4.2 Expo Go Testing
Note: Google Maps may not work perfectly in Expo Go due to API key restrictions. For full functionality, create a development build.

## 🛠️ Troubleshooting

### Common Issues:

**1. Map shows gray screen:**
- Check API key is correct
- Ensure Maps SDK is enabled
- Verify API key restrictions

**2. "Authorization failure" error:**
- Check package name/bundle ID in restrictions
- Verify SHA-1 fingerprint for Android

**3. Map loads but no markers:**
- Check location permissions
- Verify data is loading correctly

### Debug Steps:
1. Check console for error messages
2. Verify API key in Google Cloud Console
3. Test with unrestricted API key temporarily
4. Check billing is enabled on Google Cloud

## 💰 Pricing Information

Google Maps API has usage-based pricing:
- **Maps SDK**: $7 per 1,000 requests
- **Places API**: $17 per 1,000 requests
- **Free tier**: $200 credit per month

Monitor usage in Google Cloud Console to avoid unexpected charges.

## 🔒 Security Best Practices

1. **Restrict API Keys**: Always restrict by app and API
2. **Use Environment Variables**: Never commit API keys to version control
3. **Monitor Usage**: Set up billing alerts
4. **Rotate Keys**: Regularly rotate API keys

## 📱 Testing Checklist

- [ ] Map loads correctly
- [ ] User location shows (with permission)
- [ ] Emergency markers display
- [ ] Map controls work (zoom, pan)
- [ ] Different map types work
- [ ] No console errors

## 🆘 Need Help?

If you're still having issues:
1. Check the [React Native Maps documentation](https://github.com/react-native-maps/react-native-maps)
2. Review [Expo Location documentation](https://docs.expo.dev/versions/latest/sdk/location/)
3. Check Google Maps API quotas and billing

## 🎯 Quick Test

After setup, the Emergency Map should:
✅ Display a map centered on your region
✅ Show your current location (blue dot)
✅ Display emergency markers with animations
✅ Allow zooming and panning
✅ Show emergency details when markers are tapped

If any of these don't work, review the steps above or check the troubleshooting section.
