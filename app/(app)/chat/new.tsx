import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../src/constants/theme';
import { supabase } from '../../../src/lib/supabase';
import { useAuth } from '../../../src/hooks/useAuth';

export default function NewChatScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [profiles, setProfiles] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchContacts();
  }, [user]);

  const fetchContacts = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('org_id', user.org_id)
        .neq('id', user.id);

      if (error) throw error;
      
      // Role filtering
      let filtered = data;
      if (user.role === 'field_staff' || user.role === 'driver') {
        filtered = data.filter(p => p.role === 'supervisor');
      }

      setProfiles(filtered || []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const startChat = async (contactId: string, contactName: string) => {
    try {
      // 1. Check if direct channel already exists
      const { data: existing } = await supabase
        .from('chat_channels')
        .select('id')
        .eq('type', 'direct')
        .contains('participants', [user?.id, contactId]);

      if (existing && existing.length > 0) {
        router.replace(`/(app)/chat/${existing[0].id}` as any);
        return;
      }

      // 2. Create new channel
      const { data: newChannel, error } = await supabase
        .from('chat_channels')
        .insert({
          org_id: user?.org_id,
          type: 'direct',
          name: contactName,
          participants: [user?.id, contactId]
        })
        .select('id')
        .single();

      if (error) throw error;
      
      router.replace(`/(app)/chat/${newChannel.id}` as any);
    } catch (err) {
      console.error(err);
      alert('Failed to start chat');
    }
  };

  const renderContact = ({ item }: { item: any }) => (
    <TouchableOpacity 
      style={styles.contactItem}
      onPress={() => startChat(item.id, `${item.first_name} ${item.last_name}`)}
    >
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{item.first_name[0]}</Text>
      </View>
      <View style={styles.contactInfo}>
        <Text style={styles.contactName}>{item.first_name} {item.last_name}</Text>
        <Text style={styles.contactRole}>{item.role.toUpperCase()}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>Cancel</Text>
        </TouchableOpacity>
        <Text style={styles.title}>New Chat</Text>
      </View>

      {isLoading ? (
        <ActivityIndicator style={{ marginTop: Spacing[10] }} color={Colors.accent} size="large" />
      ) : (
        <FlatList
          data={profiles}
          keyExtractor={(item) => item.id}
          renderItem={renderContact}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.emptyText}>No contacts found.</Text>}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.screenPaddingH,
    paddingTop: Spacing.safeAreaTop + Spacing[4],
    paddingBottom: Spacing[4],
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
  },
  backBtn: { marginRight: Spacing[4] },
  backText: { ...TextStyles.body, color: Colors.accent },
  title: { ...TextStyles.h3, color: Colors.textPrimary },
  list: { paddingBottom: 100 },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing[4],
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
  },
  avatar: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: Colors.accentSurface,
    justifyContent: 'center', alignItems: 'center',
    marginRight: Spacing[4],
  },
  avatarText: { ...TextStyles.h3, color: Colors.accent },
  contactInfo: { flex: 1 },
  contactName: { ...TextStyles.body, color: Colors.textPrimary, fontWeight: '600' },
  contactRole: { ...TextStyles.caption, color: Colors.textTertiary, marginTop: 2 },
  emptyText: { ...TextStyles.body, color: Colors.textTertiary, textAlign: 'center', marginTop: Spacing[10] },
});
