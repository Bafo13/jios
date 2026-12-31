import { Stack } from 'expo-router';
import { Colors } from '../../../src/constants/theme';

export default function DirectorLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.background },
      }}
    />
  );
}
