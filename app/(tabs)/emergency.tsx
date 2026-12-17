import React, { useState } from "react";
import {
  View,
  TextInput,
  Text,
  TouchableOpacity,
  Alert,
  FlatList,
} from "react-native";
import * as Location from "expo-location";
import { SafeAreaView } from "react-native-safe-area-context";
import ReusableHeader from "../../components/ReusableHeader";
import OpenStreetMap from "../../components/OpenStreetMap";
import { Picker } from "@react-native-picker/picker";

const GOOGLE_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || '';
const OPEN_WEATHER_KEY = process.env.EXPO_PUBLIC_OPENWEATHER_API_KEY || '';

// TYPES
type LatLng = { latitude: number; longitude: number };

type GooglePrediction = {
  description: string;
  place_id: string;
};

export default function Emergency() {
  const [startLocation, setStartLocation] = useState<string>("");
  const [destination, setDestination] = useState<string>("");

  const [startCoords, setStartCoords] = useState<LatLng | null>(null);
  const [destinationCoords, setDestinationCoords] = useState<LatLng | null>(
    null
  );

  const [startSuggestions, setStartSuggestions] = useState<
    GooglePrediction[]
  >([]);
  const [destinationSuggestions, setDestinationSuggestions] = useState<
    GooglePrediction[]
  >([]);

  const [routePath, setRoutePath] = useState<LatLng[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const [selectedMode, setSelectedMode] = useState<
    "driving" | "walking" | "bicycling" | "ambulance"
  >("driving");

  const defaultCoords: LatLng = { latitude: 28.6139, longitude: 77.209 };

  /** GOOGLE AUTOCOMPLETE */
  const searchPlaces = async (
    query: string,
    type: "start" | "destination"
  ): Promise<void> => {
    if (query.length < 3) return;

    try {
      const url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(
        query
      )}&components=country:in&key=${GOOGLE_KEY}`;

      const res = await fetch(url);
      const data = await res.json();

      if (data?.predictions) {
        const predictions: GooglePrediction[] = data.predictions.map(
          (p: any) => ({
            description: p.description,
            place_id: p.place_id,
          })
        );

        if (type === "start") setStartSuggestions(predictions);
        else setDestinationSuggestions(predictions);
      }
    } catch {
      Alert.alert("Error", "Failed to fetch suggestions.");
    }
  };

  /** SELECT PLACE */
  const selectPlace = async (
    place: GooglePrediction,
    type: "start" | "destination"
  ): Promise<void> => {
    try {
      const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${place.place_id}&key=${GOOGLE_KEY}`;
      const res = await fetch(url);
      const data = await res.json();

      const loc = data?.result?.geometry?.location;
      if (!loc) return;

      const coords = { latitude: loc.lat, longitude: loc.lng };

      if (type === "start") {
        setStartLocation(place.description);
        setStartCoords(coords);
        setStartSuggestions([]);
      } else {
        setDestination(place.description);
        setDestinationCoords(coords);
        setDestinationSuggestions([]);
      }
    } catch {
      Alert.alert("Error", "Place selection failed.");
    }
  };

  /** DECODE GOOGLE POLYLINE */
  const decodePolyline = (encoded: string): LatLng[] => {
    let index = 0,
      lat = 0,
      lng = 0,
      points: LatLng[] = [];

    while (index < encoded.length) {
      let b,
        shift = 0,
        result = 0;
      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 32);
      const dLat = result & 1 ? ~(result >> 1) : result >> 1;
      lat += dLat;

      shift = 0;
      result = 0;
      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 32);
      const dLng = result & 1 ? ~(result >> 1) : result >> 1;
      lng += dLng;

      points.push({ latitude: lat / 1e5, longitude: lng / 1e5 });
    }

    return points;
  };

  /** FETCH ROUTES + AQI SCORING */
  const calculateGreenRoute = async (): Promise<void> => {
    if (!startCoords || !destinationCoords)
      return Alert.alert("Missing Data", "Please select start & destination.");

    setLoading(true);

    try {
      const mode =
        selectedMode === "ambulance"
          ? "driving&avoid=tolls"
          : selectedMode.toLowerCase();

      const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${startCoords.latitude},${startCoords.longitude}&destination=${destinationCoords.latitude},${destinationCoords.longitude}&mode=${mode}&alternatives=true&key=${GOOGLE_KEY}`;

      const res = await fetch(url);
      const data = await res.json();

      if (!data.routes?.length) {
        Alert.alert("Error", "No route found.");
        setLoading(false);
        return;
      }

      type RouteInfo = {
        polyline: LatLng[];
        pollutionScore: number;
        duration: string;
        distance: string;
      };

      const processedRoutes: RouteInfo[] = [];

      for (const route of data.routes) {
        const polyline = decodePolyline(route.overview_polyline.points);

        const samplePoints = polyline.filter((_, i) => i % 10 === 0);

        const AQIs = await Promise.all(
          samplePoints.map(async (point) => {
            const pollutionURL = `https://api.openweathermap.org/data/2.5/air_pollution?lat=${point.latitude}&lon=${point.longitude}&appid=${OPEN_WEATHER_KEY}`;
            const resp = await fetch(pollutionURL);
            const data = await resp.json();
            return data?.list?.[0]?.components || {};
          })
        );

        const avgAQI =
          AQIs.reduce((sum, p) => {
            return (
              sum +
              ((p.pm2_5 || 0) * 0.4 +
                (p.pm10 || 0) * 0.2 +
                (p.no2 || 0) * 0.2 +
                (p.so2 || 0) * 0.1 +
                (p.co || 0) * 0.05 +
                (p.o3 || 0) * 0.05)
            );
          }, 0) / AQIs.length;

        processedRoutes.push({
          polyline,
          pollutionScore: avgAQI,
          duration: route.legs[0].duration.text,
          distance: route.legs[0].distance.text,
        });
      }

      processedRoutes.sort((a, b) => a.pollutionScore - b.pollutionScore);

      let msg = `🚦 Navigation Results (${selectedMode.toUpperCase()}):\n\n`;
      processedRoutes.forEach((r, i) => {
        msg += `${i + 1}. ${r.duration} (${r.distance}) — AQI Score: ${r.pollutionScore.toFixed(
          1
        )}\n`;
      });

      Alert.alert("Route Analysis", msg);

      setRoutePath(processedRoutes[0].polyline);
    } catch (err) {
      console.log(err);
      Alert.alert("Error", "Route analysis failed.");
    }

    setLoading(false);
  };

  /** USE LIVE GPS */
  const handleGPS = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted")
      return Alert.alert("Permission Needed", "Location access required.");

    const loc = await Location.getCurrentPositionAsync({});
    setStartCoords({
      latitude: loc.coords.latitude,
      longitude: loc.coords.longitude,
    });
    setStartLocation("📍 Live GPS Location");
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#111827" }}>
      <SafeAreaView style={{ flex: 1 }}>
        <ReusableHeader title="Emergency Navigation" />

        <View style={{ padding: 15 }}>
          {/* MODE PICKER */}
          <Picker
            selectedValue={selectedMode}
            onValueChange={(item) =>
              setSelectedMode(item as typeof selectedMode)
            }
            style={{ color: "white", backgroundColor: "#333" }}
          >
            <Picker.Item label="🚗 Driving" value="driving" />
            <Picker.Item label="🚶 Walking" value="walking" />
            <Picker.Item label="🚴 Cycling" value="bicycling" />
            <Picker.Item label="🚑 Ambulance (Priority)" value="ambulance" />
          </Picker>

          {/* START INPUT */}
          <TextInput
            placeholder="Start Location"
            placeholderTextColor="#aaa"
            value={startLocation}
            onChangeText={(t) => {
              setStartLocation(t);
              searchPlaces(t, "start");
            }}
            style={{
              backgroundColor: "#333",
              color: "white",
              padding: 12,
              borderRadius: 10,
              marginTop: 10,
            }}
          />

          {startSuggestions.length > 0 && (
            <FlatList
              data={startSuggestions}
              keyExtractor={(item) => item.place_id}
              style={{ backgroundColor: "#222", borderRadius: 10 }}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => selectPlace(item, "start")}
                  style={{ padding: 10 }}
                >
                  <Text style={{ color: "white" }}>{item.description}</Text>
                </TouchableOpacity>
              )}
            />
          )}

          {/* GPS BUTTON */}
          <TouchableOpacity
            onPress={handleGPS}
            style={{
              marginTop: 8,
              padding: 10,
              borderRadius: 10,
              backgroundColor: "#059669",
            }}
          >
            <Text style={{ color: "white", textAlign: "center" }}>
              Use Live GPS
            </Text>
          </TouchableOpacity>

          {/* DESTINATION INPUT */}
          <TextInput
            placeholder="Destination"
            placeholderTextColor="#aaa"
            value={destination}
            onChangeText={(t) => {
              setDestination(t);
              searchPlaces(t, "destination");
            }}
            style={{
              backgroundColor: "#333",
              color: "white",
              padding: 12,
              borderRadius: 10,
              marginTop: 10,
            }}
          />

          {destinationSuggestions.length > 0 && (
            <FlatList
              data={destinationSuggestions}
              keyExtractor={(item) => item.place_id}
              style={{ backgroundColor: "#222", borderRadius: 10 }}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => selectPlace(item, "destination")}
                  style={{ padding: 10 }}
                >
                  <Text style={{ color: "white" }}>{item.description}</Text>
                </TouchableOpacity>
              )}
            />
          )}

          {/* CALCULATE BUTTON */}
          <TouchableOpacity
            onPress={calculateGreenRoute}
            disabled={loading}
            style={{
              backgroundColor: "#2563eb",
              padding: 15,
              marginTop: 12,
              borderRadius: 10,
            }}
          >
            <Text
              style={{ color: "white", fontWeight: "bold", textAlign: "center" }}
            >
              {loading ? "Analyzing Route..." : "Calculate Green Route"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* MAP */}
        <OpenStreetMap
          latitude={startCoords?.latitude || defaultCoords.latitude}
          longitude={startCoords?.longitude || defaultCoords.longitude}
          routePath={routePath}
          style={{ flex: 1 }}
        />
      </SafeAreaView>
    </View>
  );
}
