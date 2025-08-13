#!/usr/bin/env node

/**
 * Google Maps API Test Script
 * This script helps verify that Google Maps API is properly configured
 */

const fs = require('fs');
const path = require('path');

console.log('🗺️  Google Maps API Configuration Test\n');

// Check if app.json exists and has the API key
try {
  const appJsonPath = path.join(__dirname, 'app.json');
  const appJson = JSON.parse(fs.readFileSync(appJsonPath, 'utf8'));
  
  console.log('✅ app.json found');
  
  // Check Android configuration
  const androidApiKey = appJson.expo?.android?.config?.googleMaps?.apiKey;
  if (androidApiKey) {
    console.log('✅ Android Google Maps API key configured');
    console.log(`   Key: ${androidApiKey.substring(0, 10)}...`);
  } else {
    console.log('❌ Android Google Maps API key missing');
  }
  
  // Check iOS configuration
  const iosApiKey = appJson.expo?.ios?.config?.googleMapsApiKey;
  if (iosApiKey) {
    console.log('✅ iOS Google Maps API key configured');
    console.log(`   Key: ${iosApiKey.substring(0, 10)}...`);
  } else {
    console.log('❌ iOS Google Maps API key missing');
  }
  
  // Check location permissions
  const androidPermissions = appJson.expo?.android?.permissions || [];
  const hasLocationPermissions = androidPermissions.includes('ACCESS_FINE_LOCATION') && 
                                androidPermissions.includes('ACCESS_COARSE_LOCATION');
  
  if (hasLocationPermissions) {
    console.log('✅ Android location permissions configured');
  } else {
    console.log('❌ Android location permissions missing');
  }
  
  const iosLocationPermission = appJson.expo?.ios?.infoPlist?.NSLocationWhenInUseUsageDescription;
  if (iosLocationPermission) {
    console.log('✅ iOS location permissions configured');
  } else {
    console.log('❌ iOS location permissions missing');
  }
  
  // Check expo-location plugin
  const plugins = appJson.expo?.plugins || [];
  const hasLocationPlugin = plugins.some(plugin => 
    (Array.isArray(plugin) && plugin[0] === 'expo-location') ||
    plugin === 'expo-location'
  );
  
  if (hasLocationPlugin) {
    console.log('✅ expo-location plugin configured');
  } else {
    console.log('❌ expo-location plugin missing');
  }
  
} catch (error) {
  console.log('❌ Error reading app.json:', error.message);
}

// Check package.json for required dependencies
try {
  const packageJsonPath = path.join(__dirname, 'package.json');
  const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
  
  const requiredDeps = [
    'react-native-maps',
    'expo-location'
  ];
  
  console.log('\n📦 Dependencies:');
  requiredDeps.forEach(dep => {
    if (packageJson.dependencies?.[dep]) {
      console.log(`✅ ${dep}: ${packageJson.dependencies[dep]}`);
    } else {
      console.log(`❌ ${dep}: missing`);
    }
  });
  
} catch (error) {
  console.log('❌ Error reading package.json:', error.message);
}

console.log('\n🚀 Next Steps:');
console.log('1. Run: npx expo run:android (or npx expo run:ios)');
console.log('2. Check the Emergency tab');
console.log('3. Look for "Map Ready! 🗺️" alert');
console.log('4. Verify map loads with markers');

console.log('\n🔧 If map doesn\'t load:');
console.log('1. Check Google Cloud Console for API restrictions');
console.log('2. Ensure billing is enabled');
console.log('3. Check console for error messages');
console.log('4. Verify API key has Maps SDK enabled');

console.log('\n📱 Test completed!');
