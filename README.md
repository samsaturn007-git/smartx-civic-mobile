# SmartX · Neighborhood dashboard

A mobile app for residents to explore air quality, review local weather and find nearby emergency resources. Community posts and feedback share the same Expo Router navigation.

<p align="center">
  <img src="docs/screenshots/air-quality.png" width="39%" alt="Air quality trend with the daily low and average">
  &nbsp;
  <img src="docs/screenshots/wind.png" width="39%" alt="Wind direction, speed and gust cards on the mobile detail screen">
</p>

*Phone-width previews of the Expo web screens with sample readings. The values and notices are illustrative.*

## Follow a local reading

- Open [Air quality](app/air-quality.tsx) to compare the hourly trace with its summary cards.
- Inspect [Wind details](app/wind-details.tsx) to see how direction, gusts and hourly changes are presented.
- Review the [emergency screen](app/%28tabs%29/emergency.tsx) and [map fallback](components/EmergencyMapFallback.tsx) together. The prototype should not be used for emergency response.

## Local development

```sh
npm ci
npx expo install react-native-svg
npm start
```

The chart components need `react-native-svg`. Choose an emulator or simulator in Expo. Copy [.env.example](.env.example) to `.env` for mapping and weather integrations. Configure the [Supabase client](utils/supabase.ts) for a development project before testing account or community features. Use public client keys only. Test location permissions on a device.
