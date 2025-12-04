import React, { useRef, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

interface Marker {
  latitude: number;
  longitude: number;
  title: string;
  description?: string;
  color?: string;
  id?: string;
  isHighlighted?: boolean;
  isAnimated?: boolean;
  incidentType?: string;
  imageUrl?: string;
  thumbnailUrl?: string;
}

interface OpenStreetMapProps {
  latitude: number;
  longitude: number;
  zoom?: number;
  markers?: Marker[];
  onMarkerPress?: (marker: Marker) => void;
  style?: any;
  routePath?: { latitude: number; longitude: number }[]; // New prop for route path
}

export default function OpenStreetMap({
  latitude,
  longitude,
  zoom = 13,
  markers = [],
  onMarkerPress,
  style,
  routePath = [] // Initialize routePath
}: OpenStreetMapProps) {
  const webViewRef = useRef<WebView>(null);

  // Generate HTML for the map
  const generateMapHTML = () => {
    const markersJS = markers.map((marker, index) => {
      const iconSize = marker.isAnimated ? 60 : marker.isHighlighted ? 50 : 40;
      const zIndex = marker.isAnimated ? 2000 : marker.isHighlighted ? 1000 : 100;

      // Create custom icon with user's image
      const customIcon = marker.imageUrl ? `
        var customIcon${index} = L.divIcon({
          className: 'custom-image-marker custom-image-marker-${index}',
          html: \`
            <div class="image-marker-container" style="
              width: ${iconSize}px;
              height: ${iconSize}px;
              position: relative;
              border-radius: 50%;
              overflow: hidden;
              border: 3px solid ${marker.color || '#EF4444'};
              box-shadow: 0 0 10px rgba(0,0,0,0.5);
              ${marker.isAnimated ? 'animation: image-marker-' + (marker.incidentType === 'accident' ? 'pulse' : 'bounce') + ' 2s infinite;' : ''}
            ">
              <img src="${marker.imageUrl}" style="
                width: 100%;
                height: 100%;
                object-fit: cover;
                border-radius: 50%;
              " onerror="this.style.display='none'; this.nextElementSibling.style.display='block';" />
              <div style="
                display: none;
                width: 100%;
                height: 100%;
                background: ${marker.color || '#EF4444'};
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                color: white;
                font-size: ${iconSize * 0.4}px;
              ">
                ${marker.incidentType === 'accident' ? '🚨' : '⚠️'}
              </div>
              <div class="marker-badge" style="
                position: absolute;
                bottom: -5px;
                right: -5px;
                width: 20px;
                height: 20px;
                background: ${marker.incidentType === 'accident' ? '#EF4444' : '#F97316'};
                border-radius: 50%;
                border: 2px solid white;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 10px;
                color: white;
              ">
                ${marker.incidentType === 'accident' ? '🚨' : '⚠️'}
              </div>
            </div>
          \`,
          iconSize: [${iconSize}, ${iconSize}],
          iconAnchor: [${iconSize/2}, ${iconSize/2}]
        });
      ` : `
        var customIcon${index} = L.divIcon({
          className: 'custom-default-marker',
          html: \`
            <div style="
              width: ${iconSize}px;
              height: ${iconSize}px;
              background: ${marker.color || '#EF4444'};
              border-radius: 50%;
              border: 3px solid white;
              display: flex;
              align-items: center;
              justify-content: center;
              color: white;
              font-size: ${iconSize * 0.4}px;
              box-shadow: 0 0 10px rgba(0,0,0,0.5);
              ${marker.isAnimated ? 'animation: default-marker-' + (marker.incidentType === 'accident' ? 'pulse' : 'bounce') + ' 2s infinite;' : ''}
            ">
              ${marker.incidentType === 'accident' ? '🚨' : '⚠️'}
            </div>
          \`,
          iconSize: [${iconSize}, ${iconSize}],
          iconAnchor: [${iconSize/2}, ${iconSize/2}]
        });
      `;

      // Create animated CSS for the marker
      const animationCSS = marker.isAnimated ? `
        <style>
          @keyframes image-marker-pulse {
            0%, 100% {
              transform: scale(1);
              filter: drop-shadow(0 0 8px ${marker.color || '#EF4444'});
            }
            50% {
              transform: scale(1.2);
              filter: drop-shadow(0 0 20px ${marker.color || '#EF4444'}) drop-shadow(0 0 30px ${marker.color || '#EF4444'});
            }
          }
          @keyframes image-marker-bounce {
            0%, 20%, 50%, 80%, 100% {
              transform: translateY(0) scale(1);
              filter: drop-shadow(0 0 8px ${marker.color || '#F97316'});
            }
            40% {
              transform: translateY(-10px) scale(1.15);
              filter: drop-shadow(0 0 20px ${marker.color || '#F97316'}) drop-shadow(0 0 30px ${marker.color || '#F97316'});
            }
            60% {
              transform: translateY(-5px) scale(1.08);
              filter: drop-shadow(0 0 12px ${marker.color || '#F97316'});
            }
          }
          @keyframes default-marker-pulse {
            0%, 100% {
              transform: scale(1);
              filter: drop-shadow(0 0 8px ${marker.color || '#EF4444'});
            }
            50% {
              transform: scale(1.3);
              filter: drop-shadow(0 0 20px ${marker.color || '#EF4444'}) drop-shadow(0 0 30px ${marker.color || '#EF4444'});
            }
          }
          @keyframes default-marker-bounce {
            0%, 20%, 50%, 80%, 100% {
              transform: translateY(0) scale(1);
              filter: drop-shadow(0 0 8px ${marker.color || '#F97316'});
            }
            40% {
              transform: translateY(-15px) scale(1.2);
              filter: drop-shadow(0 0 20px ${marker.color || '#F97316'}) drop-shadow(0 0 30px ${marker.color || '#F97316'});
            }
            60% {
              transform: translateY(-8px) scale(1.1);
              filter: drop-shadow(0 0 12px ${marker.color || '#F97316'});
            }
          }
        </style>
      ` : '';

      return `
        ${animationCSS}
        ${customIcon}
        var marker${index} = L.marker([${marker.latitude}, ${marker.longitude}], {
          icon: customIcon${index},
          zIndexOffset: ${zIndex}
        }).addTo(map);

        marker${index}.bindPopup(
          '<div style="max-width: 200px;">' +
            '<h3 style="margin: 0 0 8px 0; color: #333;">${marker.title}</h3>' +
            ${marker.imageUrl ? `
              '<img src="${marker.imageUrl}" style="width: 100%; height: 120px; object-fit: cover; border-radius: 8px; margin-bottom: 8px;" />' +
            ` : `''`} +
            '<p style="margin: 0; color: #666; font-size: 14px;">${marker.description || ''}</p>' +
          '</div>'
        );

        marker${index}.on('click', function() {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'markerPress',
            marker: ${JSON.stringify(marker)},
            index: ${index}
          }));
        });

        ${marker.isHighlighted || marker.isAnimated ? `
          marker${index}.openPopup();
          map.setView([${marker.latitude}, ${marker.longitude}], ${marker.isAnimated ? '16' : '15'});
        ` : ''}
      `;
    }).join('\n');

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

          // Add route path
          var routeCoords = ${JSON.stringify(routePath.map(p => [p.latitude, p.longitude]))};
          if (routeCoords.length > 0) {
            var polyline = L.polyline(routeCoords, {color: 'green', weight: 5}).addTo(map);
            map.fitBounds(polyline.getBounds());
          }

          // Handle map updates from React Native
          window.updateMapCenter = function(lat, lng, zoom) {
            map.setView([lat, lng], zoom || ${zoom});
          };

          // Handle marker updates
          window.updateMarkers = function(newMarkers) {
            // Clear existing markers (except the tile layer)
            map.eachLayer(function(layer) {
              if (layer instanceof L.Marker) {
                map.removeLayer(layer);
              }
            });
            
            // Add new markers
            newMarkers.forEach(function(marker, index) {
              L.marker([marker.latitude, marker.longitude])
                .addTo(map)
                .bindPopup('<b>' + marker.title + '</b><br>' + (marker.description || ''))
                .on('click', function() {
                  window.ReactNativeWebView.postMessage(JSON.stringify({
                    type: 'markerPress',
                    marker: marker,
                    index: index
                  }));
                });
            });
          };

          // Handle route path updates
          window.updateRoutePath = function(newRoutePath) {
            // Remove existing polylines
            map.eachLayer(function(layer) {
              if (layer instanceof L.Polyline) {
                map.removeLayer(layer);
              }
            });

            if (newRoutePath.length > 0) {
              var polyline = L.polyline(newRoutePath.map(p => [p.latitude, p.longitude]), {color: 'green', weight: 5}).addTo(map);
              map.fitBounds(polyline.getBounds());
            }
          };
        </script>
      </body>
      </html>
    `;
  };

  // Update map center when coordinates change
  useEffect(() => {
    if (webViewRef.current) {
      webViewRef.current.postMessage(JSON.stringify({
        type: 'updateCenter',
        latitude,
        longitude,
        zoom
      }));
    }
  }, [latitude, longitude, zoom]);

  // Update markers when they change
  useEffect(() => {
    if (webViewRef.current) {
      webViewRef.current.postMessage(JSON.stringify({
        type: 'updateMarkers',
        markers
      }));
    }
  }, [markers]);

  // Update route path when it changes
  useEffect(() => {
    if (webViewRef.current) {
      webViewRef.current.postMessage(JSON.stringify({
        type: 'updateRoutePath',
        routePath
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
      const data = JSON.parse(event.data);
      if (data.type === 'updateCenter') {
        window.updateMapCenter(data.latitude, data.longitude, data.zoom);
      } else if (data.type === 'updateMarkers') {
        window.updateMarkers(data.markers);
      } else if (data.type === 'updateRoutePath') {
        window.updateRoutePath(data.routePath);
      }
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
