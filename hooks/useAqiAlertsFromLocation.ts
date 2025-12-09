import { useEffect, useRef, useState } from 'react';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { subscribeToEnvironmentalUpdatesByCoords, fetchRealTimeEnvironmentalDataByCoords } from '@/services/realTimeEnvironmentalService';

export type AqiSeverity = 'good' | 'moderate' | 'unhealthy_sg' | 'unhealthy' | 'very_unhealthy' | 'hazardous';

export type AqiAlert = {
  id: string;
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

export function useAqiAlertsFromLocation(options?: { pollMs?: number; dedupeMinutes?: number }) {
  const dedupeMinutes = options?.dedupeMinutes ?? 30;
  const [alerts, setAlerts] = useState<AqiAlert[]>([]);
  const prevSeverityRef = useRef<AqiSeverity | null>(null);
  const lastSeverityAtRef = useRef<number>(0);
  const notificationsReadyRef = useRef<boolean>(false);

  useEffect(() => {
    let isMounted = true;
    let unsubscribe: (() => void) | null = null;

    (async () => {
      try {
        // Prepare notifications (ask permission once)
        const notifPerm = await Notifications.getPermissionsAsync();
        if (!notifPerm.granted) {
          const req = await Notifications.requestPermissionsAsync();
          notificationsReadyRef.current = !!req.granted;
        } else {
          notificationsReadyRef.current = true;
        }

        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          console.warn('Location permission not granted');
          return;
        }
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        const lat = loc.coords.latitude;
        const lon = loc.coords.longitude;

        // Seed
        const seed = await fetchRealTimeEnvironmentalDataByCoords(lat, lon);
        const seedSeverity = toSeverity(seed.aqi.value);
        prevSeverityRef.current = seedSeverity;

        // Subscribe
        unsubscribe = subscribeToEnvironmentalUpdatesByCoords(lat, lon, (data) => {
          const aqi = data.aqi.value;
          const severity = toSeverity(aqi);
          const now = Date.now();
          const lastSeverityAt = lastSeverityAtRef.current;
          const prevSeverity = prevSeverityRef.current;

          const crossedThreshold = prevSeverity && prevSeverity !== severity;
          const repeatedButOld = !crossedThreshold && now - lastSeverityAt > dedupeMinutes * 60_000;

          if (crossedThreshold || repeatedButOld || prevSeverity === null) {
            const alert: AqiAlert = {
              id: `${now}`,
              aqi,
              severity,
              title: severityTitle[severity],
              message: `${severityMessage[severity]} (AQI ${aqi})`,
              timestamp: new Date(now).toISOString(),
            };
            setAlerts((prev) => [alert, ...prev].slice(0, 100));
            prevSeverityRef.current = severity;
            lastSeverityAtRef.current = now;

            // Fire local notification for serious levels
            const isExpoGo = Constants.appOwnership === 'expo';
            if (!isExpoGo && notificationsReadyRef.current && (severity === 'unhealthy' || severity === 'very_unhealthy' || severity === 'hazardous')) {
              Notifications.scheduleNotificationAsync({
                content: {
                  title: severityTitle[severity],
                  body: `${severityMessage[severity]} (AQI ${aqi})`,
                  sound: true,
                  priority: Notifications.AndroidNotificationPriority.HIGH,
                },
                trigger: null, // immediate
              }).catch(() => {});
            }
          }
        });
      } catch (e) {
        console.warn('AQI alerts location setup failed', e);
      }
    })();

    return () => {
      isMounted = false;
      if (unsubscribe) unsubscribe();
    };
  }, [dedupeMinutes]);

  return { alerts };
}
