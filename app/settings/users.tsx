import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  Image,
  ActivityIndicator,
} from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { useTheme, borderRadius } from '@/constants/Theme';
import { useAuth } from '@/services/AuthContext';
import { getAuthHeaders } from '@/services/authHeaders';
import { getApiBase } from '@/utils/apiBase';
import { isAdmin, normalizeRole, ROLE_META, UserRole } from '@/utils/roles';
import { addNotification } from '@/services/notificationStore';
import { SettingsScreenShell } from '@/components/settings/SettingsLayout';

interface ManagedUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  avatarUrl?: string;
  createdAt?: string;
}

const ROLE_OPTIONS: UserRole[] = ['reader', 'manager', 'admin'];
const FILTER_OPTIONS: ('all' | UserRole)[] = ['all', 'admin', 'manager', 'reader'];

export default function ManageUsersScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();

  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchUsers = useCallback(async () => {
    if (!user?.id || !isAdmin(user)) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(
        `${getApiBase()}/api/admin/users?adminId=${encodeURIComponent(user.id)}`,
        { headers }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not load users');
      setUsers(
        (data.users || []).map((u: any) => ({
          ...u,
          role: normalizeRole(u.role),
        }))
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to load users right now.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleChangeRole = async (target: ManagedUser, nextRole: UserRole) => {
    if (!user?.id || target.role === nextRole || updatingId) return;
    if (target.id === user.id && nextRole !== 'admin') {
      setErrorMsg('You cannot demote your own admin account.');
      return;
    }

    setUpdatingId(target.id);
    setErrorMsg('');
    Haptics.selectionAsync();

    try {
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch(`${getApiBase()}/api/admin/users`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          adminId: user.id,
          targetUserId: target.id,
          role: nextRole,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to update role');

      setUsers((prev) =>
        prev.map((u) => (u.id === target.id ? { ...u, role: normalizeRole(data.user?.role || nextRole) } : u))
      );
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      addNotification(
        'Role Updated',
        `${target.fullName} is now ${ROLE_META[nextRole].label}.`,
        'shield',
        ROLE_META[nextRole].color
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not update role.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
      );
    });
  }, [users, search, roleFilter]);

  const counts = useMemo(() => {
    return {
      all: users.length,
      admin: users.filter((u) => u.role === 'admin').length,
      manager: users.filter((u) => u.role === 'manager').length,
      reader: users.filter((u) => u.role === 'reader').length,
    };
  }, [users]);

  if (!isAdmin(user)) {
    return (
      <SettingsScreenShell title="Manage Users" subtitle="Admin access required">
        <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Feather name="lock" size={28} color={colors.textSecondary} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>Admin Access Only</Text>
          <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
            Only administrators can promote or demote user roles.
          </Text>
        </View>
      </SettingsScreenShell>
    );
  }

  return (
    <SettingsScreenShell
      title="Manage Users"
      subtitle="Promote to Admin or Manager, or demote to Reader"
    >
      {/* Role Legend */}
      <View
        style={[
          styles.legendCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        {ROLE_OPTIONS.map((roleKey) => {
          const meta = ROLE_META[roleKey];
          return (
            <View key={roleKey} style={styles.legendRow}>
              <View style={[styles.legendDot, { backgroundColor: meta.color }]} />
              <Text style={[styles.legendText, { color: colors.textSecondary }]}>
                <Text style={{ color: colors.text, fontWeight: '700' }}>{meta.label}: </Text>
                {meta.description}
              </Text>
            </View>
          );
        })}
      </View>

      {/* Search Input */}
      <View
        style={[
          styles.searchBox,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Feather name="search" size={16} color={colors.textSecondary} />
        <TextInput
          style={[styles.searchInput, { color: colors.text }]}
          placeholder="Search by name or email..."
          placeholderTextColor={colors.textSecondary}
          value={search}
          onChangeText={setSearch}
          autoCapitalize="none"
        />
        {search.length > 0 && (
          <Pressable onPress={() => setSearch('')} hitSlop={8}>
            <Feather name="x" size={16} color={colors.textSecondary} />
          </Pressable>
        )}
      </View>

      {/* Role Filter Pills */}
      <View style={styles.filterRow}>
        {FILTER_OPTIONS.map((f) => {
          const active = roleFilter === f;
          const label = f === 'all' ? 'All' : ROLE_META[f].label;
          return (
            <Pressable
              key={f}
              onPress={() => {
                Haptics.selectionAsync();
                setRoleFilter(f);
              }}
              style={[
                styles.filterPill,
                {
                  backgroundColor: active ? colors.primary : colors.surface,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  { color: active ? colors.textInverse : colors.textSecondary },
                ]}
              >
                {label} ({counts[f]})
              </Text>
            </Pressable>
          );
        })}
      </View>

      {errorMsg ? (
        <View style={styles.errorBanner}>
          <Feather name="alert-circle" size={15} color="#DC2626" />
          <Text style={styles.errorText}>{errorMsg}</Text>
        </View>
      ) : null}

      {loading ? (
        <View style={{ paddingVertical: 40, alignItems: 'center' }}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : filteredUsers.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Feather name="users" size={28} color={colors.textSecondary} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No Users Found</Text>
          <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
            Try a different search term or role filter.
          </Text>
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          {filteredUsers.map((item) => {
            const isSelf = item.id === user?.id;
            const busy = updatingId === item.id;
            const roleMeta = ROLE_META[item.role];
            const initials = (item.fullName || 'R')
              .split(' ')
              .map((p) => p[0])
              .join('')
              .slice(0, 2)
              .toUpperCase();

            return (
              <View
                key={item.id}
                style={[
                  styles.userCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={styles.userTopRow}>
                  <View
                    style={[
                      styles.avatar,
                      { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                    ]}
                  >
                    {item.avatarUrl ? (
                      <Image source={{ uri: item.avatarUrl }} style={styles.avatarImg} />
                    ) : (
                      <Text style={[styles.avatarInitials, { color: colors.text }]}>{initials}</Text>
                    )}
                  </View>

                  <View style={{ flex: 1 }}>
                    <View style={styles.nameLine}>
                      <Text style={[styles.userName, { color: colors.text }]} numberOfLines={1}>
                        {item.fullName}
                      </Text>
                      {isSelf && (
                        <View style={[styles.youPill, { backgroundColor: colors.surfaceMuted }]}>
                          <Text style={[styles.youPillText, { color: colors.textSecondary }]}>YOU</Text>
                        </View>
                      )}
                    </View>
                    <Text style={[styles.userEmail, { color: colors.textSecondary }]} numberOfLines={1}>
                      {item.email}
                    </Text>
                  </View>

                  <View style={[styles.roleBadge, { backgroundColor: `${roleMeta.color}18` }]}>
                    <Text style={[styles.roleBadgeText, { color: roleMeta.color }]}>
                      {roleMeta.label.toUpperCase()}
                    </Text>
                  </View>
                </View>

                {/* Role Switcher */}
                <View style={[styles.roleSwitcher, { backgroundColor: colors.surfaceMuted }]}>
                  {ROLE_OPTIONS.map((r) => {
                    const selected = item.role === r;
                    const disabled = busy || (isSelf && r !== 'admin');
                    return (
                      <Pressable
                        key={r}
                        disabled={disabled}
                        onPress={() => handleChangeRole(item, r)}
                        style={[
                          styles.roleBtn,
                          selected && {
                            backgroundColor: colors.surface,
                            borderColor: ROLE_META[r].color,
                          },
                          disabled && !selected && { opacity: 0.4 },
                        ]}
                      >
                        {busy && selected ? (
                          <ActivityIndicator size="small" color={colors.accent} />
                        ) : (
                          <Text
                            style={[
                              styles.roleBtnText,
                              {
                                color: selected ? ROLE_META[r].color : colors.textSecondary,
                                fontWeight: selected ? '800' : '600',
                              },
                            ]}
                          >
                            {ROLE_META[r].label}
                          </Text>
                        )}
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            );
          })}
        </View>
      )}
    </SettingsScreenShell>
  );
}

const styles = StyleSheet.create({
  legendCard: {
    borderRadius: borderRadius.card,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
    gap: 6,
    marginBottom: 14,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 12,
    flex: 1,
    lineHeight: 17,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderWidth: 1,
    borderRadius: borderRadius.card,
    paddingHorizontal: 12,
    height: 42,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    height: '100%',
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 14,
  },
  filterPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.card,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(239,68,68,0.12)',
    borderColor: 'rgba(239,68,68,0.35)',
    borderWidth: 1,
    borderRadius: borderRadius.card,
    padding: 10,
    marginBottom: 12,
  },
  errorText: {
    color: '#DC2626',
    fontSize: 12.5,
    fontWeight: '600',
    flex: 1,
  },
  emptyCard: {
    borderRadius: borderRadius.card,
    borderWidth: 1,
    padding: 32,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  emptySub: {
    fontSize: 13,
    textAlign: 'center',
  },
  userCard: {
    borderRadius: borderRadius.card,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
    gap: 11,
  },
  userTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  avatarInitials: {
    fontSize: 14,
    fontWeight: '800',
  },
  nameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  userName: {
    fontSize: 14.5,
    fontWeight: '700',
    flexShrink: 1,
  },
  youPill: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  youPillText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  userEmail: {
    fontSize: 12,
    marginTop: 1,
  },
  roleBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: borderRadius.card,
  },
  roleBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  roleSwitcher: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: borderRadius.card,
    gap: 4,
  },
  roleBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  roleBtnText: {
    fontSize: 12,
  },
});
