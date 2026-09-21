import { Stack } from 'expo-router';
import { Colors } from '../../../src/constants/theme';

export default function DriverLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: Colors.background,
        },
        headerTintColor: Colors.textPrimary,
        headerTitleStyle: {
          fontWeight: '700',
        },
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen 
        name="index" 
        options={{ 
          title: 'My Deliveries',
          headerShown: false // custom header in index
        }} 
      />
      <Stack.Screen 
        name="[id]/vehicle-check" 
        options={{ 
          title: 'Vehicle Check',
          headerBackTitle: 'Back'
        }} 
      />
      <Stack.Screen 
        name="[id]/loading" 
        options={{ 
          title: 'Load Vehicle',
          headerBackTitle: 'Back'
        }} 
      />
      <Stack.Screen 
        name="[id]/driving" 
        options={{ 
          title: 'In Transit',
          headerShown: false, // Minimalist view, hide header
          gestureEnabled: false // Disable swipe back
        }} 
      />
      <Stack.Screen 
        name="[id]/handover" 
        options={{ 
          title: 'Delivery Handover',
          headerBackTitle: 'Back',
          gestureEnabled: false
        }} 
      />
    </Stack>
  );
}
