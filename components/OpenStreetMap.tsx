import React, { useRef, useEffect } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { WebView } from 'react-native-webview';

type Marker = {
  latitude: number;
  longitude: number;
  title?: string;
  description?: string;
};

type RoutePoint = {
  latitude: number;
  longitude: number;
};

type Props = {
  latitude: number;
  longitude: number;
  zoom?: number;
  markers?: Marker[];
  routePath?: RoutePoint[];
  onMarkerPress?: (marker: Marker) => void;
  style?: ViewStyle;
};

export default function OpenStreetMap({
  latitude,
  longitude,
  zoom = 14,
  markers = [],
  routePath = [],
  onMarkerPress,
  style,
}: Props) {
  const webViewRef = useRef<WebView>(null);

  const generateMapHTML = () => {
    const markersJS = (markers || [])
      .map((marker, index) => {
        return `
          var m${index} = L.marker([${marker.latitude}, ${marker.longitude}]).addTo(map)
            .bindPopup('<b>${marker.title || ''}</b><br>${marker.description || ''}');
          m${index}.on('click', function() {
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'markerPress',
              marker: ${JSON.stringify(marker)},
              index: ${index}
            }));
          });
        `;
      })
      .join('\n');

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>OpenStreetMap</title>
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <style>
          body { margin: 0; padding: 0; }
          #map { height: 100vh; width: 100vw; }
        </style>
      </head>
      <body>
        <div id="map"></div>
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <script>
          var map = L.map('map').setView([${latitude}, ${longitude}], ${zoom});
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors'
          }).addTo(map);

          ${markersJS}

          var routeCoords = ${JSON.stringify(routePath.map(p => [p.latitude, p.longitude]))};
          if (routeCoords.length > 0) {
            var polyline = L.polyline(routeCoords, {color: 'green', weight: 5}).addTo(map);
            map.fitBounds(polyline.getBounds());

            // Add start (nav) and destination icons safely
            var startCoord = routeCoords[0];
            var endCoord = routeCoords[routeCoords.length - 1];

            var startIcon = L.divIcon({
              className: 'start-nav-icon',
              html: '<div style="position:relative;width:40px;height:40px;">\
                       <svg width="40" height="40" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg" style="position:absolute;left:0;top:0;">\
                         <path d="M20 6 L27 24 L20 19 L13 24 Z" fill="#FFFFFF" stroke="#1D4ED8" stroke-width="1.5"/>\
                       </svg>\
                     </div>',
              iconSize: [40, 40],
              iconAnchor: [20, 20]
            });

            var destIcon = L.divIcon({
              className: 'dest-pin-icon',
              html: '<div style="width:36px;height:36px;">\
                       <svg width="36" height="36" viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg">\
                         <path d="M18 2 C11 2 6 7 6 13 C6 22 18 34 18 34 C18 34 30 22 30 13 C30 7 25 2 18 2 Z" fill="#DC2626" stroke="#FFFFFF" stroke-width="2"/>\
                         <circle cx="18" cy="13" r="5" fill="#FFFFFF"/>\
                       </svg>\
                     </div>',
              iconSize: [36, 36],
              iconAnchor: [18, 32]
            });

            L.marker(startCoord, { icon: startIcon, zIndexOffset: 1500 }).addTo(map);
            L.marker(endCoord, { icon: destIcon, zIndexOffset: 1500 }).addTo(map);
          }

          window.updateMapCenter = function(lat, lng, zoomLevel) {
            map.setView([lat, lng], zoomLevel || ${zoom});
          };

          window.updateMarkers = function(newMarkers) {
            map.eachLayer(function(layer) {
              if (layer instanceof L.Marker) {
                map.removeLayer(layer);
              }
            });
            newMarkers.forEach(function(marker, index) {
              var m = L.marker([marker.latitude, marker.longitude]).addTo(map)
                .bindPopup('<b>' + (marker.title || '') + '</b><br>' + (marker.description || ''));
              m.on('click', function() {
                window.ReactNativeWebView.postMessage(JSON.stringify({
                  type: 'markerPress',
                  marker: marker,
                  index: index
                }));
              });
            });
          };

          window.updateRoutePath = function(newRoutePath) {
            map.eachLayer(function(layer) {
              if (layer instanceof L.Polyline) {
                map.removeLayer(layer);
              }
              if (layer instanceof L.Marker && layer.options && layer.options.icon && layer.options.icon.options) {
                var cls = layer.options.icon.options.className;
                if (cls === 'start-nav-icon' || cls === 'dest-pin-icon') {
                  map.removeLayer(layer);
                }
              }
            });
            if (newRoutePath && newRoutePath.length > 0) {
              var coords = newRoutePath.map(function(p) { return [p.latitude, p.longitude]; });
              var polyline = L.polyline(coords, {color: 'green', weight: 5}).addTo(map);
              map.fitBounds(polyline.getBounds());

              // Re-add start/destination icons
              var startCoord = coords[0];
              var endCoord = coords[coords.length - 1];

              var startIcon = L.divIcon({
                className: 'start-nav-icon',
                html: '<div style="position:relative;width:40px;height:40px;">\
                         <svg width="40" height="40" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg" style="position:absolute;left:0;top:0;">\
                           <path d="M20 6 L27 24 L20 19 L13 24 Z" fill="#FFFFFF" stroke="#1D4ED8" stroke-width="1.5"/>\
                         </svg>\
                       </div>',
                iconSize: [40, 40],
                iconAnchor: [20, 20]
              });

              var destIcon = L.divIcon({
                className: 'dest-pin-icon',
                html: '<div style="width:36px;height:36px;">\
                         <svg width="36" height="36" viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg">\
                           <path d="M18 2 C11 2 6 7 6 13 C6 22 18 34 18 34 C18 34 30 22 30 13 C30 7 25 2 18 2 Z" fill="#DC2626" stroke="#FFFFFF" stroke-width="2"/>\
                           <circle cx="18" cy="13" r="5" fill="#FFFFFF"/>\
                         </svg>\
                       </div>',
                iconSize: [36, 36],
                iconAnchor: [18, 32]
              });

              L.marker(startCoord, { icon: startIcon, zIndexOffset: 1500 }).addTo(map);
              L.marker(endCoord, { icon: destIcon, zIndexOffset: 1500 }).addTo(map);
            }
          };
        </script>
      </body>
      </html>
    `;
  };

  useEffect(() => {
    if (webViewRef.current) {
      webViewRef.current.postMessage(JSON.stringify({
        type: 'updateCenter',
        latitude,
        longitude,
        zoom,
      }));
    }
  }, [latitude, longitude, zoom]);

  useEffect(() => {
    if (webViewRef.current) {
      webViewRef.current.postMessage(JSON.stringify({
        type: 'updateMarkers',
        markers,
      }));
    }
  }, [markers]);

  useEffect(() => {
    if (webViewRef.current) {
      webViewRef.current.postMessage(JSON.stringify({
        type: 'updateRoutePath',
        routePath,
      }));
    }
  }, [routePath]);

  const handleMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'markerPress' && onMarkerPress) {
        onMarkerPress(data.marker);
      }
    } catch (error) {
      console.error('Error parsing WebView message:', error);
    }
  };

  const injectedJavaScript = `
    window.addEventListener('message', function(event) {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'updateCenter') {
          window.updateMapCenter(data.latitude, data.longitude, data.zoom);
        } else if (data.type === 'updateMarkers') {
          window.updateMarkers(data.markers);
        } else if (data.type === 'updateRoutePath') {
          window.updateRoutePath(data.routePath);
        }
      } catch (e) {}
    });
    true;
  `;

  return (
    <View style={[styles.container, style]}>
      <WebView
        ref={webViewRef}
        source={{ html: generateMapHTML() }}
        style={styles.webview}
        onMessage={handleMessage}
        injectedJavaScript={injectedJavaScript}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        startInLoadingState={true}
        scalesPageToFit={true}
        scrollEnabled={false}
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  webview: {
    flex: 1,
  },
});
