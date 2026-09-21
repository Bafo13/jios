import { View, Text, StyleSheet, TouchableOpacity, Modal } from 'react-native';
import { Colors, Spacing, TextStyles, Radius } from '../../constants/theme';
import { useNotifications } from '../../hooks/useNotifications';
import { NOTIFICATION_LEVEL_COLORS } from '../../types/notificationTypes';

export function CriticalAlertOverlay() {
  const { criticalAlerts, acknowledge } = useNotifications();

  if (criticalAlerts.length === 0) return null;

  // We only show the highest priority (L4 > L3) and oldest unacknowledged first
  const alert = [...criticalAlerts].sort((a, b) => {
    if (a.level !== b.level) return b.level - a.level; // L4 before L3
    return new Date(a.created_at).getTime() - new Date(b.created_at).getTime(); // Oldest first
  })[0];

  const color = NOTIFICATION_LEVEL_COLORS[alert.level];
  const isL4 = alert.level === 4;

  return (
    <Modal visible transparent animationType="fade">
      <View style={[styles.overlay, isL4 && styles.overlayL4]}>
        <View style={[styles.box, { borderColor: color }]}>
          <View style={[styles.header, { backgroundColor: color }]}>
            <Text style={styles.headerText}>
              {isL4 ? '⚠️ CRITICAL ALERT' : 'IMPORTANT NOTICE'}
            </Text>
          </View>
          <View style={styles.content}>
            <Text style={styles.title}>{alert.title}</Text>
            <Text style={styles.body}>{alert.body}</Text>
            
            {isL4 && (
              <Text style={styles.l4Warning}>
                This requires immediate attention. Acknowledging this will log your response time.
              </Text>
            )}

            <TouchableOpacity
              style={[styles.ackBtn, { backgroundColor: color }]}
              onPress={() => acknowledge(alert.id)}
            >
              <Text style={styles.ackBtnText}>I Acknowledge</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing[4],
  },
  overlayL4: {
    backgroundColor: 'rgba(239, 68, 68, 0.4)', // Faint red tint for L4
  },
  box: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    borderWidth: 2,
  },
  header: {
    padding: Spacing[3],
    alignItems: 'center',
  },
  headerText: {
    ...TextStyles.h3,
    color: Colors.textInverse,
    fontWeight: '800',
    letterSpacing: 1,
  },
  content: {
    padding: Spacing[5],
    gap: Spacing[4],
  },
  title: {
    ...TextStyles.h2,
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  body: {
    ...TextStyles.body,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  l4Warning: {
    ...TextStyles.caption,
    color: Colors.error,
    textAlign: 'center',
    fontWeight: '600',
    marginTop: Spacing[2],
  },
  ackBtn: {
    paddingVertical: Spacing[4],
    borderRadius: Radius.md,
    alignItems: 'center',
    marginTop: Spacing[4],
  },
  ackBtnText: {
    ...TextStyles.body,
    color: Colors.textInverse,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
});
