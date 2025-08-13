import React, { createContext, useContext, useState, useEffect } from 'react';
import { Post } from '@/utils/supabase';

interface EmergencyMapContextType {
  selectedIncident: Post | null;
  setSelectedIncident: (incident: Post | null) => void;
  highlightedIncidentId: string | null;
  setHighlightedIncidentId: (id: string | null) => void;
  animatedIncidentId: string | null;
  setAnimatedIncidentId: (id: string | null) => void;
  mapCenter: { latitude: number; longitude: number; zoom?: number } | null;
  setMapCenter: (center: { latitude: number; longitude: number; zoom?: number } | null) => void;
  navigateToIncident: (incident: Post) => void;
  clearSelection: () => void;
}

const EmergencyMapContext = createContext<EmergencyMapContextType>({
  selectedIncident: null,
  setSelectedIncident: () => {},
  highlightedIncidentId: null,
  setHighlightedIncidentId: () => {},
  animatedIncidentId: null,
  setAnimatedIncidentId: () => {},
  mapCenter: null,
  setMapCenter: () => {},
  navigateToIncident: () => {},
  clearSelection: () => {},
});

export function EmergencyMapProvider({ children }: { children: React.ReactNode }) {
  const [selectedIncident, setSelectedIncident] = useState<Post | null>(null);
  const [highlightedIncidentId, setHighlightedIncidentId] = useState<string | null>(null);
  const [animatedIncidentId, setAnimatedIncidentId] = useState<string | null>(null);
  const [mapCenter, setMapCenter] = useState<{ latitude: number; longitude: number; zoom?: number } | null>(null);

  // Function to navigate to a specific incident on the map with animation
  const navigateToIncident = (incident: Post) => {
    setSelectedIncident(incident);
    setHighlightedIncidentId(incident.id);
    setAnimatedIncidentId(incident.id);
    setMapCenter({
      latitude: incident.latitude,
      longitude: incident.longitude,
      zoom: 16, // Close zoom level for precise location viewing
    });
  };

  // Function to clear all selections
  const clearSelection = () => {
    setSelectedIncident(null);
    setHighlightedIncidentId(null);
    setAnimatedIncidentId(null);
    setMapCenter(null);
  };

  // Auto-clear highlighted incident after some time
  useEffect(() => {
    if (highlightedIncidentId) {
      const timer = setTimeout(() => {
        setHighlightedIncidentId(null);
      }, 5000); // Clear highlight after 5 seconds

      return () => clearTimeout(timer);
    }
  }, [highlightedIncidentId]);

  // Auto-clear animated incident after longer duration
  useEffect(() => {
    if (animatedIncidentId) {
      const timer = setTimeout(() => {
        setAnimatedIncidentId(null);
      }, 12000); // Clear animation after 12 seconds

      return () => clearTimeout(timer);
    }
  }, [animatedIncidentId]);

  return (
    <EmergencyMapContext.Provider
      value={{
        selectedIncident,
        setSelectedIncident,
        highlightedIncidentId,
        setHighlightedIncidentId,
        animatedIncidentId,
        setAnimatedIncidentId,
        mapCenter,
        setMapCenter,
        navigateToIncident,
        clearSelection,
      }}
    >
      {children}
    </EmergencyMapContext.Provider>
  );
}

export const useEmergencyMap = () => {
  const context = useContext(EmergencyMapContext);
  if (context === undefined) {
    throw new Error('useEmergencyMap must be used within an EmergencyMapProvider');
  }
  return context;
};
