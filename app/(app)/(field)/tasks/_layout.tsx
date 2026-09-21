// ============================================================
// JIOS — Field Tasks Stack Layout
// ============================================================

import { Stack } from 'expo-router';
import { Colors } from '../../../../src/constants/theme';

export default function FieldTasksLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.background },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="[id]" />
    </Stack>
  );
}
