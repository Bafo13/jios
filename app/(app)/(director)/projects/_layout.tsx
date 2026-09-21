// ============================================================
// JIOS — Director Projects Stack Layout
// Wraps the project sub-screens in a Stack navigator so
// we can push new.tsx (wizard) on top of index.tsx (list).
// ============================================================

import { Stack } from 'expo-router';
import { Colors } from '../../../../src/constants/theme';

export default function ProjectsLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.background },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="new" />
    </Stack>
  );
}
