// ============================================================
// JIOS — Daily Startup Sequence (Field Staff)
// 6-step gated wizard: Clock In → Fit for Work → PPE →
// Site Induction → Toolbox Talk → Complete
// ============================================================

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, Spacing, Radius, TextStyles } from '../../../../src/constants/theme';
import { useAuth } from '../../../../src/hooks/useAuth';
import { useAttendance } from '../../../../src/hooks/useAttendance';
import { useProjects } from '../../../../src/hooks/useProjects';
import type { AttendanceLog, SiteInduction, ToolboxTalk } from '../../../../src/types/attendanceTypes';

// Graceful location fallback
let Location: any = null;
try { Location = require('expo-location'); } catch (e) {}

// Graceful barcode scanner fallback — uses expo-camera (expo-barcode-scanner is deprecated)
let BarCodeScanner: any = null;
try { BarCodeScanner = require('expo-camera').CameraView; } catch (e) {}

type Step = 'project' | 'clockin' | 'fit' | 'ppe' | 'induction' | 'toolbox' | 'complete';

const PPE_ITEMS = [
  'Hard Hat',
  'Safety Boots',
  'Hi-Vis Vest',
  'Safety Glasses',
  'Gloves',
];

export default function DailyStartupScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const {
    isLoading,
    checkTodayStartup,
    clockIn,
    checkInduction,
    completeInduction,
    fetchTodayToolboxTalk,
    acknowledgeToolboxTalk,
    completeStartup,
  } = useAttendance();
  const { fetchProjects } = useProjects();

  const [step, setStep] = useState<Step>('project');
  const [projects, setProjects] = useState<Array<{ id: string; name: string }>>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

  // Data collected across steps
  const [attendanceLog, setAttendanceLog] = useState<AttendanceLog | null>(null);
  const [induction, setInduction] = useState<SiteInduction | null>(null);
  const [inductionAlreadyDone, setInductionAlreadyDone] = useState(false);
  const [toolboxTalk, setToolboxTalk] = useState<ToolboxTalk | null>(null);
  const [hasNoToolboxTalk, setHasNoToolboxTalk] = useState(false);

  // PPE state
  const [ppeChecked, setPpeChecked] = useState<Record<string, boolean>>({});
  const allPpeChecked = PPE_ITEMS.every(i => ppeChecked[i]);

  // QR scanner state
  const [showQrScanner, setShowQrScanner] = useState(false);
  const [locationStatus, setLocationStatus] = useState<'idle' | 'requesting' | 'done' | 'denied'>('idle');

  // Load projects on mount
  useEffect(() => {
    fetchProjects().then(data => {
      setProjects((data ?? []).map((p: any) => ({ id: p.id, name: p.name })));
    });
  }, []);

  // ── Step: Project ─────────────────────────────────────────────
  const handleSelectProject = async (projectId: string) => {
    setSelectedProjectId(projectId);
    const existing = await checkTodayStartup(projectId);
    if (existing) {
      // Already done today — skip straight to tasks
      router.replace('/(app)/(field)/' as any);
      return;
    }
    setStep('clockin');
  };

  // ── Step: Clock In ────────────────────────────────────────────
  const handleClockInGps = async () => {
    if (!selectedProjectId) return;
    setLocationStatus('requesting');
    let lat: number | null = null;
    let lng: number | null = null;

    if (Location) {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          lat = loc.coords.latitude;
          lng = loc.coords.longitude;
          setLocationStatus('done');
        } else {
          setLocationStatus('denied');
        }
      } catch {
        setLocationStatus('denied');
      }
    } else {
      setLocationStatus('done');
    }

    const log = await clockIn(selectedProjectId, lat, lng, 'gps');
    if (log) {
      setAttendanceLog(log);
      setStep('fit');
    } else {
      Alert.alert('Error', 'Failed to clock in. Please try again.');
    }
  };

  const handleQrScan = async ({ data }: { data: string }) => {
    setShowQrScanner(false);
    if (!selectedProjectId) return;
    // QR code should encode the project ID
    if (data !== selectedProjectId) {
      Alert.alert('Wrong QR Code', 'This QR code does not match your selected project.');
      return;
    }
    const log = await clockIn(selectedProjectId, null, null, 'qr_code');
    if (log) {
      setAttendanceLog(log);
      setStep('fit');
    }
  };

  // ── Step: Fit for Work → PPE ─────────────────────────────────
  const handleFitConfirm = () => setStep('ppe');
  const handleFitDeny = () => {
    Alert.alert(
      'Not Fit for Work',
      'Please report to your supervisor before continuing.',
      [{ text: 'OK', onPress: () => router.replace('/(app)/(field)/' as any) }]
    );
  };

  // ── Step: PPE → Induction ─────────────────────────────────────
  const handlePpeNext = async () => {
    if (!selectedProjectId) return;
    const existing = await checkInduction(selectedProjectId);
    if (existing) {
      setInduction(existing);
      setInductionAlreadyDone(true);
      // Skip induction, go to toolbox
      await loadToolboxTalk();
    } else {
      setStep('induction');
    }
  };

  // ── Step: Induction → Toolbox ──────────────────────────────────
  const handleCompleteInduction = async () => {
    if (!selectedProjectId) return;
    const result = await completeInduction(selectedProjectId);
    if (result) {
      setInduction(result);
      await loadToolboxTalk();
    }
  };

  const loadToolboxTalk = async () => {
    if (!selectedProjectId) return;
    const talk = await fetchTodayToolboxTalk(selectedProjectId);
    if (talk) {
      setToolboxTalk(talk);
      setStep('toolbox');
    } else {
      setHasNoToolboxTalk(true);
      setStep('toolbox');
    }
  };

  // ── Step: Toolbox → Complete ──────────────────────────────────
  const handleAcknowledgeToolbox = async () => {
    if (toolboxTalk) await acknowledgeToolboxTalk(toolboxTalk.id);
    await finishStartup();
  };

  const finishStartup = async () => {
    if (!selectedProjectId || !attendanceLog) return;
    const result = await completeStartup({
      projectId: selectedProjectId,
      attendanceId: attendanceLog.id,
      inductionId: induction?.id ?? null,
      toolboxTalkId: toolboxTalk?.id ?? null,
    });
    if (result) setStep('complete');
    else Alert.alert('Error', 'Failed to complete startup. Please try again.');
  };

  // ── Render helpers ────────────────────────────────────────────
  const renderProgressBar = () => {
    const steps: Step[] = ['project', 'clockin', 'fit', 'ppe', 'induction', 'toolbox', 'complete'];
    const current = steps.indexOf(step);
    const progress = ((current) / (steps.length - 1)) * 100;
    return (
      <View style={styles.progressContainer}>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress}%` }]} />
        </View>
        <Text style={styles.progressLabel}>Step {current + 1} of {steps.length}</Text>
      </View>
    );
  };

  // ── STEP: PROJECT SELECTION ────────────────────────────────────
  if (step === 'project') {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Good Morning! 👋</Text>
        <Text style={styles.subtitle}>Which project are you working on today?</Text>
        <ScrollView style={styles.listContainer}>
          {projects.length === 0 && (
            <ActivityIndicator color={Colors.accent} style={{ marginTop: 32 }} />
          )}
          {projects.map(p => (
            <TouchableOpacity
              key={p.id}
              style={styles.projectCard}
              onPress={() => handleSelectProject(p.id)}
              disabled={isLoading}
            >
              <Text style={styles.projectCardText}>{p.name}</Text>
              <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    );
  }

  // ── STEP: CLOCK IN ─────────────────────────────────────────────
  if (step === 'clockin') {
    return (
      <View style={styles.container}>
        {renderProgressBar()}
        <Text style={styles.stepIcon}>📍</Text>
        <Text style={styles.title}>Clock In</Text>
        <Text style={styles.subtitle}>Record your attendance for today.</Text>

        <TouchableOpacity
          style={[styles.primaryBtn, locationStatus === 'requesting' && styles.btnDisabled]}
          onPress={handleClockInGps}
          disabled={isLoading || locationStatus === 'requesting'}
        >
          {isLoading || locationStatus === 'requesting' ? (
            <ActivityIndicator color={Colors.textInverse} />
          ) : (
            <Text style={styles.primaryBtnText}>📍 Clock In with GPS</Text>
          )}
        </TouchableOpacity>

        {BarCodeScanner && Platform.OS !== 'web' && (
          <TouchableOpacity style={styles.secondaryBtn} onPress={() => setShowQrScanner(true)}>
            <Text style={styles.secondaryBtnText}>📷 Scan QR Code Instead</Text>
          </TouchableOpacity>
        )}

        {locationStatus === 'denied' && (
          <Text style={styles.warningText}>⚠️ Location access denied. Your GPS coordinates won't be recorded.</Text>
        )}
      </View>
    );
  }

  // ── STEP: FIT FOR WORK ─────────────────────────────────────────
  if (step === 'fit') {
    return (
      <View style={styles.container}>
        {renderProgressBar()}
        <Text style={styles.stepIcon}>💪</Text>
        <Text style={styles.title}>Fit for Work?</Text>
        <Text style={styles.subtitle}>
          Are you in a fit and healthy state to carry out your duties safely today?
          {'\n\n'}This includes: no illness, no fatigue, no influence of alcohol or drugs.
        </Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={handleFitConfirm}>
          <Text style={styles.primaryBtnText}>✅ Yes, I am Fit for Work</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.secondaryBtn, styles.dangerBtn]} onPress={handleFitDeny}>
          <Text style={[styles.secondaryBtnText, { color: Colors.error }]}>❌ No, I am NOT Fit for Work</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ── STEP: PPE ──────────────────────────────────────────────────
  if (step === 'ppe') {
    return (
      <View style={styles.container}>
        {renderProgressBar()}
        <Text style={styles.stepIcon}>🦺</Text>
        <Text style={styles.title}>PPE Checklist</Text>
        <Text style={styles.subtitle}>Confirm you have all required safety equipment.</Text>
        <ScrollView style={styles.listContainer}>
          {PPE_ITEMS.map(item => (
            <TouchableOpacity
              key={item}
              style={styles.ppeRow}
              onPress={() => setPpeChecked(p => ({ ...p, [item]: !p[item] }))}
            >
              <View style={[styles.checkbox, ppeChecked[item] && styles.checkboxChecked]}>
                {ppeChecked[item] && <Text style={{ color: Colors.textInverse, fontWeight: '700' }}>✓</Text>}
              </View>
              <Text style={styles.ppeLabel}>{item}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <TouchableOpacity
          style={[styles.primaryBtn, !allPpeChecked && styles.btnDisabled]}
          onPress={handlePpeNext}
          disabled={!allPpeChecked || isLoading}
        >
          <Text style={styles.primaryBtnText}>Confirm PPE ›</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ── STEP: SITE INDUCTION ───────────────────────────────────────
  if (step === 'induction') {
    return (
      <View style={styles.container}>
        {renderProgressBar()}
        <Text style={styles.stepIcon}>📋</Text>
        <Text style={styles.title}>Site Induction</Text>
        <Text style={styles.subtitle}>
          This is your first time on this site. Please read and acknowledge the site induction.
        </Text>
        <ScrollView style={styles.inductionContent}>
          <Text style={styles.inductionText}>
            {`SITE SAFETY RULES\n\n`}
            {`1. Always wear your PPE in designated areas.\n`}
            {`2. Report all incidents to your supervisor immediately.\n`}
            {`3. Do not operate machinery you are not certified to use.\n`}
            {`4. Maintain a clean and tidy work area.\n`}
            {`5. Follow all signage and instructions.\n`}
            {`6. Do not enter restricted areas without authorization.\n`}
            {`7. In case of emergency, proceed to the assembly point.\n\n`}
            {`By acknowledging, you confirm you have read and understood these rules.`}
          </Text>
        </ScrollView>
        <TouchableOpacity style={styles.primaryBtn} onPress={handleCompleteInduction} disabled={isLoading}>
          {isLoading ? <ActivityIndicator color={Colors.textInverse} /> : (
            <Text style={styles.primaryBtnText}>✅ I Have Read & Understood</Text>
          )}
        </TouchableOpacity>
      </View>
    );
  }

  // ── STEP: TOOLBOX TALK ─────────────────────────────────────────
  if (step === 'toolbox') {
    return (
      <View style={styles.container}>
        {renderProgressBar()}
        <Text style={styles.stepIcon}>🗣️</Text>
        <Text style={styles.title}>Toolbox Talk</Text>

        {hasNoToolboxTalk ? (
          <>
            <Text style={styles.subtitle}>No toolbox talk has been posted for today. You may proceed.</Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={finishStartup} disabled={isLoading}>
              {isLoading ? <ActivityIndicator color={Colors.textInverse} /> : (
                <Text style={styles.primaryBtnText}>Continue ›</Text>
              )}
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={styles.talkTopic}>{toolboxTalk?.topic}</Text>
            <ScrollView style={styles.inductionContent}>
              <Text style={styles.inductionText}>{toolboxTalk?.content}</Text>
            </ScrollView>
            <TouchableOpacity style={styles.primaryBtn} onPress={handleAcknowledgeToolbox} disabled={isLoading}>
              {isLoading ? <ActivityIndicator color={Colors.textInverse} /> : (
                <Text style={styles.primaryBtnText}>✅ I Acknowledge This Talk</Text>
              )}
            </TouchableOpacity>
          </>
        )}
      </View>
    );
  }

  // ── STEP: COMPLETE ─────────────────────────────────────────────
  return (
    <View style={[styles.container, styles.completeContainer]}>
      <Text style={styles.completeIcon}>🎉</Text>
      <Text style={styles.completeTitle}>You're All Set!</Text>
      <Text style={styles.completeSubtitle}>
        Daily startup complete. Have a safe and productive day!
      </Text>
      <TouchableOpacity style={styles.primaryBtn} onPress={() => router.replace('/(app)/(field)/' as any)}>
        <Text style={styles.primaryBtnText}>View My Tasks ›</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: Spacing[4],
    paddingTop: 60,
  },
  completeContainer: {
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  },
  progressContainer: {
    marginBottom: Spacing[6],
  },
  progressTrack: {
    height: 4,
    backgroundColor: Colors.surface,
    borderRadius: 2,
    overflow: 'hidden' as const,
    marginBottom: Spacing[2],
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.accent,
    borderRadius: 2,
  },
  progressLabel: {
    ...TextStyles.caption,
    color: Colors.textSecondary,
    textAlign: 'right' as const,
  },
  stepIcon: {
    fontSize: 48,
    textAlign: 'center' as const,
    marginBottom: Spacing[4],
  },
  title: {
    ...TextStyles.h1,
    color: Colors.textPrimary,
    textAlign: 'center' as const,
    marginBottom: Spacing[2],
  },
  subtitle: {
    ...TextStyles.body,
    color: Colors.textSecondary,
    textAlign: 'center' as const,
    marginBottom: Spacing[6],
    lineHeight: 24,
  },
  listContainer: {
    flex: 1,
    marginBottom: Spacing[4],
  },
  projectCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing[4],
    marginBottom: Spacing[2],
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
  },
  projectCardText: {
    ...TextStyles.body,
    color: Colors.textPrimary,
    fontWeight: '600' as const,
  },
  chevron: {
    fontSize: 22,
    color: Colors.accent,
  },
  primaryBtn: {
    backgroundColor: Colors.accent,
    borderRadius: Radius.md,
    paddingVertical: Spacing[4],
    alignItems: 'center' as const,
    marginBottom: Spacing[2],
  },
  primaryBtnText: {
    ...TextStyles.body,
    color: Colors.textInverse,
    fontWeight: '700' as const,
  },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: Colors.accent,
    borderRadius: Radius.md,
    paddingVertical: Spacing[4],
    alignItems: 'center' as const,
    marginBottom: Spacing[2],
  },
  secondaryBtnText: {
    ...TextStyles.body,
    color: Colors.accent,
    fontWeight: '600' as const,
  },
  dangerBtn: {
    borderColor: Colors.error,
  },
  btnDisabled: {
    opacity: 0.4,
  },
  warningText: {
    ...TextStyles.caption,
    color: Colors.warning,
    textAlign: 'center' as const,
    marginTop: Spacing[2],
  },
  ppeRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing[4],
    marginBottom: Spacing[2],
    gap: Spacing[4],
  },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  ppeLabel: {
    ...TextStyles.body,
    color: Colors.textPrimary,
  },
  inductionContent: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing[4],
    marginBottom: Spacing[4],
  },
  inductionText: {
    ...TextStyles.body,
    color: Colors.textSecondary,
    lineHeight: 24,
  },
  talkTopic: {
    ...TextStyles.h2,
    color: Colors.accent,
    textAlign: 'center' as const,
    marginBottom: Spacing[4],
  },
  completeIcon: {
    fontSize: 72,
    textAlign: 'center' as const,
    marginBottom: Spacing[6],
  },
  completeTitle: {
    ...TextStyles.h1,
    color: Colors.textPrimary,
    marginBottom: Spacing[2],
  },
  completeSubtitle: {
    ...TextStyles.body,
    color: Colors.textSecondary,
    textAlign: 'center' as const,
    marginBottom: Spacing[6],
  },
});
