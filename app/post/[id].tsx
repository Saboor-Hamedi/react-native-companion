import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  Pressable,
  StatusBar,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme, borderRadius } from '@/constants/Theme';
import {
  getPostById,
  Post,
  toggleLikePost,
  deletePost,
  updatePost,
} from '@/features/posts/PostManager';
import { useAuth } from '@/services/AuthContext';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import MarkdownText from '@/components/ui/MarkdownText';
import PostDropdown from '@/components/posts/PostDropdown';
import PayPalCheckoutModal from '@/components/payments/PayPalCheckoutModal';
import PostCreatorModal from '@/components/posts/PostCreatorModal';
import ConfirmModal from '@/components/ui/ConfirmModal';
import YouTubeEmbed from '@/components/posts/YouTubeEmbed';
import { usePostAudio } from '@/hooks/usePostAudio';
import { canManagePosts } from '@/utils/roles';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  getThumbnailColors,
  sharePost,
  formatPrice,
  formatCount,
  getBookmarkedPostIds,
  toggleBookmarkPost,
  extractPostIdFromSlug,
  estimateReadingTime,
  timeAgo,
} from '@/utils/posts';

const HERO_HEIGHT = 310;

export default function PostReader() {
  const { id: rawId } = useLocalSearchParams<{ id: string }>();
  const id = rawId ? extractPostIdFromSlug(rawId) : undefined;
  const router = useRouter();
  const { colors, typography, isDark } = useTheme();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();

  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [localLikes, setLocalLikes] = useState(0);
  const [hasLiked, setHasLiked] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [heroImageFailed, setHeroImageFailed] = useState(false);

  const [contentHeight, setContentHeight] = useState(1);
  const [scrollViewHeight, setScrollViewHeight] = useState(1);

  const audio = usePostAudio(post?.title || '', post?.content || '');

  const scrollY = useRef(new Animated.Value(0)).current;
  const likeScale = useRef(new Animated.Value(1)).current;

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

  const loadPost = useCallback(async () => {
    if (!id) return;
    const p = await getPostById(id, user?.id);
    if (p) {
      setPost(p);
      setLocalLikes(p.likes);
      setHasLiked(p.isLiked || false);
    }
    setLoading(false);
  }, [id, user?.id]);

  useEffect(() => {
    loadPost();
    if (id) {
      getBookmarkedPostIds().then((ids) => setIsBookmarked(ids.includes(id)));
    }
  }, [id, loadPost]);

  useEffect(() => {
    setHeroImageFailed(false);
  }, [post?.coverImage]);

  const handleLike = async () => {
    if (!post) return;
    if (!user) return router.push('/auth');

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    likeScale.setValue(1);
    Animated.sequence([
      Animated.spring(likeScale, { toValue: 1.35, friction: 4, tension: 220, useNativeDriver: true }),
      Animated.spring(likeScale, { toValue: 1, friction: 5, tension: 160, useNativeDriver: true }),
    ]).start();

    const nextLiked = !hasLiked;
    setHasLiked(nextLiked);
    setLocalLikes((prev) => (nextLiked ? prev + 1 : prev - 1));

    const success = await toggleLikePost(post.id, user.id);
    if (!success) {
      setHasLiked(hasLiked);
      setLocalLikes((prev) => (nextLiked ? prev - 1 : prev + 1));
    }
  };

  const handleToggleBookmark = async () => {
    if (!post) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const saved = await toggleBookmarkPost(post.id);
    setIsBookmarked(saved);
  };

  const handleTogglePrivacy = async () => {
    if (!post) return;
    const nextStatus = post.status === 'private' ? 'public' : 'private';
    const ok = await updatePost(post.id, { status: nextStatus });
    if (ok) {
      setPost((prev) => (prev ? { ...prev, status: nextStatus } : prev));
    }
  };

  const handleConfirmDelete = async () => {
    if (!post) return;
    setShowDeleteConfirm(false);
    const ok = await deletePost(post.id);
    if (ok) router.back();
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.surface }]}>
        <ActivityIndicator size="large" color={colors.text} />
      </View>
    );
  }

  if (!post) {
    return (
      <View style={[styles.center, { backgroundColor: colors.surface }]}>
        <Feather name="file-text" size={40} color={colors.textSecondary} style={{ marginBottom: 12 }} />
        <Text style={{ fontFamily: typography.fonts.serif, fontSize: 18, color: colors.text }}>
          Post not found.
        </Text>
        <Pressable onPress={() => router.back()} style={{ marginTop: 16 }}>
          <Text style={{ color: colors.text, fontWeight: '700' }}>← Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const selectedGradient = post.thumbnailStyle ? getThumbnailColors(post.thumbnailStyle) : null;
  const isAuthor = Boolean(
    user && ((post.authorId && post.authorId === user.id) || post.author === user.fullName)
  );
  const isStaff = canManagePosts(user);
  const isPaid = Boolean(post.price && post.price > 0);
  // Authors, admins, and managers always have full access to posts
  const hasPaywall = Boolean(
    !isAuthor && !isStaff && (!user || (isPaid && !post.hasPurchased))
  );

  const previewExcerpt = post.content.slice(0, 260);
  const blurredRemainder = post.content.slice(260, 760) || post.content.slice(0, 320);

  const scrollProgress = scrollY.interpolate({
    inputRange: [0, Math.max(1, contentHeight - scrollViewHeight)],
    outputRange: ['0%', '100%'],
    extrapolate: 'clamp',
  });

  const topControlBg = isDark ? 'rgba(17, 24, 39, 0.78)' : 'rgba(255, 255, 255, 0.88)';

  return (
    <View style={[styles.container, { backgroundColor: colors.surface }]}>
      <StatusBar barStyle={colors.statusBarStyle} />

      {/* Floating solid top nav that appears on scroll */}
      <Animated.View style={[styles.floatingNav, { paddingTop: insets.top, opacity: headerOpacity }]}>
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border },
          ]}
        />
        <Text style={[styles.floatingNavTitle, { color: colors.text }]} numberOfLines={1}>
          {post.title}
        </Text>
        <View style={styles.progressTrack}>
          <Animated.View
            style={[styles.progressFill, { width: scrollProgress, backgroundColor: colors.accent }]}
          />
        </View>
      </Animated.View>

      {/* Theme-aware top back & more controls (never dark black on light/warm themes) */}
      <View style={[styles.backBtnWrapper, { top: insets.top + 8 }]}>
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.back();
          }}
          style={({ pressed }) => [
            styles.topActionBtn,
            { backgroundColor: topControlBg, borderColor: colors.border },
            pressed && { opacity: 0.75 },
          ]}
        >
          <Feather name="arrow-left" size={20} color={colors.text} />
        </Pressable>

        <View style={{ flex: 1 }} />

        <PostDropdown
          post={post}
          user={user}
          isBookmarked={isBookmarked}
          onToggleBookmark={handleToggleBookmark}
          onShare={() => sharePost(post)}
          onTogglePrivacy={handleTogglePrivacy}
          onEdit={() => setShowEditModal(true)}
          onDelete={() => setShowDeleteConfirm(true)}
          trigger={(open) => (
            <Pressable
              onPress={open}
              style={({ pressed }) => [
                styles.topActionBtn,
                { backgroundColor: topControlBg, borderColor: colors.border },
                pressed && { opacity: 0.75 },
              ]}
            >
              <Feather name="more-horizontal" size={20} color={colors.text} />
            </Pressable>
          )}
        />
      </View>

      <Animated.ScrollView
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
          useNativeDriver: false,
        })}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={(_w, h) => setContentHeight(h)}
        onLayout={(e) => setScrollViewHeight(e.nativeEvent.layout.height)}
      >
        {/* Parallax Hero */}
        <View style={{ height: HERO_HEIGHT, overflow: 'hidden' }}>
          <Animated.View
            style={{ flex: 1, transform: [{ translateY: heroTranslate }, { scale: heroScale }] }}
          >
            {post.coverImage && !heroImageFailed ? (
              <Image
                source={{ uri: post.coverImage }}
                style={StyleSheet.absoluteFill}
                resizeMode="cover"
                onError={() => setHeroImageFailed(true)}
              />
            ) : (
              <LinearGradient
                colors={selectedGradient || ['#667EEA', '#764BA2']}
                style={StyleSheet.absoluteFill}
              />
            )}
          </Animated.View>
          <LinearGradient
            colors={['transparent', colors.surface]}
            style={[StyleSheet.absoluteFill, { top: HERO_HEIGHT * 0.55 }]}
          />
          {!post.coverImage && post.thumbnailStyle && (
            <View style={styles.heroTitleContainer}>
              <Text style={styles.heroTitle}>{post.title}</Text>
            </View>
          )}
        </View>

        {/* Content Surface */}
        <View style={[styles.contentCard, { backgroundColor: colors.surface }]}>
          {(post.coverImage || !post.thumbnailStyle) && (
            <Text style={[styles.title, { color: colors.text, fontFamily: typography.fonts.serif }]}>
              {post.title}
            </Text>
          )}

          {/* Editorial Author Byline with real Profile Photo */}
          <View style={styles.authorByline}>
            <View
              style={[
                styles.authorAvatarCircle,
                { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
              ]}
            >
              {post.authorAvatar ? (
                <Image
                  source={{ uri: post.authorAvatar }}
                  style={{ width: '100%', height: '100%' }}
                  resizeMode="cover"
                />
              ) : (
                <Feather name="user" size={18} color={colors.textSecondary} />
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.authorName, { color: colors.text }]} numberOfLines={1}>
                {post.author}
              </Text>
              <Text style={[styles.metaSubline, { color: colors.textSecondary }]} numberOfLines={1}>
                {[
                  timeAgo(post.createdAt),
                  estimateReadingTime(post.content),
                  post.category,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </View>
          </View>

          {/* Subtle badge for author/admin/manager viewing a paid post */}
          {isPaid && (isAuthor || isStaff) && (
            <View
              style={[
                styles.ownerPaidNote,
                { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
              ]}
            >
              <Feather name="check-circle" size={14} color={colors.success} />
              <Text style={[styles.ownerPaidText, { color: colors.textSecondary }]}>
                Paid post ({formatPrice(post.price)}) · Full access enabled for you
              </Text>
            </View>
          )}

          {/* Clean Borderless Action Row (no background boxes) */}
          <View style={[styles.statsRowWrap, { borderColor: colors.border }]}>
            <View style={styles.statsRow}>
              <Pressable onPress={handleLike} hitSlop={10} style={styles.statItem}>
                <Animated.View style={{ transform: [{ scale: likeScale }] }}>
                  <Ionicons
                    name={hasLiked ? 'heart' : 'heart-outline'}
                    size={20}
                    color={hasLiked ? colors.accent : colors.textSecondary}
                  />
                </Animated.View>
                <Text
                  style={[
                    styles.statValue,
                    { color: hasLiked ? colors.accent : colors.text },
                  ]}
                >
                  {formatCount(localLikes)}
                </Text>
              </Pressable>

              <Pressable onPress={handleToggleBookmark} hitSlop={10} style={styles.statItem}>
                <Ionicons
                  name={isBookmarked ? 'bookmark' : 'bookmark-outline'}
                  size={19}
                  color={isBookmarked ? colors.text : colors.textSecondary}
                />
                <Text style={[styles.statValue, { color: colors.text }]}>
                  {isBookmarked ? 'Saved' : 'Save'}
                </Text>
              </Pressable>

              {!hasPaywall && (
                <Pressable
                  onPress={audio.togglePlay}
                  disabled={audio.status === 'loading'}
                  hitSlop={10}
                  style={styles.statItem}
                  accessibilityLabel="Listen to post"
                >
                  {audio.status === 'loading' ? (
                    <ActivityIndicator size="small" color={colors.accent} />
                  ) : (
                    <Feather
                      name={audio.status === 'playing' ? 'pause' : 'volume-2'}
                      size={19}
                      color={
                        audio.status === 'playing' || audio.status === 'paused'
                          ? colors.accent
                          : colors.textSecondary
                      }
                    />
                  )}
                </Pressable>
              )}

              <Pressable onPress={() => sharePost(post)} hitSlop={10} style={styles.statItem}>
                <Feather name="share-2" size={18} color={colors.textSecondary} />
                <Text style={[styles.statValue, { color: colors.text }]}>Share</Text>
              </Pressable>
            </View>

            {/* Minimal borderless audio strip only while actively listening/paused or showing a gentle offline note */}
            {!hasPaywall && (audio.status === 'playing' || audio.status === 'paused') && (
              <View style={styles.audioInlineMeta}>
                <View style={[styles.audioHairlineTrack, { backgroundColor: colors.surfaceMuted }]}>
                  <View
                    style={[
                      styles.audioHairlineFill,
                      { width: `${audio.progressPct}%`, backgroundColor: colors.accent },
                    ]}
                  />
                </View>
                <View style={styles.audioInlineControls}>
                  <Text style={[styles.audioInlineText, { color: colors.textSecondary }]}>
                    {audio.status === 'playing' ? 'Listening' : 'Paused'} · {audio.progressPct}%
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                    <Pressable onPress={audio.cycleSpeed} hitSlop={8}>
                      <Text style={[styles.audioInlineAction, { color: colors.text }]}>
                        {audio.speed}×
                      </Text>
                    </Pressable>
                    <Pressable onPress={audio.stop} hitSlop={8}>
                      <Feather name="x" size={14} color={colors.textSecondary} />
                    </Pressable>
                  </View>
                </View>
              </View>
            )}

            {!hasPaywall && audio.notice ? (
              <View style={styles.audioNoticeRow}>
                <Feather name="wifi-off" size={12} color={colors.textSecondary} />
                <Text style={[styles.audioInlineText, { color: colors.textSecondary, flex: 1 }]}>
                  {audio.notice}
                </Text>
                <Pressable onPress={audio.togglePlay} hitSlop={8}>
                  <Text style={[styles.audioInlineAction, { color: colors.accent }]}>Retry</Text>
                </Pressable>
              </View>
            ) : null}
          </View>

          {/* Main Content / Blurred Paywall */}
          {hasPaywall ? (
            <View>
              <View style={styles.markdownWrapper}>
                <MarkdownText text={previewExcerpt + '...'} />
              </View>

              {/* Real Frosted Blur over the rest of the post */}
              <View style={styles.blurredSection}>
                <View pointerEvents="none" style={{ opacity: 0.45 }}>
                  <MarkdownText text={blurredRemainder} />
                </View>

                <BlurView
                  intensity={28}
                  tint={isDark ? 'dark' : 'light'}
                  style={StyleSheet.absoluteFill}
                />
                <LinearGradient
                  colors={['transparent', colors.surface]}
                  style={StyleSheet.absoluteFill}
                />

                {/* Unlock Card sitting cleanly over the blurred text */}
                <View
                  style={[
                    styles.paywallCard,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <View style={styles.paywallIconCircle}>
                    <Feather name={user ? 'lock' : 'book-open'} size={20} color="#FFF" />
                  </View>
                  <Text style={[styles.paywallTitle, { color: colors.text }]}>
                    {user ? 'Unlock Full Post' : 'Sign In to Keep Reading'}
                  </Text>
                  <Text style={[styles.paywallSubtitle, { color: colors.textSecondary }]}>
                    {user
                      ? `One-time ${formatPrice(post.price)} USD payment via PayPal (paypal.me/saboor10) for instant permanent access.`
                      : 'Sign in to read the full article and unlock premium posts.'}
                  </Text>

                  <Pressable
                    style={({ pressed }) => [styles.paywallBtn, pressed && { opacity: 0.9 }]}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                      if (user) setShowCheckout(true);
                      else router.push('/auth');
                    }}
                  >
                    <Text style={styles.paywallBtnText}>
                      {user ? `Pay ${formatPrice(post.price)} with PayPal` : 'Sign In to Continue'}
                    </Text>
                    <Feather name="arrow-right" size={16} color="#FFF" style={{ marginLeft: 8 }} />
                  </Pressable>
                </View>
              </View>
            </View>
          ) : (
            <View>
              {post.youtubeUrl ? <YouTubeEmbed url={post.youtubeUrl} fullWidth /> : null}
              <View style={styles.markdownWrapper}>
                <MarkdownText text={post.content} fullBleedMedia />
              </View>
            </View>
          )}

          <View style={{ height: 100 }} />
        </View>
      </Animated.ScrollView>

      {user && (
        <PayPalCheckoutModal
          visible={showCheckout}
          post={post}
          user={user}
          onClose={() => setShowCheckout(false)}
          onSuccess={loadPost}
        />
      )}

      <PostCreatorModal
        visible={showEditModal}
        onClose={() => setShowEditModal(false)}
        initialPost={post}
        onPostCreated={(updated) => setPost(updated)}
      />

      <ConfirmModal
        visible={showDeleteConfirm}
        title="Delete Post"
        message={`Are you sure you want to permanently delete "${post.title}"?`}
        confirmText="Delete"
        onConfirm={handleConfirmDelete}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
    overflow: 'hidden',
  },
  floatingNavTitle: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
    paddingHorizontal: 48,
  },
  progressTrack: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: 'transparent',
  },
  progressFill: {
    height: '100%',
  },
  backBtnWrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 30,
    flexDirection: 'row',
    gap: 8,
  },
  topActionBtn: {
    width: 38,
    height: 38,
    borderRadius: borderRadius.card,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroTitleContainer: {
    position: 'absolute',
    bottom: 36,
    left: 20,
    right: 20,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '800',
    textShadowColor: 'rgba(0,0,0,0.4)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  contentCard: {
    paddingHorizontal: 20,
    marginTop: -8,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  title: {
    fontSize: 27,
    fontWeight: '800',
    lineHeight: 35,
    marginBottom: 12,
    marginTop: 4,
  },
  authorByline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 18,
  },
  authorAvatarCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  authorName: {
    fontSize: 15,
    fontWeight: '700',
  },
  metaSubline: {
    fontSize: 12.5,
    marginTop: 2,
  },
  ownerPaidNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: borderRadius.card,
    borderWidth: 1,
    marginBottom: 14,
  },
  ownerPaidText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  statsRowWrap: {
    marginBottom: 20,
    borderTopWidth: 1,
    borderBottomWidth: 1,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 12,
  },
  audioInlineMeta: {
    paddingBottom: 10,
    gap: 6,
  },
  audioHairlineTrack: {
    height: 2,
    borderRadius: 1,
    overflow: 'hidden',
  },
  audioHairlineFill: {
    height: '100%',
  },
  audioInlineControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  audioInlineText: {
    fontSize: 12,
    fontWeight: '500',
  },
  audioInlineAction: {
    fontSize: 12,
    fontWeight: '700',
  },
  audioNoticeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingBottom: 10,
    paddingHorizontal: 2,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  statValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  markdownWrapper: {
    marginBottom: 16,
  },
  blurredSection: {
    position: 'relative',
    minHeight: 280,
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: borderRadius.card,
  },
  paywallCard: {
    alignItems: 'center',
    padding: 24,
    borderRadius: borderRadius.card,
    borderWidth: 1,
    marginHorizontal: 4,
  },
  paywallIconCircle: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.card,
    backgroundColor: '#003087',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  paywallTitle: {
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 6,
    textAlign: 'center',
  },
  paywallSubtitle: {
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
    paddingHorizontal: 4,
  },
  paywallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#003087',
    paddingVertical: 13,
    paddingHorizontal: 26,
    borderRadius: borderRadius.card,
  },
  paywallBtnText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '800',
  },
});
