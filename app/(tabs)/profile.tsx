import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, StatusBar, Image, Pressable, TextInput, ActivityIndicator, Alert, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import { useTheme, borderRadius, shadows } from '@/constants/Theme';
import Feather from '@expo/vector-icons/Feather';
import WeeklyGoals from '@/features/education/WeeklyGoals';
import { loadCompletedLessons } from '@/features/education/LessonEngine';
import { useAuth } from '@/services/AuthContext';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import Constants from 'expo-constants';
import { HARDCODED_LESSONS } from '@/features/education/LessonData';
import { loadEvents } from '@/features/calendar/MemoryManager';
import Header from '@/components/ui/Header';
import { getApiBase } from '@/utils/apiBase';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';


export default function ProfileScreen() {
  const { colors, typography } = useTheme();
  const { user, updateUser } = useAuth();
  const router = useRouter();
  
  const [completedCount, setCompletedCount] = useState<number>(0);
  const [eventsCount, setEventsCount] = useState<number>(0);

  // Edit Profile State
  const [isEditModalVisible, setEditModalVisible] = useState(false);
  const [editName, setEditName] = useState('');
  const [editAvatar, setEditAvatar] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Populate edit state when opening modal
  const openEditModal = () => {
    if (user) {
      setEditName(user.fullName || '');
      setEditAvatar(user.avatarUrl || '');
    }
    setEditModalVisible(true);
  };

  const handlePickAvatar = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.2,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      const mimeType = result.assets[0].mimeType || 'image/jpeg';
      setEditAvatar(`data:${mimeType};base64,${result.assets[0].base64}`);
    }
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    setIsSaving(true);
    try {
      const res = await fetch(`${getApiBase()}/api/auth/profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: user.id,
          fullName: editName,
          avatarUrl: editAvatar
        })
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update profile');
      
      await updateUser(data.user);
      setEditModalVisible(false);
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    loadCompletedLessons().then((ids) => {
      if (isMounted) setCompletedCount(ids.length);
    });
    loadEvents().then((evts) => {
      if (isMounted) setEventsCount(evts.length);
    });
    return () => { isMounted = false; };
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <Header title={user ? "Your Profile & Goals" : "Account"} subtitle={user ? "Track weekly consistency and achievements." : ""} />

      {!user ? (
        <View style={styles.authGuard}>
          <Feather name="user-x" size={48} color={colors.textSecondary} style={{ marginBottom: 16 }} />
          <Text style={[styles.guardTitle, { color: colors.text, fontFamily: typography.fonts.serif }]}>
            Sign In Required
          </Text>
          <Text style={[styles.guardSubtitle, { color: colors.textSecondary }]}>
            Log in to view your profile, track your reading goals, and manage your account.
          </Text>
          <Pressable 
            style={[styles.guardBtn, { backgroundColor: colors.primary }]}
            onPress={() => router.push('/auth')}
          >
            <Text style={styles.guardBtnText}>Sign In / Register</Text>
          </Pressable>
        </View>
      ) : (
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Cover Banner & Profile Header */}
        <View style={[styles.coverSection, shadows.sm, { borderColor: colors.border }]}>
          {/* Background Image Banner */}
          <View style={styles.bannerContainer}>
            <Image
              source={{ uri: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1000&auto=format&fit=crop' }}
              style={styles.bannerImage}
              resizeMode="cover"
            />
            <LinearGradient
              colors={['transparent', 'rgba(15,23,42,0.45)']}
              style={StyleSheet.absoluteFill}
            />
          </View>

          {/* Profile Image & Right Sidebar Name */}
          <View style={styles.profileRow}>
            {/* Round Profile Image on Bottom Left */}
            <View style={[styles.avatarCircle, shadows.md, { borderColor: '#FFFFFF', backgroundColor: colors.primary }]}>
              <Image
                source={{ uri: user.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=400&auto=format&fit=crop' }}
                style={styles.avatarImage}
                resizeMode="cover"
              />
            </View>

            {/* Name on the right sidebar of the profile image */}
            <View style={styles.nameSidebar}>
              <Text style={[styles.userName, { color: '#0F172A', fontSize: 22, fontWeight: '800' }]} numberOfLines={1}>
                {user.fullName}
              </Text>
              
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                <View style={styles.levelBadge}>
                  <Feather name="award" size={14} color="#2563EB" style={{ marginRight: 6 }} />
                  <Text style={{ color: '#2563EB', fontWeight: '700', fontSize: 12 }}>
                    {user.role === 'admin' ? 'Administrator' : 'Reader'}
                  </Text>
                </View>
                
                <Pressable 
                  onPress={openEditModal} 
                  style={({ pressed }) => [styles.editBtn, pressed && { opacity: 0.6 }]}
                >
                  <Feather name="edit-2" size={16} color="#475569" />
                </Pressable>
              </View>
            </View>
          </View>
        </View>

        {/* Other things appearing under background image and profile header */}
        <View style={styles.statsGrid}>
          <View style={[styles.statBox, shadows.sm, { borderColor: colors.border }]}>
            <Feather name="book-open" size={20} color="#0D9488" style={{ marginBottom: 8 }} />
            <Text style={[styles.statNum, { color: colors.text, fontSize: typography.sizes.xl, fontWeight: typography.weights.bold }]}>
              {completedCount} / {HARDCODED_LESSONS.length}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Lessons Mastered</Text>
          </View>

          <View style={[styles.statBox, shadows.sm, { borderColor: colors.border }]}>
            <Feather name="calendar" size={20} color="#3B82F6" style={{ marginBottom: 8 }} />
            <Text style={[styles.statNum, { color: colors.text, fontSize: typography.sizes.xl, fontWeight: typography.weights.bold }]}>
              {eventsCount}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Saved Calendar Events</Text>
          </View>
        </View>

        <View style={[styles.goalsSection, shadows.sm, { borderColor: colors.border }]}>
          <WeeklyGoals />
        </View>

        <View style={[styles.prefCard, shadows.sm, { borderColor: colors.border }]}>
          <View style={styles.prefRow}>
            <View style={[styles.prefIcon, { backgroundColor: '#F3E8FF' }]}>
              <Feather name="bell" size={18} color="#8B5CF6" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.prefTitle, { color: colors.text }]}>Scheduled Alert Reminders</Text>
              <Text style={[styles.prefSub, { color: colors.textSecondary }]}>Reminders trigger strictly at scheduled times.</Text>
            </View>
            <View style={[styles.badgeActive, { backgroundColor: '#ECFDF5' }]}>
              <Text style={{ color: '#10B981', fontWeight: '700', fontSize: 12 }}>Enabled</Text>
            </View>
          </View>
        </View>
      </ScrollView>
      )}

      {/* Edit Profile Modal */}
      <Modal visible={isEditModalVisible} animationType="slide" transparent={true} onRequestClose={() => setEditModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setEditModalVisible(false)} />
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ justifyContent: 'flex-end', flex: 1 }} pointerEvents="box-none">
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Profile</Text>
              <Pressable onPress={() => setEditModalVisible(false)} style={({ pressed }) => [styles.closeModalBtn, pressed && { opacity: 0.5 }]}>
                <Feather name="x" size={24} color="#0F172A" />
              </Pressable>
            </View>
            
            <Text style={styles.inputLabel}>Full Name</Text>
            <TextInput
              style={[styles.modalInput, { borderColor: colors.border, color: colors.text }]}
              value={editName}
              onChangeText={setEditName}
              placeholder="Your name"
            />
            
            <Text style={styles.inputLabel}>Avatar Image</Text>
            <Pressable onPress={handlePickAvatar} style={{ padding: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 12, alignItems: 'center', backgroundColor: '#F8FAFC', flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 20 }}>
              <Feather name="image" size={18} color={colors.textSecondary} />
              <Text style={{ color: colors.textSecondary, fontWeight: '600' }}>{editAvatar ? 'Change Avatar Image' : 'Select from Camera Roll'}</Text>
            </Pressable>
            {editAvatar ? (
              <View style={{ alignItems: 'center', marginBottom: 20 }}>
                <Image source={{ uri: editAvatar }} style={{ width: 80, height: 80, borderRadius: 40 }} />
              </View>
            ) : null}
            
            <Pressable
              style={({ pressed }) => [
                styles.saveBtn,
                pressed && { transform: [{ scale: 0.98 }] }
              ]}
              onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); handleSaveProfile(); }}
              disabled={isSaving}
            >
              {isSaving ? <ActivityIndicator color="#FFF" /> : <Text style={styles.saveBtnText}>Save Changes</Text>}
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </View>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 120,
    gap: 16,
  },
  coverSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  bannerContainer: {
    height: 140,
    width: '100%',
    position: 'relative',
  },
  bannerImage: {
    width: '100%',
    height: '100%',
  },
  bannerOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.1)',
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 22,
    paddingTop: 8,
  },
  avatarCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 4,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    marginTop: -46,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  nameSidebar: {
    flex: 1,
    justifyContent: 'center',
  },
  streakText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  authGuard: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    marginTop: -80,
  },
  guardTitle: {
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 8,
  },
  guardSubtitle: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  guardBtn: {
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  guardBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
  },
  userName: {
    marginBottom: 4,
  },
  userHandle: {
    fontSize: 14,
    marginBottom: 8,
  },
  editBtn: {
    marginLeft: 12,
    padding: 8,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    paddingBottom: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
  },
  closeModalBtn: {
    padding: 4,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 8,
  },
  modalInput: {
    height: 52,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    marginBottom: 20,
  },
  saveBtn: {
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  saveBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
  },
  levelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.xl,
    padding: 18,
    borderWidth: 1,
  },
  statNum: {
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  goalsSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.xl,
    padding: 20,
    borderWidth: 1,
  },
  prefCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.xl,
    padding: 18,
    borderWidth: 1,
  },
  prefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  prefIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  prefTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  prefSub: {
    fontSize: 13,
    marginTop: 2,
  },
  badgeActive: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
});
