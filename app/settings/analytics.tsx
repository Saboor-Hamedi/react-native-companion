import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, Image, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { useTheme, borderRadius } from '@/constants/Theme';
import { useAuth } from '@/services/AuthContext';
import { getAuthHeaders } from '@/services/authHeaders';
import { getApiBase } from '@/utils/apiBase';
import { formatCount, formatPrice, getThumbnailColors, timeAgo } from '@/utils/posts';
import { useResponsive } from '@/components/ui/ResponsiveContainer';
import { SettingsScreenShell, SettingsSection } from '@/components/settings/SettingsLayout';

interface AnalyticsPayload {
  summary: {
    totalUsers: number;
    adminCount: number;
    readerCount: number;
    totalPosts: number;
    paidPostsCount: number;
    freePostsCount: number;
    totalLikes: number;
    totalPurchases: number;
    totalRevenue: number;
  };
  mostPurchasedPosts: {
    id: string;
    title: string;
    category: string;
    price: number;
    author: string;
    coverImage?: string | null;
    thumbnailStyle?: string | null;
    purchasesCount: number;
    revenue: number;
  }[];
  topLikedPosts: {
    id: string;
    title: string;
    category: string;
    likes: number;
    price: number;
    author: string;
    coverImage?: string | null;
    thumbnailStyle?: string | null;
  }[];
  recentUsers: {
    id: string;
    fullName: string;
    email: string;
    role: string;
    avatarUrl?: string | null;
    createdAt: string;
  }[];
}

export default function AdminAnalyticsScreen() {
  const router = useRouter();
  const { colors, typography } = useTheme();
  const { user } = useAuth();
  const { kpiColumns } = useResponsive();

  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchAnalytics = useCallback(async () => {
    if (!user?.id) return;
    setError('');
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`${getApiBase()}/api/admin/analytics?userId=${user.id}`, {
        headers,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not load analytics.');
      setData(json);
    } catch (err: any) {
      setError(err?.message || 'Failed to load analytics.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchAnalytics();
  };

  if (user?.role !== 'admin') {
    return (
      <SettingsScreenShell title="Admin Analytics" maxWidth={960}>
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Feather name="lock" size={32} color={colors.textSecondary} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>Admin Access Only</Text>
          <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
            Performance metrics are restricted to Companion administrators.
          </Text>
        </View>
      </SettingsScreenShell>
    );
  }

  const cardWidth = kpiColumns === 4 ? '23.8%' : '48.2%';

  const kpis = data
    ? [
        {
          label: 'Total Users',
          value: formatCount(data.summary.totalUsers),
          sub: `${data.summary.readerCount} readers · ${data.summary.adminCount} admin`,
          icon: 'users' as const,
          tint: '#2563EB',
        },
        {
          label: 'Total Posts',
          value: formatCount(data.summary.totalPosts),
          sub: `${data.summary.paidPostsCount} paid · ${data.summary.freePostsCount} free`,
          icon: 'file-text' as const,
          tint: '#7C3AED',
        },
        {
          label: 'Total Likes',
          value: formatCount(data.summary.totalLikes),
          sub: 'Across all published posts',
          icon: 'heart' as const,
          tint: colors.accent,
        },
        {
          label: 'PayPal Revenue',
          value: `$${data.summary.totalRevenue.toFixed(2)}`,
          sub: `${formatCount(data.summary.totalPurchases)} completed sales`,
          icon: 'dollar-sign' as const,
          tint: '#059669',
        },
      ]
    : [];

  return (
    <SettingsScreenShell
      title="App Performance"
      subtitle="Live Supabase metrics"
      maxWidth={960}
      refreshing={refreshing}
      onRefresh={handleRefresh}
    >
      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={{ color: colors.textSecondary, marginTop: 10, fontSize: 13 }}>
            Loading live analytics...
          </Text>
        </View>
      ) : error ? (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Feather name="alert-triangle" size={32} color={colors.error} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>Unable to Load Metrics</Text>
          <Text style={[styles.emptySub, { color: colors.textSecondary }]}>{error}</Text>
          <Pressable
            onPress={() => {
              setLoading(true);
              fetchAnalytics();
            }}
            style={[styles.retryBtn, { backgroundColor: colors.accent }]}
          >
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      ) : data ? (
        <>
          {/* Responsive KPI Grid (2 cols phone, 4 cols tablet/desktop) */}
          <View style={styles.kpiGrid}>
            {kpis.map((kpi) => (
              <View
                key={kpi.label}
                style={[
                  styles.kpiCard,
                  {
                    width: cardWidth,
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={[styles.kpiIcon, { backgroundColor: `${kpi.tint}18` }]}>
                  <Feather name={kpi.icon} size={16} color={kpi.tint} />
                </View>
                <Text style={[styles.kpiValue, { color: colors.text }]}>{kpi.value}</Text>
                <Text style={[styles.kpiLabel, { color: colors.text }]}>{kpi.label}</Text>
                <Text style={[styles.kpiSub, { color: colors.textSecondary }]} numberOfLines={1}>
                  {kpi.sub}
                </Text>
              </View>
            ))}
          </View>

          {/* Most Purchased Posts */}
          <SettingsSection title="MOST PURCHASED POSTS">
            {data.mostPurchasedPosts.length === 0 ? (
              <View style={styles.innerEmpty}>
                <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                  No completed PayPal purchases yet.
                </Text>
              </View>
            ) : (
              data.mostPurchasedPosts.map((post, idx) => (
                <Pressable
                  key={post.id}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    router.push(`/post/${post.id}`);
                  }}
                  style={({ pressed }) => [
                    styles.rankRow,
                    idx < data.mostPurchasedPosts.length - 1 && {
                      borderBottomWidth: 1,
                      borderBottomColor: colors.border,
                    },
                    pressed && { opacity: 0.75 },
                  ]}
                >
                  <Text style={[styles.rankNum, { color: colors.textSecondary }]}>#{idx + 1}</Text>
                  {post.coverImage ? (
                    <Image source={{ uri: post.coverImage }} style={styles.postThumb} />
                  ) : (
                    <LinearGradient
                      colors={getThumbnailColors(post.thumbnailStyle || undefined)}
                      style={styles.postThumb}
                    />
                  )}
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.rankTitle,
                        { color: colors.text, fontFamily: typography.fonts.serif },
                      ]}
                      numberOfLines={1}
                    >
                      {post.title}
                    </Text>
                    <Text style={[styles.rankSub, { color: colors.textSecondary }]}>
                      {post.purchasesCount} sale{post.purchasesCount === 1 ? '' : 's'} ·{' '}
                      {formatPrice(post.price)} each
                    </Text>
                  </View>
                  <View style={[styles.metricBadge, { backgroundColor: 'rgba(16,185,129,0.14)' }]}>
                    <Text style={{ color: '#059669', fontSize: 12, fontWeight: '800' }}>
                      ${post.revenue.toFixed(2)}
                    </Text>
                  </View>
                </Pressable>
              ))
            )}
          </SettingsSection>

          {/* Most Liked / Popular Posts */}
          <SettingsSection title="MOST LIKED & POPULAR POSTS">
            {data.topLikedPosts.length === 0 ? (
              <View style={styles.innerEmpty}>
                <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                  No posts published yet.
                </Text>
              </View>
            ) : (
              data.topLikedPosts.map((post, idx) => (
                <Pressable
                  key={post.id}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    router.push(`/post/${post.id}`);
                  }}
                  style={({ pressed }) => [
                    styles.rankRow,
                    idx < data.topLikedPosts.length - 1 && {
                      borderBottomWidth: 1,
                      borderBottomColor: colors.border,
                    },
                    pressed && { opacity: 0.75 },
                  ]}
                >
                  <Text style={[styles.rankNum, { color: colors.textSecondary }]}>#{idx + 1}</Text>
                  {post.coverImage ? (
                    <Image source={{ uri: post.coverImage }} style={styles.postThumb} />
                  ) : (
                    <LinearGradient
                      colors={getThumbnailColors(post.thumbnailStyle || undefined)}
                      style={styles.postThumb}
                    />
                  )}
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.rankTitle,
                        { color: colors.text, fontFamily: typography.fonts.serif },
                      ]}
                      numberOfLines={1}
                    >
                      {post.title}
                    </Text>
                    <Text style={[styles.rankSub, { color: colors.textSecondary }]}>
                      {post.author} · {post.category}
                    </Text>
                  </View>
                  <View style={styles.likeStat}>
                    <Feather name="heart" size={13} color={colors.accent} />
                    <Text style={[styles.likeStatText, { color: colors.text }]}>
                      {formatCount(post.likes)}
                    </Text>
                  </View>
                </Pressable>
              ))
            )}
          </SettingsSection>
        </>
      ) : null}
    </SettingsScreenShell>
  );
}

const styles = StyleSheet.create({
  loadingWrap: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  emptyCard: {
    alignItems: 'center',
    padding: 32,
    borderRadius: borderRadius.card,
    borderWidth: 1,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  emptySub: {
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
  },
  retryBtn: {
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: borderRadius.card,
  },
  retryText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  kpiCard: {
    borderRadius: borderRadius.card,
    borderWidth: 1,
    padding: 14,
    gap: 4,
  },
  kpiIcon: {
    width: 32,
    height: 32,
    borderRadius: borderRadius.card,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  kpiLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  kpiSub: {
    fontSize: 11,
    marginTop: 1,
  },
  innerEmpty: {
    padding: 20,
    alignItems: 'center',
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  rankNum: {
    width: 24,
    fontSize: 12.5,
    fontWeight: '800',
  },
  postThumb: {
    width: 42,
    height: 42,
    borderRadius: 4,
  },
  rankTitle: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  rankSub: {
    fontSize: 12,
    marginTop: 2,
  },
  metricBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.card,
  },
  likeStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  likeStatText: {
    fontSize: 13,
    fontWeight: '700',
  },
  userAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  userName: {
    fontSize: 14,
    fontWeight: '700',
  },
  roleTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
});
