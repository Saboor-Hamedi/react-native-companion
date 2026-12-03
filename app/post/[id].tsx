import React, { useEffect, useState, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Image, Pressable,
  StatusBar, ActivityIndicator, Share, Alert, Animated
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '@/constants/Theme';
import { getPostById, Post, toggleLikePost, purchasePost } from '@/features/posts/PostManager';
import { useAuth } from '@/services/AuthContext';
import { LinearGradient } from 'expo-linear-gradient';
import Feather from '@expo/vector-icons/Feather';
import MarkdownText from '@/components/ui/MarkdownText';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const THUMBNAIL_STYLES = [
  { id: 'gradient-blue', colors: ['#4FACFE', '#00F2FE'] as [string, string] },
  { id: 'gradient-orange', colors: ['#FA709A', '#FEE140'] as [string, string] },
  { id: 'gradient-purple', colors: ['#667EEA', '#764BA2'] as [string, string] },
  { id: 'gradient-green', colors: ['#43E97B', '#38F9D7'] as [string, string] },
  { id: 'solid-dark', colors: ['#0F172A', '#1E293B'] as [string, string] },
];

const HERO_HEIGHT = 320;

export default function PostReader() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors, typography } = useTheme();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();

  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [localLikes, setLocalLikes] = useState(0);
  const [hasLiked, setHasLiked] = useState(false);

  const [contentHeight, setContentHeight] = useState(1);
  const [scrollViewHeight, setScrollViewHeight] = useState(1);

  // Parallax scroll value
  const scrollY = useRef(new Animated.Value(0)).current;

  const heroTranslate = scrollY.interpolate({
    inputRange: [-HERO_HEIGHT, 0, HERO_HEIGHT],
    outputRange: [HERO_HEIGHT / 2, 0, -HERO_HEIGHT / 3],
    extrapolate: 'clamp',
  });

  const heroScale = scrollY.interpolate({
    inputRange: [-HERO_HEIGHT, 0],
    outputRange: [1.5, 1],
    extrapolate: 'clamp',
  });

  const headerOpacity = scrollY.interpolate({
    inputRange: [HERO_HEIGHT - 80, HERO_HEIGHT - 40],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  useEffect(() => {
    async function load() {
      if (id) {
        const p = await getPostById(id, user?.id);
        if (p) {
          setPost(p);
          setLocalLikes(p.likes);
          setHasLiked(p.isLiked || false);
        }
      }
      setLoading(false);
    }
    load();
  }, [id, user]);

  const handlePurchase = async () => {
    if (!user || !post) return;
    setLoading(true);
    const success = await purchasePost(post.id, user.id);
    if (success) {
      const p = await getPostById(post.id, user.id);
      if (p) setPost(p);
    } else {
      Alert.alert('Error', 'Payment failed.');
    }
    setLoading(false);
  };

  const handleShare = async () => {
    if (!post) return;
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      await Share.share({
        message: `"${post.title}"\nBy ${post.author}\n\nRead more on Companion: https://companion.app/post/${post.id}`,
        title: post.title,
        url: `https://companion.app/post/${post.id}`,
      });
    } catch (error: any) {
      console.error('Error sharing:', error.message);
    }
  };

  const handleLike = async () => {
    if (!post) return;
    if (!user) return router.push('/auth');

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setHasLiked(!hasLiked);
    setLocalLikes(prev => hasLiked ? prev - 1 : prev + 1);

    const success = await toggleLikePost(post.id, user.id);
    if (!success) {
      setHasLiked(hasLiked);
      setLocalLikes(prev => hasLiked ? prev + 1 : prev - 1);
    }
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!post) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Feather name="file-text" size={40} color="#94A3B8" style={{ marginBottom: 12 }} />
        <Text style={{ fontFamily: typography.fonts.serif, fontSize: 18, color: colors.text }}>Post not found.</Text>
        <Pressable onPress={() => router.back()} style={{ marginTop: 16 }}>
          <Text style={{ color: colors.primary, fontWeight: '700' }}>← Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const selectedGradient = post.thumbnailStyle
    ? THUMBNAIL_STYLES.find(s => s.id === post.thumbnailStyle)?.colors || THUMBNAIL_STYLES[0].colors
    : null;

  const hasPaywall = !user || (post.price && post.price > 0 && !post.hasPurchased);

  const scrollProgress = scrollY.interpolate({
    inputRange: [0, Math.max(1, contentHeight - scrollViewHeight)],
    outputRange: ['0%', '100%'],
    extrapolate: 'clamp',
  });

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Floating solid top nav that appears on scroll */}
      <Animated.View style={[styles.floatingNav, { paddingTop: insets.top, opacity: headerOpacity }]}>
        <View style={[StyleSheet.absoluteFill, { backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' }]} />
        <Text style={styles.floatingNavTitle} numberOfLines={1}>{post.title}</Text>
        {/* Reading Progress Bar */}
        <View style={{ position: 'absolute', bottom: -1, left: 0, right: 0, height: 3, backgroundColor: 'transparent' }}>
          <Animated.View style={{ height: '100%', backgroundColor: '#2563EB', width: scrollProgress, borderTopRightRadius: 3, borderBottomRightRadius: 3 }} />
        </View>
      </Animated.View>

      {/* Always-visible back button */}
      <View style={[styles.backBtnWrapper, { top: insets.top + 8 }]}>
        <Pressable
          onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.back(); }}
          style={[styles.backBlurBtn, { backgroundColor: 'rgba(15,23,42,0.8)' }]}
        >
          <Feather name="arrow-left" size={20} color="#FFF" />
        </Pressable>
        <View style={{ flex: 1 }} />
        <Pressable
          onPress={handleShare}
          style={[styles.backBlurBtn, { backgroundColor: 'rgba(15,23,42,0.8)' }]}
        >
          <Feather name="share-2" size={18} color="#FFF" />
        </Pressable>
      </View>

      <Animated.ScrollView
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: false })}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={(w, h) => setContentHeight(h)}
        onLayout={(e) => setScrollViewHeight(e.nativeEvent.layout.height)}
      >
        {/* Parallax Hero */}
        <View style={{ height: HERO_HEIGHT, overflow: 'hidden' }}>
          <Animated.View style={{ flex: 1, transform: [{ translateY: heroTranslate }, { scale: heroScale }] }}>
            {post.coverImage ? (
              <Image source={{ uri: post.coverImage }} style={StyleSheet.absoluteFill} resizeMode="cover" />
            ) : (
              <LinearGradient
                colors={selectedGradient || ['#667EEA', '#764BA2']}
                style={StyleSheet.absoluteFill}
              />
            )}
          </Animated.View>
          {/* Bottom gradient fade for smooth transition to white */}
          <LinearGradient
            colors={['transparent', 'rgba(255,255,255,0.5)', '#FFFFFF']}
            style={[StyleSheet.absoluteFill, { top: HERO_HEIGHT * 0.5 }]}
          />
          {/* Show title on gradient backgrounds */}
          {!post.coverImage && post.thumbnailStyle && (
            <View style={styles.heroTitleContainer}>
              <Text style={styles.heroTitle}>{post.title}</Text>
            </View>
          )}
        </View>

        {/* Content Card */}
        <View style={styles.contentCard}>
          {/* Title (shown below hero if there's a cover image) */}
          {(post.coverImage || !post.thumbnailStyle) && (
            <Text style={[styles.title, { color: colors.text, fontFamily: typography.fonts.serif }]}>
              {post.title}
            </Text>
          )}

          {/* Author + Meta Row */}
          <View style={styles.metaRow}>
            <View style={styles.authorDot}>
              <Feather name="user" size={12} color="#FFF" />
            </View>
            <Text style={styles.authorName}>{post.author}</Text>
            {post.category && (
              <>
                <Text style={styles.metaSep}>·</Text>
                <View style={styles.categoryChip}>
                  <Text style={styles.categoryChipText}>{post.category}</Text>
                </View>
              </>
            )}
            <Text style={styles.metaSep}>·</Text>
            <Text style={styles.metaDate}>
              {new Date(post.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
            </Text>
          </View>

          {/* Solid Stats Pill */}
          <View style={styles.statsWrapper}>
            <View style={[styles.statsPill, { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0' }]}>
              <Pressable onPress={handleLike} style={styles.statItem}>
                <Feather
                  name="heart"
                  size={18}
                  color={hasLiked ? '#E11D48' : '#64748B'}
                />
                <Text style={[styles.statValue, { color: hasLiked ? '#E11D48' : '#0F172A' }]}>
                  {localLikes}
                </Text>
              </Pressable>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Feather name="mic" size={16} color="#64748B" />
                <Text style={[styles.statValue, { color: '#0F172A' }]}>{post.tone || '—'}</Text>
              </View>
              <View style={styles.statDivider} />
              <Pressable onPress={handleShare} style={styles.statItem}>
                <Feather name="share-2" size={16} color="#64748B" />
                <Text style={[styles.statValue, { color: '#0F172A' }]}>Share</Text>
              </Pressable>
            </View>
          </View>

          {/* Main Content */}
          {hasPaywall ? (
            <View style={{ position: 'relative' }}>
              <View style={styles.markdownWrapper}>
                <MarkdownText text={post.content.substring(0, 300) + '...'} />
              </View>

              {/* Paywall overlay */}
              <View style={styles.paywallOverlayContainer}>
                <LinearGradient
                  colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.95)', '#FFFFFF']}
                  style={styles.paywallFade}
                />
                <View style={[styles.paywallBlur, { backgroundColor: 'rgba(255,255,255,0.7)' }]}>
                  <View style={styles.paywallBox}>
                    <View style={styles.paywallIconCircle}>
                      <Feather name={user ? 'lock' : 'book-open'} size={24} color="#FFF" />
                    </View>
                    <Text style={styles.paywallTitle}>
                      {user ? 'Premium Content' : 'Continue Reading'}
                    </Text>
                    <Text style={styles.paywallSubtitle}>
                      {user
                        ? `Unlock the full editorial for $${post.price?.toFixed(2)}.`
                        : 'Sign in to read the complete article and access all editorials.'}
                    </Text>
                    <Pressable
                      style={styles.paywallBtn}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                        if (user) handlePurchase(); else router.push('/auth');
                      }}
                    >
                      <LinearGradient
                        colors={['#2563EB', '#6366F1']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.paywallBtnGradient}
                      >
                        <Text style={styles.paywallBtnText}>
                          {user ? `Pay $${post.price?.toFixed(2)}` : 'Sign In to Continue'}
                        </Text>
                        <Feather name="arrow-right" size={16} color="#FFF" style={{ marginLeft: 8 }} />
                      </LinearGradient>
                    </Pressable>
                  </View>
                </View>
              </View>
            </View>
          ) : (
            <View style={styles.markdownWrapper}>
              <MarkdownText text={post.content} />
            </View>
          )}

          <View style={{ height: 100 }} />
        </View>
      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  floatingNav: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    height: 90,
    justifyContent: 'flex-end',
    paddingBottom: 12,
    paddingHorizontal: 24,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(226,232,240,0.5)',
    overflow: 'hidden',
  },
  floatingNavTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
    paddingHorizontal: 48,
  },
  backBtnWrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 30,
    flexDirection: 'row',
    gap: 8,
  },
  backBlurBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroTitleContainer: {
    position: 'absolute',
    bottom: 40,
    left: 24,
    right: 24,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '800',
    textShadowColor: 'rgba(0,0,0,0.4)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  contentCard: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 24,
    marginTop: -8,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    lineHeight: 36,
    marginBottom: 12,
    marginTop: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 20,
  },
  authorDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#0F172A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  authorName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
  },
  metaSep: {
    color: '#CBD5E1',
    fontSize: 14,
  },
  categoryChip: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  categoryChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563EB',
  },
  metaDate: {
    fontSize: 13,
    color: '#94A3B8',
  },
  statsWrapper: {
    marginBottom: 24,
  },
  statsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(226,232,240,0.8)',
    backgroundColor: 'rgba(248,250,252,0.7)',
  },
  statItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
  },
  statValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#E2E8F0',
  },
  markdownWrapper: {
    marginBottom: 24,
  },
  paywallOverlayContainer: {
    marginTop: -20,
  },
  paywallFade: {
    height: 120,
    zIndex: 1,
  },
  paywallBlur: {
    overflow: 'hidden',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(226,232,240,0.6)',
    marginTop: 8,
  },
  paywallBox: {
    alignItems: 'center',
    padding: 32,
  },
  paywallIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#0F172A',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  paywallTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 8,
    textAlign: 'center',
  },
  paywallSubtitle: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
    color: '#64748B',
    paddingHorizontal: 8,
  },
  paywallBtn: {
    borderRadius: 28,
    overflow: 'hidden',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  paywallBtnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 32,
  },
  paywallBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
