// ============================================================
// JIOS — Supervisor Tasks Stack Layout
// ============================================================

import { Stack } from 'expo-router';
import { Colors } from '../../../../src/constants/theme';

export default function SupervisorTasksLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.background },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="create" />
      <Stack.Screen name="[id]" />
      <Stack.Screen name="template-browser" />
      <Stack.Screen name="batch-assign" />
    </Stack>
  );
}
