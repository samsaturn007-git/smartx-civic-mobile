import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../utils/supabase';
import { subscribeToEnvironmentalUpdatesByCoords } from '../services/realTimeEnvironmentalService';
import * as Location from 'expo-location';

export type PersonalizedAlert = {
  id: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'critical';
  aqi?: number;
  createdAt: number;
};

type UserSettings = {
  user_id: string;
  allergies?: string | null;
  respiratoryProblem?: boolean | null;
  smokingStatus?: string | null;
  otherDifficulties?: string | null;
};

function classifyAqi(aqi?: number): 'good' | 'moderate' | 'poor' | 'very-poor' | 'hazardous' {
  if (aqi == null) return 'moderate';
  if (aqi <= 50) return 'good';
  if (aqi <= 100) return 'moderate';
  if (aqi <= 200) return 'poor';
  if (aqi <= 300) return 'very-poor';
  return 'hazardous';
}

export function usePersonalizedHealthAlerts() {
  const [alerts, setAlerts] = useState<PersonalizedAlert[]>([]);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [aqi, setAqi] = useState<number | undefined>(undefined);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let mounted = true;

    (async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) return;

        const { data } = await supabase
          .from('UserSettings')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();
        if (mounted) setSettings(data as UserSettings);

        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') return;
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });

        unsubscribe = subscribeToEnvironmentalUpdatesByCoords(
          loc.coords.latitude,
          loc.coords.longitude,
          (env) => {
            if (!mounted) return;
            const latestAqi = env?.aqi?.value;
            setAqi(typeof latestAqi === 'number' ? latestAqi : undefined);
          }
        );
      } catch (err) {
        // swallow errors to avoid breaking UI
      }
    })();

    return () => {
      mounted = false;
      try {
        unsubscribe && unsubscribe();
      } catch {}
    };
  }, []);

  const computedAlerts = useMemo(() => {
    const list: PersonalizedAlert[] = [];
    const severityClass = classifyAqi(aqi);

    // Respiratory sensitivity
    if (settings?.respiratoryProblem) {
      if (severityClass === 'poor' || severityClass === 'very-poor' || severityClass === 'hazardous') {
        list.push({
          id: `resp-${Date.now()}`,
          title: 'Respiratory Advisory',
          message:
            severityClass === 'hazardous'
              ? 'Air quality is hazardous. Avoid outdoor activity and wear a mask if you must go out.'
              : 'Air quality is degraded. Limit outdoor activity; consider a mask.',
          severity: severityClass === 'hazardous' ? 'critical' : 'warning',
          aqi,
          createdAt: Date.now(),
        });
      }
    }

    // Allergies (simple pollen/PM correlation)
    if (settings?.allergies) {
      if (severityClass === 'moderate' || severityClass === 'poor' || severityClass === 'very-poor') {
        list.push({
          id: `alg-${Date.now()}`,
          title: 'Allergy Precaution',
          message: 'Consider antihistamines and avoid high-traffic/dusty areas today.',
          severity: 'info',
          aqi,
          createdAt: Date.now(),
        });
      }
    }

    // Smoking status guidance
    if (settings?.smokingStatus && settings.smokingStatus !== 'non-smoker') {
      if (severityClass !== 'good') {
        list.push({
          id: `smk-${Date.now()}`,
          title: 'Smoking Risk Advisory',
          message: 'Elevated air pollution increases respiratory risk. Avoid smoking outdoors today.',
          severity: 'warning',
          aqi,
          createdAt: Date.now(),
        });
      }
    }

    // Other difficulties note echoes as a reminder
    if (settings?.otherDifficulties) {
      list.push({
        id: `oth-${Date.now()}`,
        title: 'Personal Note',
        message: settings.otherDifficulties,
        severity: 'info',
        aqi,
        createdAt: Date.now(),
      });
    }

    return list;
  }, [settings, aqi]);

  useEffect(() => {
    setAlerts(computedAlerts);
  }, [computedAlerts]);

  return { alerts, aqi };
}
 
