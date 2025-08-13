import React from 'react';
import { View, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ReusableHeader from '@/components/ReusableHeader';

export default function Inbox() {
  return (
    <View style={{ flex: 1, backgroundColor: '#111827' }}>
      <SafeAreaView style={{ flex: 1 }}>
        <ReusableHeader title="Inbox" />
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Text style={{ color: 'white', fontSize: 18 }}>Inbox</Text>
        </View>
      </SafeAreaView>
    </View>
  );
}
