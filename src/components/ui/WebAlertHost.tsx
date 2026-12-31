import React, { useEffect, useState } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors, Radius, Spacing, TextStyles } from '../../constants/theme';
import {
  dismissWebAlert,
  subscribeWebAlert,
  type WebAlertPayload,
} from '../../lib/webAlert';

export function WebAlertHost() {
  const [alert, setAlert] = useState<WebAlertPayload | null>(null);

  useEffect(() => {
    return subscribeWebAlert(setAlert);
  }, []);

  if (!alert) return null;

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={() => {
        const cancelBtn = alert.buttons.find((b) => b.style === 'cancel');
        if (alert.options?.cancelable !== false) {
          dismissWebAlert(cancelBtn);
        }
      }}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>{alert.title}</Text>
          {!!alert.message && <Text style={styles.message}>{alert.message}</Text>}

          <View style={styles.actions}>
            {alert.buttons.map((btn, idx) => {
              const isCancel = btn.style === 'cancel';
              const isDestructive = btn.style === 'destructive';
              return (
                <TouchableOpacity
                  key={`${alert.id}-${idx}`}
                  style={[
                    styles.btn,
                    isCancel && styles.btnCancel,
                    isDestructive && styles.btnDestructive,
                  ]}
                  onPress={() => dismissWebAlert(btn)}
                >
                  <Text
                    style={[
                      styles.btnText,
                      isCancel && styles.btnCancelText,
                      isDestructive && styles.btnDestructiveText,
                    ]}
                  >
                    {btn.text || 'OK'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing[4],
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    padding: Spacing[5],
    gap: Spacing[3],
  },
  title: {
    ...TextStyles.h3,
    color: Colors.textPrimary,
  },
  message: {
    ...TextStyles.body,
    color: Colors.textSecondary,
    lineHeight: 22,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
    gap: Spacing[2],
    marginTop: Spacing[2],
  },
  btn: {
    backgroundColor: Colors.accent,
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[2] + 2,
    borderRadius: Radius.md,
    minWidth: 80,
    alignItems: 'center',
  },
  btnCancel: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  btnDestructive: {
    backgroundColor: Colors.error,
  },
  btnText: {
    ...TextStyles.label,
    color: Colors.textInverse,
    fontWeight: '700',
  },
  btnCancelText: {
    color: Colors.textPrimary,
  },
  btnDestructiveText: {
    color: Colors.white,
  },
});
