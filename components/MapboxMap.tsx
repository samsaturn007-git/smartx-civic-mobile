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

interface MapboxMapProps {
  latitude: number;
  longitude: number;
  zoom?: number;
  markers?: Marker[];
  onMarkerPress?: (marker: Marker) => void;
  style?: any;
  accessToken?: string; // Optional Mapbox access token
}

export default function MapboxMap({
  latitude,
  longitude,
  zoom = 13,
  markers = [],
  onMarkerPress,
  style,
  accessToken = process.env.EXPO_PUBLIC_MAPBOX_TOKEN || ''
}: MapboxMapProps) {
  const webViewRef = useRef<WebView>(null);

  // Generate HTML for the map
  const generateMapHTML = () => {
    const markersJS = markers.map((marker, index) => {
      const markerColor = marker.color || '#FF0000';
      const iconSize = marker.isAnimated ? 60 : marker.isHighlighted ? 50 : 40;

      // Create custom marker element with user's image
      const customMarkerHTML = marker.imageUrl ? `
        <div class="custom-mapbox-image-marker custom-mapbox-marker-${index}" style="
          width: ${iconSize}px;
          height: ${iconSize}px;
          position: relative;
          border-radius: 50%;
          overflow: hidden;
          border: 3px solid ${markerColor};
          box-shadow: 0 0 15px rgba(0,0,0,0.6);
          cursor: pointer;
          ${marker.isAnimated ? 'animation: mapbox-image-' + (marker.incidentType === 'accident' ? 'pulse' : 'bounce') + ' 2s infinite;' : ''}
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
            background: ${markerColor};
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-size: ${iconSize * 0.4}px;
          ">
            ${marker.incidentType === 'accident' ? '🚨' : '⚠️'}
          </div>
          <div class="mapbox-marker-badge" style="
            position: absolute;
            bottom: -5px;
            right: -5px;
            width: 18px;
            height: 18px;
            background: ${marker.incidentType === 'accident' ? '#EF4444' : '#F97316'};
            border-radius: 50%;
            border: 2px solid white;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 8px;
            color: white;
          ">
            ${marker.incidentType === 'accident' ? '🚨' : '⚠️'}
          </div>
        </div>
      ` : `
        <div class="custom-mapbox-default-marker" style="
          width: ${iconSize}px;
          height: ${iconSize}px;
          background: ${markerColor};
          border-radius: 50%;
          border: 3px solid white;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-size: ${iconSize * 0.4}px;
          box-shadow: 0 0 15px rgba(0,0,0,0.6);
          cursor: pointer;
          ${marker.isAnimated ? 'animation: mapbox-default-' + (marker.incidentType === 'accident' ? 'pulse' : 'bounce') + ' 2s infinite;' : ''}
        ">
          ${marker.incidentType === 'accident' ? '🚨' : '⚠️'}
        </div>
      `;

      // Create animated CSS for the marker
      const animationCSS = marker.isAnimated ? `
        <style>
          @keyframes mapbox-image-pulse {
            0%, 100% {
              transform: scale(1);
              filter: drop-shadow(0 0 10px ${markerColor});
            }
            50% {
              transform: scale(1.2);
              filter: drop-shadow(0 0 25px ${markerColor}) drop-shadow(0 0 35px ${markerColor});
            }
          }
          @keyframes mapbox-image-bounce {
            0%, 20%, 50%, 80%, 100% {
              transform: translateY(0) scale(1);
              filter: drop-shadow(0 0 10px ${markerColor});
            }
            40% {
              transform: translateY(-12px) scale(1.15);
              filter: drop-shadow(0 0 25px ${markerColor}) drop-shadow(0 0 35px ${markerColor});
            }
            60% {
              transform: translateY(-6px) scale(1.08);
              filter: drop-shadow(0 0 15px ${markerColor});
            }
          }
          @keyframes mapbox-default-pulse {
            0%, 100% {
              transform: scale(1);
              filter: drop-shadow(0 0 10px ${markerColor});
            }
            50% {
              transform: scale(1.4);
              filter: drop-shadow(0 0 25px ${markerColor}) drop-shadow(0 0 35px ${markerColor});
            }
          }
          @keyframes mapbox-default-bounce {
            0%, 20%, 50%, 80%, 100% {
              transform: translateY(0) scale(1);
              filter: drop-shadow(0 0 10px ${markerColor});
            }
            40% {
              transform: translateY(-18px) scale(1.3);
              filter: drop-shadow(0 0 25px ${markerColor}) drop-shadow(0 0 35px ${markerColor});
            }
            60% {
              transform: translateY(-10px) scale(1.15);
              filter: drop-shadow(0 0 15px ${markerColor});
            }
          }
        </style>
      ` : '';

      return `
        ${animationCSS}
        var markerElement${index} = document.createElement('div');
        markerElement${index}.innerHTML = \`${customMarkerHTML}\`;

        var marker${index} = new mapboxgl.Marker(markerElement${index})
        .setLngLat([${marker.longitude}, ${marker.latitude}])
        .setPopup(new mapboxgl.Popup().setHTML(
          '<div style="max-width: 220px;">' +
            '<h3 style="margin: 0 0 10px 0; color: #333; font-size: 16px;">${marker.title}</h3>' +
            ${marker.imageUrl ? `
              '<img src="${marker.imageUrl}" style="width: 100%; height: 140px; object-fit: cover; border-radius: 8px; margin-bottom: 10px;" />' +
            ` : `''`} +
            '<p style="margin: 0; color: #666; font-size: 14px; line-height: 1.4;">${marker.description || ''}</p>' +
          '</div>'
        ))
        .addTo(map);

        markerElement${index}.addEventListener('click', function() {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'markerPress',
            marker: ${JSON.stringify(marker)},
            index: ${index}
          }));
        });

        ${marker.isHighlighted || marker.isAnimated ? `
          marker${index}.togglePopup();
          map.flyTo({
            center: [${marker.longitude}, ${marker.latitude}],
            zoom: ${marker.isAnimated ? '16' : '15'}
          });
        ` : ''}
      `;
    }).join('\n');

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Mapbox Map</title>
        <meta name="viewport" content="initial-scale=1,maximum-scale=1,user-scalable=no">
        <script src="https://api.mapbox.com/mapbox-gl-js/v2.15.0/mapbox-gl.js"></script>
        <link href="https://api.mapbox.com/mapbox-gl-js/v2.15.0/mapbox-gl.css" rel="stylesheet">
        <style>
          body { margin: 0; padding: 0; }
          #map { position: absolute; top: 0; bottom: 0; width: 100%; }
        </style>
      </head>
      <body>
        <div id="map"></div>
        <script>
          mapboxgl.accessToken = '${accessToken}';
          
          const map = new mapboxgl.Map({
            container: 'map',
            style: 'mapbox://styles/mapbox/streets-v12',
            center: [${longitude}, ${latitude}],
            zoom: ${zoom}
          });

          map.addControl(new mapboxgl.NavigationControl());

          ${markersJS}

          // Handle map updates from React Native
          window.updateMapCenter = function(lat, lng, zoom) {
            map.flyTo({
              center: [lng, lat],
              zoom: zoom || ${zoom}
            });
          };

          // Handle marker updates
          window.updateMarkers = function(newMarkers) {
            // Remove existing markers
            const markers = document.querySelectorAll('.mapboxgl-marker');
            markers.forEach(marker => marker.remove());
            
            // Add new markers
            newMarkers.forEach(function(marker, index) {
              new mapboxgl.Marker({ color: marker.color || '#FF0000' })
                .setLngLat([marker.longitude, marker.latitude])
                .setPopup(new mapboxgl.Popup().setHTML('<h3>' + marker.title + '</h3><p>' + (marker.description || '') + '</p>'))
                .addTo(map)
                .getElement().addEventListener('click', function() {
                  window.ReactNativeWebView.postMessage(JSON.stringify({
                    type: 'markerPress',
                    marker: marker,
                    index: index
                  }));
                });
            });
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
