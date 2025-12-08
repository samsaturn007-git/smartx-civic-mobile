import { EnhancedEnvironmentalData } from '@/utils/enhancedEnvironmentalData';

// CPCB RSS feed endpoint (no auth required)
const CPCB_RSS_URL = 'https://airquality.cpcb.gov.in/caaqms/rss_feed';

// Very lightweight XML slicer for RSS items; avoids new deps
function extractItems(xml: string): Array<{ title: string; description: string; pubDate?: string }> {
  const items: Array<{ title: string; description: string; pubDate?: string }> = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/g;
  let m: RegExpExecArray | null;
  while ((m = itemRegex.exec(xml))) {
    const block = m[1];
    const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/);
    const descMatch = block.match(/<description>([\s\S]*?)<\/description>/);
    const dateMatch = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
    const title = titleMatch ? titleMatch[1].trim() : '';
    const description = descMatch ? descMatch[1].trim() : '';
    const pubDate = dateMatch ? dateMatch[1].trim() : undefined;
    if (title || description) items.push({ title, description, pubDate });
  }
  return items;
}

// Parse pollutant values from CPCB description HTML/text
function parsePollutants(desc: string): Partial<{ pm25: number; pm10: number; o3: number; no2: number; so2: number; co: number; aqi: number }> {
  const clean = desc.replace(/<[^>]+>/g, ' ');
  const pick = (label: string): number | undefined => {
    const r = new RegExp(label + "\s*:?\s*([0-9]+(?:\.[0-9]+)?)", 'i');
    const m = clean.match(r);
    return m ? parseFloat(m[1]) : undefined;
  };
  return {
    pm25: pick('PM2\.5|PM2-?5') || pick('PM2.5'),
    pm10: pick('PM10'),
    o3: pick('O3|Ozone') || pick('O3'),
    no2: pick('NO2'),
    so2: pick('SO2'),
    co: pick('CO'),
    aqi: pick('AQI'),
  };
}

// Match RSS item to city label
function itemMatchesCity(title: string, cityLabel: string): boolean {
  const t = title.toLowerCase();
  const c = cityLabel.toLowerCase();
  return t.includes(c);
}

export async function fetchCpcbByCityLabel(cityLabel: string): Promise<EnhancedEnvironmentalData | null> {
  try {
    const resp = await fetch(CPCB_RSS_URL);
    if (!resp.ok) return null;
    const xml = await resp.text();
    const items = extractItems(xml);

    // Find first item matching the city label
    const match = items.find(i => itemMatchesCity(i.title, cityLabel));
    if (!match) return null;

    const p = parsePollutants(match.description);
    const now = new Date();
    const aqiValue = typeof p.aqi === 'number' ? p.aqi : 85;

    const data: EnhancedEnvironmentalData = {
      current: {
        temperature: 28,
        humidity: 65,
        pressure: 1013,
        dewPoint: 20,
        windSpeed: 10,
        windDirection: 180,
        rainChance: 25,
        precipitation: 0,
        cloudCover: 50,
        aqi: {
          value: aqiValue,
          category: aqiValue <= 50 ? 'Good' : aqiValue <= 100 ? 'Moderate' : aqiValue <= 150 ? 'Unhealthy for Sensitive Groups' : 'Unhealthy',
          pm25: typeof p.pm25 === 'number' ? p.pm25 : Math.round(aqiValue * 0.6),
          pm10: typeof p.pm10 === 'number' ? p.pm10 : Math.round(aqiValue * 0.8),
          o3: typeof p.o3 === 'number' ? p.o3 : Math.round(aqiValue * 0.4),
          no2: typeof p.no2 === 'number' ? p.no2 : Math.round(aqiValue * 0.3),
          so2: typeof p.so2 === 'number' ? p.so2 : Math.round(aqiValue * 0.2),
          co: typeof p.co === 'number' ? p.co : Math.round(aqiValue * 0.1),
        },
        co2: 450,
        uvIndex: 5,
        visibility: 10,
        noise: 55,
        lightPollution: 60,
        timestamp: match.pubDate ?? now.toISOString(),
        city: cityLabel.toLowerCase(),
      },
      hourly: Array.from({ length: 24 }, (_, i) => ({
        hour: `${i.toString().padStart(2, '0')}:00`,
        temperature: 28,
        humidity: 65,
        aqi: aqiValue,
        co2: 450,
        rainChance: 25,
        windSpeed: 10,
        uvIndex: 5,
      })),
      daily: Array.from({ length: 7 }, (_, i) => ({
        date: new Date(Date.now() + i * 86400000).toISOString().split('T')[0],
        tempHigh: 33,
        tempLow: 25,
        humidity: 65,
        aqi: aqiValue,
        rainChance: 25,
        uvIndex: 5,
      })),
      detailed: {
        airQualityBreakdown: {
          pm25: { value: typeof p.pm25 === 'number' ? p.pm25 : Math.round(aqiValue * 0.6), status: '—' },
          pm10: { value: typeof p.pm10 === 'number' ? p.pm10 : Math.round(aqiValue * 0.8), status: '—' },
          o3: { value: typeof p.o3 === 'number' ? p.o3 : Math.round(aqiValue * 0.4), status: '—' },
          no2: { value: typeof p.no2 === 'number' ? p.no2 : Math.round(aqiValue * 0.3), status: '—' },
          so2: { value: typeof p.so2 === 'number' ? p.so2 : Math.round(aqiValue * 0.2), status: '—' },
          co: { value: typeof p.co === 'number' ? p.co : Math.round(aqiValue * 0.1), status: '—' },
        },
        weatherDetails: {
          feelsLike: 28,
          heatIndex: 28,
          windChill: 28,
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

    return data;
  } catch (e) {
    console.warn('CPCB RSS fetch failed:', e);
    return null;
  }
}

// Coords-based helper: choose nearest known city label, then reuse RSS mapping
export async function fetchCpcbByCoords(lat: number, lon: number): Promise<EnhancedEnvironmentalData | null> {
  // Known city coordinates (approximate) corresponding to existing app cities
  const CITY_COORDS: Array<{ label: string; lat: number; lon: number }> = [
    { label: 'Thane', lat: 19.2183, lon: 72.9781 },
    { label: 'Borivali', lat: 19.2307, lon: 72.8567 },
    { label: 'Pune', lat: 18.5204, lon: 73.8567 },
    { label: 'Nashik', lat: 19.9975, lon: 73.7898 },
    { label: 'Kharghar', lat: 19.0330, lon: 73.0297 },
    { label: 'Panvel', lat: 18.9894, lon: 73.1175 },
  ];

  const dist2 = (aLat: number, aLon: number, bLat: number, bLon: number) => {
    const dLat = aLat - bLat; const dLon = aLon - bLon; return dLat * dLat + dLon * dLon;
  };

  let nearest = CITY_COORDS[0];
  let best = Number.POSITIVE_INFINITY;
  for (const c of CITY_COORDS) {
    const d = dist2(lat, lon, c.lat, c.lon);
    if (d < best) { best = d; nearest = c; }
  }

  return fetchCpcbByCityLabel(nearest.label);
}
