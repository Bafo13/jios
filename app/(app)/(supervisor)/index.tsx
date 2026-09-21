import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../src/constants/theme';
import { useAuth } from '../../../src/hooks/useAuth';

// ── Permission-gated nav card config ──────────────────────────
// Each card only renders if the user holds at least one of the required permissions.
// If no `requiredPerms` set, it always shows.
const ALL_CARDS = [
  // ── SITE SECTION ──────────────────────────────────────────
  {
    id: 'my-projects',
    section: 'site',
    title: 'My Projects',
    subtitle: 'View & manage your site projects',
    emoji: '🏗️',
    accent: Colors.accent,
    accentSurface: Colors.accentMuted,
    route: '/(app)/(supervisor)/projects',
  },
  {
    id: 'tasks',
    section: 'site',
    title: 'Tasks',
    subtitle: 'Manage site tasks & team',
    emoji: '📋',
    accent: Colors.info,
    accentSurface: Colors.infoSurface,
    route: '/(app)/(supervisor)/tasks',
  },
  {
    id: 'snag',
    section: 'site',
    title: 'Snag List',
    subtitle: 'Log & track quality issues',
    emoji: '🔍',
    accent: Colors.error,
    accentSurface: Colors.errorSurface,
    route: '/(app)/(supervisor)/snags',
    requiredPerms: ['P05'],
  },
  {
    id: 'toolbox-talk',
    section: 'site',
    title: 'Toolbox Talk',
    subtitle: "Post today's safety message for field staff",
    emoji: '🗣️',
    accent: Colors.warning,
    accentSurface: Colors.warningSurface,
    route: '/(app)/(supervisor)/toolbox-talks/create',
  },
  {
    id: 'daily-report',
    section: 'site',
    title: 'Daily Report',
    subtitle: 'Submit end-of-day reports',
    emoji: '📝',
    accent: Colors.success,
    accentSurface: Colors.successSurface,
    route: '/(app)/(supervisor)/reports',
    requiredPerms: ['P17'],
  },

  // ── FACTORY SECTION ───────────────────────────────────────
  {
    id: 'factory-status',
    section: 'factory',
    title: 'Factory Status',
    subtitle: 'Read-only view of production stages',
    emoji: '🏭',
    accent: Colors.info,
    accentSurface: Colors.infoSurface,
    route: '/(app)/(supervisor)/factory-status',
    requiredPerms: ['P12'],
  },
  {
    id: 'factory-issues',
    section: 'factory',
    title: 'Drawing Issues',
    subtitle: 'Review and resolve open drawing issues',
    emoji: '📐',
    accent: Colors.warning,
    accentSurface: Colors.warningSurface,
    route: '/(app)/(supervisor)/factory-issues',
    requiredPerms: ['P12'],
  },

  // ── DELIVERY SECTION ──────────────────────────────────────
  {
    id: 'deliveries',
    section: 'delivery',
    title: 'Deliveries',
    subtitle: 'Track deliveries & site handover',
    emoji: '🚚',
    accent: '#E67E22',
    accentSurface: '#E67E2220',
    route: '/(app)/(supervisor)/deliveries',
    requiredPerms: ['P14', 'P15'],
  },
  {
    id: 'delivery-confirm',
    section: 'delivery',
    title: 'Confirm Delivery',
    subtitle: 'Scan packages and sign off receipt',
    emoji: '✅',
    accent: Colors.success,
    accentSurface: Colors.successSurface,
    route: '/(app)/(supervisor)/deliveries',
    requiredPerms: ['P14'],
  },
];

const SECTION_LABELS: Record<string, string> = {
  site: '🏗️ Site',
  factory: '🏭 Factory',
  delivery: '🚚 Deliveries',
};

export default function SupervisorHomeScreen() {
  const { user, signOut } = useAuth();
  const router = useRouter();

  const userPerms: string[] = (user as any)?.permissions || [];
  const hasPerms = (required?: string[]) => {
    if (!required || required.length === 0) return true;
    return required.some(p => userPerms.includes(p));
  };

  // Group visible cards by section
  const sections = ['site', 'factory', 'delivery'] as const;
  const visibleSections = sections.filter(sec =>
    ALL_CARDS.some(c => c.section === sec && hasPerms(c.requiredPerms))
  );

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* ── Header ── */}
        <View style={styles.header}>
          <Text style={[TextStyles.h1, styles.title]}>Site Overview</Text>
          <Text style={[TextStyles.body, styles.subtitle]}>
            Welcome back, {user?.first_name || 'David'} 👷
          </Text>
        </View>

        {/* ── Permission-adaptive Sections ── */}
        {visibleSections.map(sec => {
          const cards = ALL_CARDS.filter(c => c.section === sec && hasPerms(c.requiredPerms));
          return (
            <View key={sec} style={styles.section}>
              <Text style={styles.sectionLabel}>{SECTION_LABELS[sec]}</Text>
              <View style={styles.grid}>
                {cards.map(card => (
                  <TouchableOpacity
                    key={card.id}
                    id={`nav-${card.id}`}
                    style={[styles.navCard, { borderColor: card.accent }]}
                    onPress={() => router.push(card.route as any)}
                    activeOpacity={0.75}
                  >
                    <View style={[styles.navCardIconWrap, { backgroundColor: card.accentSurface }]}>
                      <Text style={styles.navCardEmoji}>{card.emoji}</Text>
                    </View>
                    <Text style={[styles.navCardTitle, { color: Colors.textPrimary }]}>
                      {card.title}
                    </Text>
                    <Text style={styles.navCardSubtitle} numberOfLines={2}>
                      {card.subtitle}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          );
        })}

        {/* ── Sign Out ── */}
        <TouchableOpacity id="btn-sign-out" style={styles.logoutButton} onPress={signOut}>
          <Text style={[TextStyles.label, { color: Colors.textInverse }]}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingTop: Spacing.safeAreaTop,
  },
  scroll: {
    paddingHorizontal: Spacing.screenPaddingH,
    paddingBottom: Spacing[10],
  },
  header: {
    paddingTop: Spacing[4],
    marginBottom: Spacing[4],
  },
  title: {
    color: Colors.accent,
    marginBottom: Spacing[1],
  },
  subtitle: {
    color: Colors.textSecondary,
  },
  section: {
    marginBottom: Spacing[6],
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textTertiary,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: Spacing[3],
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing[3],
  },
  navCard: {
    width: '47%',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    padding: Spacing[4],
    minHeight: 120,
  },
  navCardIconWrap: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing[2],
  },
  navCardEmoji: { fontSize: 22 },
  navCardTitle: { fontSize: 15, fontWeight: '700', marginBottom: 2 },
  navCardSubtitle: { fontSize: 12, color: Colors.textTertiary, lineHeight: 16 },
  logoutButton: {
    marginBottom: Spacing[4],
    height: Spacing.buttonHeightSm,
    backgroundColor: Colors.accentDark,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
});


