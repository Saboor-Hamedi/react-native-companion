import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
  FlatList,
  Platform,
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme, borderRadius, typography } from '@/constants/Theme';
import Feather from '@expo/vector-icons/Feather';
import {
  loadPosts,
  toggleLikePost,
  deletePost,
  updatePost,
  subscribeToPostEvents,
  Post,
} from '@/features/posts/PostManager';
import { useAuth } from '@/services/AuthContext';
import { canManagePosts } from '@/utils/roles';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PostCreatorModal from '@/components/posts/PostCreatorModal';
import PostCard from '@/components/posts/PostCard';
import SkeletonCard from '@/components/ui/SkeletonCard';
import ConfirmModal from '@/components/ui/ConfirmModal';
import TabScreenTransition from '@/components/ui/TabScreenTransition';
import * as Haptics from 'expo-haptics';
import {
  FEED_CATEGORIES,
  getBookmarkedPostIds,
  toggleBookmarkPost,
} from '@/utils/posts';

const PAGE_SIZE = 15;

export default function FeedScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [isCreatorVisible, setCreatorVisible] = useState(false);
  const [postToEdit, setPostToEdit] = useState<Post | undefined>(undefined);
  const [postToDelete, setPostToDelete] = useState<Post | null>(null);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);

  const [posts, setPosts] = useState<Post[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [refreshing, setRefreshing] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [mastheadHeight, setMastheadHeight] = useState<number>(insets.top + 108);
  const loadingMoreRef = useRef(false);
  const nextCursorRef = useRef<string | null>(null);
  const scrollY = useRef(new Animated.Value(0)).current;
  const headerBorderOpacity = scrollY.interpolate({
    inputRange: [0, 18],
    outputRange: [0.35, 1],
    extrapolate: 'clamp',
  });

  const openPostCreator = (post?: Post) => {
    setPostToEdit(post);
    setCreatorVisible(true);
  };

  const closePostCreator = () => {
    setPostToEdit(undefined);
    setCreatorVisible(false);
  };

  const loadPage = useCallback(
    async (
      cursor: string | null,
      cat: string
    ): Promise<{ posts: Post[]; hasMore: boolean; nextCursor: string | null; error?: boolean }> => {
      const result = await loadPosts(user?.id, undefined, cat, PAGE_SIZE, undefined, cursor);
      return {
        posts: result.posts,
        hasMore: result.hasMore,
        nextCursor: result.nextCursor ?? null,
        error: result.error,
      };
    },
    [user?.id]
  );

  const loadInitial = useCallback(
    async (cat?: string) => {
      const categoryFilter = cat ?? activeCategory;
      setInitialLoading(true);
      nextCursorRef.current = null;
      const result = await loadPage(null, categoryFilter);
      setPosts(result.posts);
      setHasMore(result.hasMore);
      nextCursorRef.current = result.nextCursor;
      setHasError(result.error ?? false);
      setInitialLoading(false);
    },
    [loadPage, activeCategory]
  );

  const loadMore = useCallback(async () => {
    if (loadingMoreRef.current || !hasMore || !nextCursorRef.current) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    const result = await loadPage(nextCursorRef.current, activeCategory);
    setPosts((prev) => {
      const seen = new Set(prev.map((p) => p.id));
      const fresh = result.posts.filter((p) => !seen.has(p.id));
      return [...prev, ...fresh];
    });
    setHasMore(result.hasMore);
    nextCursorRef.current = result.nextCursor;
    setLoadingMore(false);
    loadingMoreRef.current = false;
  }, [hasMore, loadPage, activeCategory]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    setHasError(false);
    nextCursorRef.current = null;
    const result = await loadPage(null, activeCategory);
    setPosts(result.posts);
    setHasMore(result.hasMore);
    nextCursorRef.current = result.nextCursor;
    setHasError(result.error ?? false);
    setRefreshing(false);
  }, [loadPage, activeCategory]);

  useEffect(() => {
    loadInitial();
    getBookmarkedPostIds().then(setBookmarkedIds);
  }, [user?.id]);

  // Instant sync when any post is created, edited, or deleted anywhere in the app
  useEffect(() => {
    return subscribeToPostEvents((event) => {
      if (event.type === 'created') {
        const post = event.post;
        if (post.status === 'private') return;
        if (activeCategory !== 'All' && post.category !== activeCategory) return;
        setPosts((prev) => [post, ...prev.filter((p) => p.id !== post.id)]);
      } else if (event.type === 'updated') {
        const post = event.post;
        setPosts((prev) => {
          if (post.status === 'private') {
            return prev.filter((p) => p.id !== post.id);
          }
          const exists = prev.some((p) => p.id === post.id);
          if (!exists) return prev;
          return prev.map((p) => (p.id === post.id ? post : p));
        });
      } else if (event.type === 'deleted') {
        setPosts((prev) => prev.filter((p) => p.id !== event.postId));
      }
    });
  }, [activeCategory]);

  const handleCategoryChange = useCallback(
    (cat: string) => {
      setActiveCategory(cat);
      setInitialLoading(true);
      setHasError(false);
      nextCursorRef.current = null;
      (async () => {
        const result = await loadPage(null, cat);
        setPosts(result.posts);
        setHasMore(result.hasMore);
        nextCursorRef.current = result.nextCursor;
        setHasError(result.error ?? false);
        setInitialLoading(false);
      })();
    },
    [loadPage]
  );

  const handleLike = async (postId: string) => {
    if (!user) return router.push('/auth');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const success = await toggleLikePost(postId, user.id);
    if (success) {
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, isLiked: !p.isLiked, likes: p.isLiked ? p.likes - 1 : p.likes + 1 }
            : p
        )
      );
    }
  };

  const handleToggleBookmark = async (postId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const saved = await toggleBookmarkPost(postId);
    setBookmarkedIds((prev) =>
      saved ? [postId, ...prev.filter((id) => id !== postId)] : prev.filter((id) => id !== postId)
    );
  };

  const handleTogglePrivacy = async (post: Post) => {
    const nextStatus = post.status === 'private' ? 'public' : 'private';
    const ok = await updatePost(post.id, { status: nextStatus });
    if (ok) {
      if (nextStatus === 'private') {
        setPosts((prev) => prev.filter((p) => p.id !== post.id));
      } else {
        setPosts((prev) => prev.map((p) => (p.id === post.id ? { ...p, status: nextStatus } : p)));
      }
    }
  };

  const confirmDelete = async () => {
    if (!postToDelete) return;
    const targetId = postToDelete.id;
    setPostToDelete(null);
    const success = await deletePost(targetId);
    if (success) setPosts((prev) => prev.filter((p) => p.id !== targetId));
  };

  const renderPost = ({ item: post }: { item: Post }) => (
    <PostCard
      post={post}
      user={user}
      isBookmarked={bookmarkedIds.includes(post.id)}
      onPress={() => router.push(`/post/${post.id}`)}
      onLike={() => handleLike(post.id)}
      onToggleBookmark={() => handleToggleBookmark(post.id)}
      onTogglePrivacy={() => handleTogglePrivacy(post)}
      onEdit={() => openPostCreator(post)}
      onDelete={() => setPostToDelete(post)}
    />
  );

  const renderEmpty = () => (
    <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border, alignItems: 'center', padding: 36 }]}>
      <Feather name="book-open" size={40} color={colors.textSecondary} style={{ marginBottom: 12 }} />
      <Text style={[styles.emptyTitle, { color: colors.text }]}>No Posts Yet</Text>
      <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
        Fresh stories and study notes will appear here as soon as they are published.
      </Text>
      {canManagePosts(user) && (
        <Pressable onPress={() => openPostCreator()} style={[styles.publishBtn, { backgroundColor: colors.primary }]}>
          <Text style={[styles.publishBtnText, { color: colors.textInverse }]}>Create Your First Post</Text>
        </Pressable>
      )}
    </View>
  );

  const renderFooter = () => {
    if (loadingMore) {
      return (
        <View style={{ paddingVertical: 20, alignItems: 'center' }}>
          <ActivityIndicator color={colors.text} size="small" />
          <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 8 }}>Loading more...</Text>
        </View>
      );
    }
    if (!hasMore && posts.length > 0) {
      return (
        <View style={{ paddingVertical: 24, alignItems: 'center' }}>
          <Text style={{ color: colors.textSecondary, fontSize: 12 }}>You're all caught up</Text>
        </View>
      );
    }
    return null;
  };

  const headerOffset = mastheadHeight + 5;

  return (
    <TabScreenTransition style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={colors.statusBarStyle} />

      <View style={{ flex: 1 }}>
        {initialLoading ? (
          <View style={[styles.scrollContent, { paddingTop: headerOffset }]}>
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </View>
        ) : hasError ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border, alignItems: 'center', padding: 36, marginHorizontal: 5, marginTop: headerOffset }]}>
            <Feather name="wifi-off" size={38} color={colors.accent} style={{ marginBottom: 12 }} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>Connection Issue</Text>
            <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
              Unable to reach Companion right now. Pull to refresh or tap below.
            </Text>
            <Pressable onPress={() => loadInitial()} style={[styles.publishBtn, { backgroundColor: colors.primary }]}>
              <Text style={[styles.publishBtnText, { color: colors.textInverse }]}>Try Again</Text>
            </Pressable>
          </View>
        ) : (
          <Animated.FlatList
            data={posts}
            keyExtractor={(item) => item.id}
            renderItem={renderPost}
            contentContainerStyle={[styles.scrollContent, { paddingTop: headerOffset }]}
            showsVerticalScrollIndicator={false}
            initialNumToRender={6}
            maxToRenderPerBatch={6}
            windowSize={5}
            updateCellsBatchingPeriod={50}
            removeClippedSubviews={Platform.OS === 'android'}
            scrollEventThrottle={16}
            onScroll={Animated.event(
              [{ nativeEvent: { contentOffset: { y: scrollY } } }],
              { useNativeDriver: true }
            )}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor={colors.text}
                colors={[colors.accent]}
                progressBackgroundColor={colors.surface}
                progressViewOffset={headerOffset}
              />
            }
            onEndReached={loadMore}
            onEndReachedThreshold={0.4}
            ListEmptyComponent={renderEmpty}
            ListFooterComponent={renderFooter}
          />
        )}
      </View>

      {/* Editorial Masthead Header */}
      <View
        onLayout={(e) => {
          const h = Math.round(e.nativeEvent.layout.height);
          if (h > 0 && Math.abs(h - mastheadHeight) > 1) {
            setMastheadHeight(h);
          }
        }}
        style={[
          styles.masthead,
          {
            paddingTop: insets.top + 6,
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.headerRow}>
          <View>
            <View style={styles.brandRow}>
              <Text style={[styles.brandWordmark, { color: colors.text }]}>Companion</Text>
              <View style={[styles.brandDot, { backgroundColor: colors.accent }]} />
            </View>
            <Text style={[styles.brandSub, { color: colors.textSecondary }]}>Read, learn & discover</Text>
          </View>

          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push('/search');
            }}
            hitSlop={10}
            style={({ pressed }) => [
              styles.searchTrigger,
              { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
              pressed && { opacity: 0.7, transform: [{ scale: 0.93 }] },
            ]}
          >
            <Feather name="search" size={18} color={colors.text} />
          </Pressable>
        </View>

        {/* Unified Companion-Style Segmented Category Tabs */}
        <View style={styles.segmentOuter}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.segmentScrollContent}
          >
            <View style={[styles.segmentTrack, { backgroundColor: colors.surfaceMuted }]}>
              {FEED_CATEGORIES.map((c) => {
                const isActive = activeCategory === c;
                return (
                  <Pressable
                    key={c}
                    onPress={() => {
                      Haptics.selectionAsync();
                      handleCategoryChange(c);
                    }}
                    style={[
                      styles.segmentItem,
                      isActive && [
                        styles.segmentItemActive,
                        { backgroundColor: colors.surface, borderColor: colors.border },
                      ],
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentLabel,
                        { color: isActive ? colors.text : colors.textSecondary },
                        isActive && { fontWeight: '700' },
                      ]}
                      numberOfLines={1}
                    >
                      {c}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </View>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.mastheadHairline,
            { backgroundColor: colors.border, opacity: headerBorderOpacity },
          ]}
        />
      </View>

      <PostCreatorModal
        visible={isCreatorVisible}
        onClose={closePostCreator}
        onPostCreated={(post) =>
          setPosts((prev) => {
            const exists = prev.find((p) => p.id === post.id);
            if (exists) return prev.map((p) => (p.id === post.id ? post : p));
            return [post, ...prev];
          })
        }
        initialPost={postToEdit}
      />

      <ConfirmModal
        visible={Boolean(postToDelete)}
        title="Delete Post"
        message={`Are you sure you want to permanently delete "${postToDelete?.title ?? ''}"?`}
        confirmText="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setPostToDelete(null)}
      />
    </TabScreenTransition>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  masthead: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    paddingBottom: 9,
  },
  mastheadHairline: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingBottom: 9,
    width: '100%',
    maxWidth: 740,
    alignSelf: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  brandWordmark: {
    fontFamily: typography.fonts.serif,
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  brandDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  brandSub: {
    fontSize: 11.5,
    marginTop: 1,
    letterSpacing: 0.1,
  },
  searchTrigger: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.card,
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: 'center',
    alignItems: 'center',
  },
  segmentOuter: {
    paddingHorizontal: 12,
    width: '100%',
    maxWidth: 740,
    alignSelf: 'center',
  },
  segmentScrollContent: {
    flexGrow: 1,
  },
  segmentTrack: {
    flexDirection: 'row',
    flexGrow: 1,
    padding: 3,
    borderRadius: borderRadius.card,
    gap: 3,
  },
  segmentItem: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  segmentItemActive: {
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 3,
      },
      android: {
        elevation: 1,
      },
      default: {},
    }),
  },
  segmentLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  scrollContent: {
    paddingHorizontal: 5,
    paddingBottom: 112,
    width: '100%',
    maxWidth: 740,
    alignSelf: 'center',
  },
  emptyCard: {
    borderRadius: borderRadius.card,
    borderWidth: 1,
  },
  emptyTitle: {
    fontFamily: typography.fonts.serif,
    fontSize: 19,
    fontWeight: '700',
    marginBottom: 6,
  },
  emptySub: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 18,
  },
  publishBtn: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: borderRadius.card,
  },
  publishBtnText: {
    fontWeight: '700',
    fontSize: 14,
  },
});
