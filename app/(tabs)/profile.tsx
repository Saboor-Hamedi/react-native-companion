import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, StatusBar, Image, Pressable, TextInput, ActivityIndicator, Alert, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import { useTheme, borderRadius, shadows } from '@/constants/Theme';
import Feather from '@expo/vector-icons/Feather';
import WeeklyGoals from '@/features/education/WeeklyGoals';
import { loadCompletedLessons } from '@/features/education/LessonEngine';
import { useAuth } from '@/services/AuthContext';
import { getAuthHeaders } from '@/services/authHeaders';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import Constants from 'expo-constants';
import { HARDCODED_LESSONS } from '@/features/education/LessonData';
import { loadItem, STORAGE_KEYS } from '@/services/storage';
import Header from '@/components/ui/Header';
import TabScreenTransition from '@/components/ui/TabScreenTransition';
import { getApiBase } from '@/utils/apiBase';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';


export default function ProfileScreen() {
  const { colors, typography } = useTheme();
  const { user, updateUser, logout } = useAuth();
  const router = useRouter();
  
  const [completedCount, setCompletedCount] = useState<number>(0);
  const [savedCount, setSavedCount] = useState<number>(0);

  // Edit Profile State
  const [isEditModalVisible, setEditModalVisible] = useState(false);
  const [editName, setEditName] = useState('');
  const [editAvatar, setEditAvatar] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Populate edit state when opening modal (trimmed cleanly so no stray whitespace)
  const openEditModal = () => {
    if (user) {
      setEditName((user.fullName || '').trim());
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
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch(`${getApiBase()}/api/auth/profile`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          id: user.id,
          fullName: editName.trim(),
          avatarUrl: editAvatar
        })
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update profile');
      
      await updateUser(data.user, data.token);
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
    loadItem<string[]>(STORAGE_KEYS.BOOKMARKS, []).then((ids) => {
      if (isMounted) setSavedCount(ids.length);
    });
    return () => { isMounted = false; };
  }, []);

  return (
    <TabScreenTransition style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={colors.statusBarStyle} />
      <Header
        title={user ? "Profile" : "Account"}
        subtitle={user ? "Your reading activity & progress" : "Sign in to access your account."}
        rightNode={
          user ? (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  router.push('/settings');
                }}
                style={({ pressed }) => [
                  {
                    width: 38,
                    height: 38,
                    borderRadius: borderRadius.card,
                    backgroundColor: colors.surface,
                    borderWidth: 1,
                    borderColor: colors.border,
                    justifyContent: 'center',
                    alignItems: 'center',
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}
              >
                <Feather name="settings" size={18} color={colors.text} />
              </Pressable>
              <Pressable
                onPress={async () => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  await logout();
                  router.replace('/(tabs)');
                }}
                style={({ pressed }) => [
                  {
                    width: 38,
                    height: 38,
                    borderRadius: borderRadius.card,
                    backgroundColor: colors.surface,
                    borderWidth: 1,
                    borderColor: colors.border,
                    justifyContent: 'center',
                    alignItems: 'center',
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}
              >
                <Feather name="log-out" size={18} color={colors.error} />
              </Pressable>
            </View>
          ) : null
        }
      />

      {!user ? (
        <View style={styles.authGuard}>
          <Feather name="user" size={44} color={colors.textSecondary} style={{ marginBottom: 16 }} />
          <Text style={[styles.guardTitle, { color: colors.text, fontFamily: typography.fonts.serif }]}>
            Sign In Required
          </Text>
          <Text style={[styles.guardSubtitle, { color: colors.textSecondary }]}>
            Log in to view your profile, use Companion AI, and manage your account.
          </Text>
          <Pressable 
            style={[styles.guardBtn, { backgroundColor: colors.accent, borderRadius: borderRadius.card }]}
            onPress={() => router.push('/auth')}
          >
            <Text style={styles.guardBtnText}>Sign In / Register</Text>
          </Pressable>
        </View>
      ) : (
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Cover Banner & Profile Header */}
        <View style={[styles.coverSection, shadows.sm, { backgroundColor: colors.surface, borderColor: colors.border }]}>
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
            <View style={[styles.avatarCircle, shadows.md, { borderColor: colors.surface, backgroundColor: colors.primary }]}>
              <Image
                source={{ uri: user.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=400&auto=format&fit=crop' }}
                style={styles.avatarImage}
                resizeMode="cover"
              />
            </View>

            {/* Name on the right sidebar of the profile image */}
            <View style={styles.nameSidebar}>
              <Text style={[styles.userName, { color: colors.text, fontSize: 21, fontWeight: '800' }]} numberOfLines={1}>
                {user.fullName}
              </Text>
              
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                <View style={[styles.levelBadge, { backgroundColor: colors.surfaceMuted }]}>
                  <Feather name="award" size={13} color={colors.accent} style={{ marginRight: 6 }} />
                  <Text style={{ color: colors.text, fontWeight: '700', fontSize: 12 }}>
                    {user.role === 'admin' ? 'Administrator' : 'Reader'}
                  </Text>
                </View>
                
                <Pressable 
                  onPress={openEditModal} 
                  style={({ pressed }) => [styles.editBtn, { backgroundColor: colors.surfaceMuted }, pressed && { opacity: 0.6 }]}
                >
                  <Feather name="edit-2" size={15} color={colors.text} />
                </Pressable>
              </View>
            </View>
          </View>
        </View>

        {/* Stats */}
        <View style={styles.statsGrid}>
          <View style={[styles.statBox, shadows.sm, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Feather name="book-open" size={19} color={colors.accent} style={{ marginBottom: 8 }} />
            <Text style={[styles.statNum, { color: colors.text, fontSize: typography.sizes.xl, fontWeight: typography.weights.bold }]}>
              {completedCount} / {HARDCODED_LESSONS.length}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Lessons Mastered</Text>
          </View>

          <View style={[styles.statBox, shadows.sm, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Feather name="bookmark" size={19} color={colors.text} style={{ marginBottom: 8 }} />
            <Text style={[styles.statNum, { color: colors.text, fontSize: typography.sizes.xl, fontWeight: typography.weights.bold }]}>
              {savedCount}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Saved Posts</Text>
          </View>
        </View>

        <View style={[styles.goalsSection, shadows.sm, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <WeeklyGoals />
        </View>

        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.push('/settings');
          }}
          style={({ pressed }) => [styles.prefCard, shadows.sm, { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.85 : 1 }]}
        >
          <View style={styles.prefRow}>
            <View style={[styles.prefIcon, { backgroundColor: colors.surfaceMuted, borderRadius: borderRadius.card }]}>
              <Feather name="sliders" size={18} color={colors.text} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.prefTitle, { color: colors.text }]}>Companion Settings</Text>
              <Text style={[styles.prefSub, { color: colors.textSecondary }]}>Theme, PayPal billing, privacy & security.</Text>
            </View>
            <Feather name="chevron-right" size={18} color={colors.textSecondary} />
          </View>
        </Pressable>
      </ScrollView>
      )}

      {/* Edit Profile Modal — fully theme-aware across Light, Warm & Dark */}
      <Modal visible={isEditModalVisible} animationType="slide" transparent={true} onRequestClose={() => setEditModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setEditModalVisible(false)} />
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ justifyContent: 'flex-end', flex: 1 }} pointerEvents="box-none">
            <View
              style={[
                styles.modalContent,
                {
                  backgroundColor: colors.surface,
                  borderTopColor: colors.border,
                  borderLeftColor: colors.border,
                  borderRightColor: colors.border,
                },
              ]}
            >
              {/* Drag Handle */}
              <View style={[styles.sheetHandle, { backgroundColor: colors.border }]} />

              <View style={styles.modalHeader}>
                <View>
                  <Text style={[styles.modalTitle, { color: colors.text, fontFamily: typography.fonts.serif }]}>
                    Edit Profile
                  </Text>
                  <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
                    Update your display name and photo
                  </Text>
                </View>
                <Pressable
                  onPress={() => setEditModalVisible(false)}
                  style={({ pressed }) => [
                    styles.closeModalBtn,
                    { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                    pressed && { opacity: 0.6 },
                  ]}
                >
                  <Feather name="x" size={18} color={colors.text} />
                </Pressable>
              </View>

              {/* Avatar Preview & Picker */}
              <View style={[styles.modalAvatarRow, { backgroundColor: colors.background, borderColor: colors.border }]}>
                <View style={[styles.modalAvatarCircle, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
                  {editAvatar ? (
                    <Image source={{ uri: editAvatar }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                  ) : (
                    <Feather name="user" size={26} color={colors.textSecondary} />
                  )}
                </View>
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={[styles.avatarHintTitle, { color: colors.text }]}>Profile Photo</Text>
                  <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                    <Pressable
                      onPress={handlePickAvatar}
                      style={({ pressed }) => [
                        styles.avatarActionBtn,
                        { backgroundColor: colors.surface, borderColor: colors.border },
                        pressed && { opacity: 0.75 },
                      ]}
                    >
                      <Feather name="camera" size={13} color={colors.text} />
                      <Text style={[styles.avatarActionText, { color: colors.text }]}>
                        {editAvatar ? 'Change' : 'Upload'}
                      </Text>
                    </Pressable>
                    {editAvatar ? (
                      <Pressable
                        onPress={() => setEditAvatar('')}
                        style={({ pressed }) => [
                          styles.avatarActionBtn,
                          { backgroundColor: 'rgba(239,68,68,0.1)', borderColor: 'rgba(239,68,68,0.28)' },
                          pressed && { opacity: 0.75 },
                        ]}
                      >
                        <Feather name="trash-2" size={13} color={colors.error} />
                        <Text style={[styles.avatarActionText, { color: colors.error }]}>Remove</Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              </View>

              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>FULL NAME</Text>
              <TextInput
                style={[
                  styles.modalInput,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
                value={editName}
                onChangeText={setEditName}
                placeholder="Enter your name"
                placeholderTextColor={colors.textSecondary}
                autoCorrect={false}
                returnKeyType="done"
              />

              <Pressable
                style={({ pressed }) => [
                  styles.saveBtn,
                  { backgroundColor: colors.accent },
                  pressed && { transform: [{ scale: 0.985 }], opacity: 0.92 },
                  isSaving && { opacity: 0.7 },
                ]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  handleSaveProfile();
                }}
                disabled={isSaving}
              >
                {isSaving ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveBtnText}>Save Changes</Text>
                )}
              </Pressable>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </TabScreenTransition>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: 5,
    paddingTop: 5,
    paddingBottom: 112,
    gap: 8,
    width: '100%',
    maxWidth: 740,
    alignSelf: 'center',
  },
  coverSection: {
    borderRadius: borderRadius.card,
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
    ...StyleSheet.absoluteFill,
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
    borderRadius: borderRadius.card,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.52)',
  },
  modalContent: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 34,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.14,
    shadowRadius: 14,
    elevation: 10,
  },
  sheetHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
  },
  modalSubtitle: {
    fontSize: 12.5,
    marginTop: 2,
  },
  closeModalBtn: {
    width: 34,
    height: 34,
    borderRadius: borderRadius.card,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalAvatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 12,
    borderRadius: borderRadius.card,
    borderWidth: 1,
    marginBottom: 18,
  },
  modalAvatarCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1.5,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarHintTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  avatarActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: borderRadius.card,
    borderWidth: 1,
  },
  avatarActionText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
    marginBottom: 7,
  },
  modalInput: {
    height: 48,
    borderWidth: 1,
    borderRadius: borderRadius.card,
    paddingHorizontal: 14,
    fontSize: 15,
    marginBottom: 20,
  },
  saveBtn: {
    height: 50,
    borderRadius: borderRadius.card,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  levelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: borderRadius.card,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  statBox: {
    flex: 1,
    borderRadius: borderRadius.card,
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
    borderRadius: borderRadius.card,
    padding: 20,
    borderWidth: 1,
  },
  prefCard: {
    borderRadius: borderRadius.card,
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
