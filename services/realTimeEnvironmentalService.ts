// import { supabase } from '../utils/supabase'; // Temporarily disabled for bundling

export interface RealTimeEnvironmentalData {
  id: string;
  city: string;
  timestamp: string;

  // Air Quality
  aqi: {
    value: number;
    category: string;
    pm25: number;
    pm10: number;
    o3: number;
    no2: number;
    so2: number;
    co: number;
  };

  // Weather
  temperature: number;
  humidity: number;
  pressure: number;
  windSpeed: number;
  windDirection: number;
  uvIndex: number;
  visibility: number;
  dewPoint: number;

  // Precipitation
  rainChance: number;
  precipitation: number;
  cloudCover: number;

  // Additional Metrics
  co2: number;
  noise: number;
  lightPollution: number;

  // Forecast
  hourlyForecast: HourlyForecast[];
  dailyForecast: DailyForecast[];
}

export interface HourlyForecast {
  hour: string;
  temperature: number;
  humidity: number;
  aqi: number;
  co2: number;
  rainChance: number;
  windSpeed: number;
}

export interface DailyForecast {
  date: string;
  tempHigh: number;
  tempLow: number;
  humidity: number;
  aqi: number;
  rainChance: number;
  uvIndex: number;
}

// City coordinates for API calls
const CITY_COORDINATES = {
  'thane': { lat: 19.2183, lon: 72.9781 },
  'borivali': { lat: 19.2307, lon: 72.8567 },
  'pune': { lat: 18.5204, lon: 73.8567 },
  'nashik': { lat: 19.9975, lon: 73.7898 },
  'kharghar': { lat: 19.0330, lon: 73.0297 },
  'panvel': { lat: 18.9894, lon: 73.1175 },
};

// Simulate real-time data with realistic variations
const generateRealisticData = (city: string): RealTimeEnvironmentalData => {
  const normalizedCity = city.toLowerCase().trim();
  // console.log('Generating data for city:', normalizedCity);

  const coords = CITY_COORDINATES[normalizedCity as keyof typeof CITY_COORDINATES];
  const now = new Date();
  const hour = now.getHours();

  // Base values with city-specific variations
  const cityFactors = {
    'thane': { aqiBase: 85, tempBase: 28, humidityBase: 65 },
    'borivali': { aqiBase: 75, tempBase: 27, humidityBase: 70 },
    'pune': { aqiBase: 95, tempBase: 26, humidityBase: 60 },
    'nashik': { aqiBase: 70, tempBase: 25, humidityBase: 55 },
    'kharghar': { aqiBase: 80, tempBase: 29, humidityBase: 75 },
    'panvel': { aqiBase: 90, tempBase: 30, humidityBase: 80 },
  };

  const factors = cityFactors[normalizedCity as keyof typeof cityFactors] || cityFactors.pune;
  // console.log('Using factors for city:', normalizedCity, factors);

  // Time-based variations
  const timeVariation = Math.sin((hour / 24) * 2 * Math.PI);
  const randomVariation = (Math.random() - 0.5) * 0.2;

  // Ensure factors are valid numbers
  const safeFactors = {
    aqiBase: isNaN(factors.aqiBase) ? 85 : factors.aqiBase,
    tempBase: isNaN(factors.tempBase) ? 28 : factors.tempBase,
    humidityBase: isNaN(factors.humidityBase) ? 65 : factors.humidityBase,
  };

  // Calculate AQI category
  const aqiValue = Math.max(0, safeFactors.aqiBase + timeVariation * 20 + randomVariation * 30);
  const getAQICategory = (aqi: number) => {
    if (aqi <= 50) return 'Good';
    if (aqi <= 100) return 'Moderate';
    if (aqi <= 150) return 'Unhealthy for Sensitive Groups';
    if (aqi <= 200) return 'Unhealthy';
    if (aqi <= 300) return 'Very Unhealthy';
    return 'Hazardous';
  };

  // Generate hourly forecast
  const hourlyForecast: HourlyForecast[] = Array.from({ length: 24 }, (_, i) => {
    const forecastHour = (hour + i) % 24;
    const hourVariation = Math.sin((forecastHour / 24) * 2 * Math.PI);

    return {
      hour: `${forecastHour.toString().padStart(2, '0')}:00`,
      temperature: Math.round(safeFactors.tempBase + hourVariation * 5 + (Math.random() - 0.5) * 3),
      humidity: Math.round(safeFactors.humidityBase + hourVariation * 15 + (Math.random() - 0.5) * 10),
      aqi: Math.round(Math.max(0, safeFactors.aqiBase + hourVariation * 25 + (Math.random() - 0.5) * 20)),
      co2: Math.round(400 + hourVariation * 200 + (Math.random() - 0.5) * 100),
      rainChance: Math.round(Math.max(0, 30 + hourVariation * 40 + (Math.random() - 0.5) * 30)),
      windSpeed: Math.round(Math.max(0, 8 + hourVariation * 5 + (Math.random() - 0.5) * 4)),
    };
  });

  // Generate daily forecast
  const dailyForecast: DailyForecast[] = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() + i);
    const dayVariation = Math.sin((i / 7) * 2 * Math.PI);

    return {
      date: date.toISOString().split('T')[0],
      tempHigh: Math.round(safeFactors.tempBase + 5 + dayVariation * 3),
      tempLow: Math.round(safeFactors.tempBase - 3 + dayVariation * 2),
      humidity: Math.round(safeFactors.humidityBase + dayVariation * 10),
      aqi: Math.round(Math.max(0, safeFactors.aqiBase + dayVariation * 20)),
      rainChance: Math.round(Math.max(0, 25 + dayVariation * 35)),
      uvIndex: Math.round(Math.max(0, 6 + dayVariation * 3)),
    };
  });

  // Validation function to ensure no NaN values
  const validateNumber = (value: number, fallback: number): number => {
    return isNaN(value) || !isFinite(value) ? fallback : value;
  };

  const result = {
    id: `${normalizedCity}_${now.getTime()}`,
    city: normalizedCity,
    timestamp: now.toISOString(),

    aqi: {
      value: validateNumber(Math.round(aqiValue), 85),
      category: getAQICategory(aqiValue),
      pm25: validateNumber(Math.round(aqiValue * 0.6 + (Math.random() - 0.5) * 10), 25),
      pm10: validateNumber(Math.round(aqiValue * 0.8 + (Math.random() - 0.5) * 15), 50),
      o3: validateNumber(Math.round(aqiValue * 0.4 + (Math.random() - 0.5) * 8), 80),
      no2: validateNumber(Math.round(aqiValue * 0.3 + (Math.random() - 0.5) * 6), 40),
      so2: validateNumber(Math.round(aqiValue * 0.2 + (Math.random() - 0.5) * 4), 20),
      co: validateNumber(Math.round(aqiValue * 0.1 + (Math.random() - 0.5) * 2), 5),
    },

    temperature: validateNumber(Math.round(safeFactors.tempBase + timeVariation * 6 + randomVariation * 4), 28),
    humidity: validateNumber(Math.round(safeFactors.humidityBase + timeVariation * 20 + randomVariation * 15), 65),
    pressure: validateNumber(Math.round(1013 + timeVariation * 10 + randomVariation * 8), 1013),
    windSpeed: validateNumber(Math.round(Math.max(0, 10 + timeVariation * 8 + randomVariation * 6)), 10),
    windDirection: validateNumber(Math.round((180 + timeVariation * 90 + randomVariation * 60) % 360), 180),
    uvIndex: validateNumber(Math.round(Math.max(0, Math.min(11, 5 + timeVariation * 4 + randomVariation * 2))), 5),
    visibility: validateNumber(Math.round(Math.max(1, 15 - aqiValue * 0.1 + randomVariation * 3)), 10),
    dewPoint: validateNumber(Math.round(safeFactors.tempBase - 8 + timeVariation * 4 + randomVariation * 3), 20),

    rainChance: validateNumber(Math.round(Math.max(0, 20 + timeVariation * 50 + randomVariation * 30)), 25),
    precipitation: validateNumber(Math.round(Math.max(0, timeVariation * 5 + randomVariation * 3)), 0),
    cloudCover: validateNumber(Math.round(Math.max(0, 40 + timeVariation * 40 + randomVariation * 30)), 50),

    co2: validateNumber(Math.round(400 + timeVariation * 300 + randomVariation * 200), 450),
    noise: validateNumber(Math.round(Math.max(30, 55 + timeVariation * 15 + randomVariation * 10)), 55),
    lightPollution: validateNumber(Math.round(Math.max(0, 60 + timeVariation * 30 + randomVariation * 20)), 60),

    hourlyForecast,
    dailyForecast,
  };

  // console.log('Generated data sample:', {
  //   city: result.city,
  //   temperature: result.temperature,
  //   humidity: result.humidity,
  //   aqi: result.aqi.value,
  //   co2: result.co2
  // });

  return result;
};

// Cache for real-time data
const dataCache = new Map<string, { data: RealTimeEnvironmentalData; timestamp: number }>();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export const fetchRealTimeEnvironmentalData = async (city: string): Promise<RealTimeEnvironmentalData> => {
  const cacheKey = city.toLowerCase();
  const cached = dataCache.get(cacheKey);

  // Return cached data if still fresh
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.data;
  }

  try {
    // In a real implementation, you would call actual APIs here
    // For now, we'll generate realistic simulated data
    const data = generateRealisticData(city.toLowerCase());

    // Store in cache
    dataCache.set(cacheKey, { data, timestamp: Date.now() });

    // Optionally store in Supabase for historical data (temporarily disabled)
    // await supabase
    //   .from('environmental_data')
    //   .upsert({
    //     city: city.toLowerCase(),
    //     data: data,
    //     updated_at: new Date().toISOString(),
    //   });

    return data;
  } catch (error) {
    console.error('Error fetching environmental data:', error);

    // Return cached data if available, even if stale
    if (cached) {
      return cached.data;
    }

    // Fallback to generated data
    return generateRealisticData(city.toLowerCase());
  }
};

// Real-time subscription for data updates
export const subscribeToEnvironmentalUpdates = (
  city: string,
  callback: (data: RealTimeEnvironmentalData) => void
) => {
  const interval = setInterval(async () => {
    try {
      const data = await fetchRealTimeEnvironmentalData(city);
      callback(data);
    } catch (error) {
      console.error('Error in real-time update:', error);
    }
  }, 60000); // Update every minute

  return () => clearInterval(interval);
};

// Location-based fetch (lat/lon). Uses nearest known city factors or defaults.
export const fetchRealTimeEnvironmentalDataByCoords = async (
  lat: number,
  lon: number
): Promise<RealTimeEnvironmentalData> => {
  // Find nearest city from CITY_COORDINATES
  let nearestCity: string = 'pune';
  let bestDist = Infinity;
  for (const [city, coords] of Object.entries(CITY_COORDINATES)) {
    const dLat = lat - coords.lat;
    const dLon = lon - coords.lon;
    const dist = Math.sqrt(dLat * dLat + dLon * dLon);
    if (dist < bestDist) {
      bestDist = dist;
      nearestCity = city;
    }
  }
  // Reuse city-based generator for realism
  return generateRealisticData(nearestCity);
};

export const subscribeToEnvironmentalUpdatesByCoords = (
  lat: number,
  lon: number,
  callback: (data: RealTimeEnvironmentalData) => void
) => {
  const interval = setInterval(async () => {
    try {
      const data = await fetchRealTimeEnvironmentalDataByCoords(lat, lon);
      callback(data);
    } catch (error) {
      console.error('Error in real-time update (coords):', error);
    }
  }, 60000);
  return () => clearInterval(interval);
};
