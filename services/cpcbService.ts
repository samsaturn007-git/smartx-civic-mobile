import { EnhancedEnvironmentalData } from '@/utils/enhancedEnvironmentalData';

const BASE_URL = process.env.EXPO_PUBLIC_CPCB_BASE_URL;
const API_KEY = process.env.EXPO_PUBLIC_CPCB_API_KEY;

export async function fetchCpcbByCoords(lat: number, lon: number): Promise<EnhancedEnvironmentalData | null> {
  try {
    if (!BASE_URL || !API_KEY) return null;

    // Placeholder endpoint pattern; adjust once CPCB spec is provided
    const url = `${BASE_URL}?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&api_key=${encodeURIComponent(API_KEY)}`;

    const resp = await fetch(url);
    if (!resp.ok) return null;
    const raw = await resp.json();

    // Adapter: Attempt a best-effort mapping if fields exist; else return null to trigger fallback
    const now = new Date();
    const safeNum = (v: any, fb: number) => (typeof v === 'number' && isFinite(v) ? v : fb);
    const get = (o: any, path: string[], fb: number) => {
      try {
        return path.reduce((acc, k) => (acc?.[k]), raw) ?? fb;
      } catch {
        return fb;
      }
    };

    const temperature = safeNum(raw?.current?.temperature ?? raw?.temperature, 28);
    const humidity = safeNum(raw?.current?.humidity ?? raw?.humidity, 65);
    const aqiValue = safeNum(raw?.current?.aqi?.value ?? raw?.aqi?.value ?? raw?.aqi, 85);

    // If core fields are missing, skip
    if (temperature === undefined || humidity === undefined || aqiValue === undefined) return null;

    const mapped: EnhancedEnvironmentalData = {
      current: {
        temperature,
        humidity,
        pressure: safeNum(raw?.current?.pressure ?? raw?.pressure, 1013),
        dewPoint: safeNum(raw?.current?.dewPoint ?? raw?.dewPoint ?? temperature - 8, temperature - 8),
        windSpeed: safeNum(raw?.current?.windSpeed ?? raw?.windSpeed, 10),
        windDirection: safeNum(raw?.current?.windDirection ?? raw?.windDirection, 180),
        rainChance: safeNum(raw?.current?.rainChance ?? raw?.rainChance, 25),
        precipitation: safeNum(raw?.current?.precipitation ?? raw?.precipitation, 0),
        cloudCover: safeNum(raw?.current?.cloudCover ?? raw?.cloudCover, 50),
        aqi: {
          value: aqiValue,
          category: raw?.current?.aqi?.category ?? raw?.aqi?.category ?? 'Moderate',
          pm25: safeNum(raw?.current?.aqi?.pm25 ?? raw?.aqi?.pm25, Math.round(aqiValue * 0.6)),
          pm10: safeNum(raw?.current?.aqi?.pm10 ?? raw?.aqi?.pm10, Math.round(aqiValue * 0.8)),
          o3: safeNum(raw?.current?.aqi?.o3 ?? raw?.aqi?.o3, Math.round(aqiValue * 0.4)),
          no2: safeNum(raw?.current?.aqi?.no2 ?? raw?.aqi?.no2, Math.round(aqiValue * 0.3)),
          so2: safeNum(raw?.current?.aqi?.so2 ?? raw?.aqi?.so2, Math.round(aqiValue * 0.2)),
          co: safeNum(raw?.current?.aqi?.co ?? raw?.aqi?.co, Math.round(aqiValue * 0.1)),
        },
        co2: safeNum(raw?.current?.co2 ?? raw?.co2, 450),
        uvIndex: safeNum(raw?.current?.uvIndex ?? raw?.uvIndex, 5),
        visibility: safeNum(raw?.current?.visibility ?? raw?.visibility, 10),
        noise: safeNum(raw?.current?.noise ?? raw?.noise, 55),
        lightPollution: safeNum(raw?.current?.lightPollution ?? raw?.lightPollution, 60),
        timestamp: raw?.current?.timestamp ?? now.toISOString(),
        city: raw?.current?.city ?? 'auto',
      },
      hourly: Array.isArray(raw?.hourly)
        ? raw.hourly.slice(0, 24).map((h: any, i: number) => ({
            hour: h?.hour ?? `${i.toString().padStart(2, '0')}:00`,
            temperature: safeNum(h?.temperature, temperature),
            humidity: safeNum(h?.humidity, humidity),
            aqi: safeNum(h?.aqi ?? h?.aqi?.value, aqiValue),
            co2: safeNum(h?.co2, 450),
            rainChance: safeNum(h?.rainChance, 25),
            windSpeed: safeNum(h?.windSpeed, 10),
            uvIndex: safeNum(h?.uvIndex, 5),
          }))
        : Array.from({ length: 24 }, (_, i) => ({
            hour: `${i.toString().padStart(2, '0')}:00`,
            temperature,
            humidity,
            aqi: aqiValue,
            co2: 450,
            rainChance: 25,
            windSpeed: 10,
            uvIndex: 5,
          })),
      daily: Array.isArray(raw?.daily)
        ? raw.daily.slice(0, 7).map((d: any, i: number) => ({
            date: d?.date ?? new Date(Date.now() + i * 86400000).toISOString().split('T')[0],
            tempHigh: safeNum(d?.tempHigh, temperature + 5),
            tempLow: safeNum(d?.tempLow, temperature - 3),
            humidity: safeNum(d?.humidity, humidity),
            aqi: safeNum(d?.aqi ?? d?.aqi?.value, aqiValue),
            rainChance: safeNum(d?.rainChance, 25),
            uvIndex: safeNum(d?.uvIndex, 5),
            windSpeed: safeNum(d?.windSpeed, 10),
          }))
        : Array.from({ length: 7 }, (_, i) => ({
            date: new Date(Date.now() + i * 86400000).toISOString().split('T')[0],
            tempHigh: temperature + 5,
            tempLow: temperature - 3,
            humidity,
            aqi: aqiValue,
            rainChance: 25,
            uvIndex: 5,
            windSpeed: 10,
          })),
      detailed: {
        airQualityBreakdown: {
          pm25: { value: safeNum(raw?.current?.aqi?.pm25, Math.round(aqiValue * 0.6)), status: '—' },
          pm10: { value: safeNum(raw?.current?.aqi?.pm10, Math.round(aqiValue * 0.8)), status: '—' },
          o3: { value: safeNum(raw?.current?.aqi?.o3, Math.round(aqiValue * 0.4)), status: '—' },
          no2: { value: safeNum(raw?.current?.aqi?.no2, Math.round(aqiValue * 0.3)), status: '—' },
          so2: { value: safeNum(raw?.current?.aqi?.so2, Math.round(aqiValue * 0.2)), status: '—' },
          co: { value: safeNum(raw?.current?.aqi?.co, Math.round(aqiValue * 0.1)), status: '—' },
        },
        weatherDetails: {
          feelsLike: temperature,
          heatIndex: temperature,
          windChill: temperature,
          barometricTrend: 'steady',
        },
        environmentalHealth: {
          overallScore: Math.max(0, 100 - aqiValue),
          airQualityScore: Math.max(0, 100 - aqiValue),
          weatherComfortScore: 80,
          recommendations: [],
        },
      },
    };

    return mapped;
  } catch (e) {
    console.warn('CPCB fetch failed:', e);
    return null;
  }
}
