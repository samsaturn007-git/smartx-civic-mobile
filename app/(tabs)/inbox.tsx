import React from 'react';
import { View, Text, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ReusableHeader from '@/components/ReusableHeader';
import { useAqiAlertsFromLocation } from '@/hooks/useAqiAlertsFromLocation';
import { usePersonalizedHealthAlerts } from '@/hooks/usePersonalizedHealthAlerts';

export default function Inbox() {
  const { alerts } = useAqiAlertsFromLocation();
  const { alerts: healthAlerts } = usePersonalizedHealthAlerts();
  const combined = [...healthAlerts, ...alerts];

  return (
    <View style={{ flex: 1, backgroundColor: '#111827' }}>
      <SafeAreaView style={{ flex: 1 }}>
        <ReusableHeader title="Inbox" />
        <View style={{ flex: 1, paddingHorizontal: 16, paddingTop: 12 }}>
          <FlatList
            data={combined}
            keyExtractor={(item) => item.id}
            ListEmptyComponent={() => (
              <View style={{ flex: 1, alignItems: 'center', marginTop: 24 }}>
                <Text style={{ color: '#9CA3AF' }}>No alerts yet. Monitoring AQI…</Text>
              </View>
            )}
            renderItem={({ item }) => (
              <View
                style={{
                  backgroundColor: '#1F2937',
                  borderRadius: 12,
                  padding: 12,
                  marginBottom: 12,
                  borderWidth: 1,
                  borderColor: '#374151',
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ color: 'white', fontSize: 16, fontWeight: '600' }}>{item.title}</Text>
                  {typeof (item as any).aqi === 'number' ? (
                    <Text style={{ color: '#93C5FD', fontWeight: '600' }}>AQI {(item as any).aqi}</Text>
                  ) : null}
                </View>
                <Text style={{ color: '#D1D5DB', marginTop: 6 }}>{item.message}</Text>
                <Text style={{ color: '#6B7280', marginTop: 4, fontSize: 12 }}>
                  {new Date((item as any).timestamp ?? (item as any).createdAt).toLocaleString()}
                </Text>
              </View>
            )}
          />
        </View>
      </SafeAreaView>
    </View>
  );
}
