import { useEffect, useRef, useState } from 'react';
import { subscribeToEnvironmentalUpdates, fetchRealTimeEnvironmentalData } from '@/services/realTimeEnvironmentalService';

export type AqiSeverity = 'good' | 'moderate' | 'unhealthy_sg' | 'unhealthy' | 'very_unhealthy' | 'hazardous';

export type AqiAlert = {
  id: string;
  city: string;
  aqi: number;
  severity: AqiSeverity;
  title: string;
  message: string;
  timestamp: string;
};

const toSeverity = (aqi: number): AqiSeverity => {
  if (aqi <= 50) return 'good';
  if (aqi <= 100) return 'moderate';
  if (aqi <= 150) return 'unhealthy_sg';
  if (aqi <= 200) return 'unhealthy';
  if (aqi <= 300) return 'very_unhealthy';
  return 'hazardous';
};

const severityTitle: Record<AqiSeverity, string> = {
  good: 'Air Quality: Good',
  moderate: 'Air Quality: Moderate',
  unhealthy_sg: 'Unhealthy for Sensitive Groups',
  unhealthy: 'Air Quality: Unhealthy',
  very_unhealthy: 'Air Quality: Very Unhealthy',
  hazardous: 'Air Quality: Hazardous',
};

const severityMessage: Record<AqiSeverity, string> = {
  good: 'Air quality is good. Outdoor activities are safe.',
  moderate: 'Moderate air quality. Sensitive groups should monitor symptoms.',
  unhealthy_sg: 'Limit prolonged outdoor exertion for sensitive groups.',
  unhealthy: 'Unhealthy air quality. Reduce outdoor activity and consider masks.',
  very_unhealthy: 'Very unhealthy. Avoid outdoor exposure where possible.',
  hazardous: 'Hazardous. Stay indoors and avoid outdoor activity.',
};

export function useAqiAlerts(city: string, options?: { pollMs?: number; dedupeMinutes?: number }) {
  const pollMs = options?.pollMs ?? 120000; // 2 minutes
  const dedupeMinutes = options?.dedupeMinutes ?? 30; // suppress repeated same-severity alerts for 30 minutes
  const [alerts, setAlerts] = useState<AqiAlert[]>([]);
  const prevSeverityRef = useRef<AqiSeverity | null>(null);
  const lastSeverityAtRef = useRef<number>(0);

  useEffect(() => {
    let isMounted = true;

    // Initial fetch to seed state
    (async () => {
      try {
        const data = await fetchRealTimeEnvironmentalData(city);
        if (!isMounted) return;
        const severity = toSeverity(data.aqi.value);
        prevSeverityRef.current = severity;
      } catch (e) {}
    })();

    // Subscribe to periodic updates
    const unsubscribe = subscribeToEnvironmentalUpdates(city, (data) => {
      const aqi = data.aqi.value;
      const severity = toSeverity(aqi);

      const now = Date.now();
      const lastSeverityAt = lastSeverityAtRef.current;
      const prevSeverity = prevSeverityRef.current;

      const crossedThreshold = prevSeverity && prevSeverity !== severity;
      const repeatedButOld = !crossedThreshold && now - lastSeverityAt > dedupeMinutes * 60_000;

      if (crossedThreshold || repeatedButOld || prevSeverity === null) {
        const alert: AqiAlert = {
          id: `${city}_${now}`,
          city,
          aqi,
          severity,
          title: severityTitle[severity],
          message: `${severityMessage[severity]} (AQI ${aqi})`,
          timestamp: new Date(now).toISOString(),
        };
        setAlerts((prev) => [alert, ...prev].slice(0, 100));
        prevSeverityRef.current = severity;
        lastSeverityAtRef.current = now;
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [city, dedupeMinutes, pollMs]);

  return { alerts };
}
