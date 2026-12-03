import React, { useState, useCallback, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, StatusBar, ActivityIndicator, Platform, Image, Share, RefreshControl, FlatList } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/constants/Theme';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import { loadPosts, toggleLikePost, deletePost, Post } from '@/features/posts/PostManager';
import { usePostCreator } from '@/services/PostCreatorContext';
import { useAuth } from '@/services/AuthContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PostCreatorModal from '@/components/PostCreatorModal';
import Dropdown from '@/components/Dropdown';
import SkeletonCard from '@/components/ui/SkeletonCard';
import { LinearGradient } from 'expo-linear-gradient';
import Header from '@/components/ui/Header';
import * as Haptics from 'expo-haptics';

const CATEGORIES = ['All', 'Study Notes', 'Discussion', 'Question', 'Resources', 'Tips'];
const PAGE_SIZE = 15;
const THUMBNAIL_STYLES = [
  { id: 'gradient-blue', colors: ['#4FACFE', '#00F2FE'] },
  { id: 'gradient-orange', colors: ['#FA709A', '#FEE140'] },
  { id: 'gradient-purple', colors: ['#667EEA', '#764BA2'] },
  { id: 'gradient-green', colors: ['#43E97B', '#38F9D7'] },
  { id: 'solid-dark', colors: ['#0F172A', '#1E293B'] },
];

import { stripMarkdown, excerpt } from '@/utils/markdown';

function timeAgo(dateString: string) {
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return 'Recently';
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  let interval = Math.floor(seconds / 31536000);
  if (interval >= 1) return interval + ' year' + (interval === 1 ? '' : 's') + ' ago';
  interval = Math.floor(seconds / 2592000);
  if (interval >= 1) return interval + ' month' + (interval === 1 ? '' : 's') + ' ago';
  interval = Math.floor(seconds / 86400);
  if (interval >= 1) return interval + ' day' + (interval === 1 ? '' : 's') + ' ago';
  interval = Math.floor(seconds / 3600);
  if (interval >= 1) return interval + ' hour' + (interval === 1 ? '' : 's') + ' ago';
  interval = Math.floor(seconds / 60);
  if (interval >= 1) return interval + ' min' + (interval === 1 ? '' : 's') + ' ago';
  return 'Just now';
}

const MINT_BG = '#A5D6CD';

export default function FeedScreen() {
  const { colors } = useTheme();
  const [isCreatorVisible, setCreatorVisible] = useState(false);
  const [postToEdit, setPostToEdit] = useState<Post | undefined>(undefined);
  const [activeMenuPost, setActiveMenuPost] = useState<Post | null>(null);

  const openPostCreator = (post?: Post) => {
    if (post) setPostToEdit(post);
    else setPostToEdit(undefined);
    setCreatorVisible(true);
  };
  
  const closePostCreator = () => {
    setPostToEdit(undefined);
    setCreatorVisible(false);
  };
  const { user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [posts, setPosts] = useState<Post[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [refreshing, setRefreshing] = useState(false);
  const [hasError, setHasError] = useState(false);
  const loadingMoreRef = useRef(false);
  const pageRef = useRef(0);

  const loadPage = useCallback(async (pageNum: number, cat: string): Promise<{ posts: Post[]; hasMore: boolean; error?: boolean }> => {
    const offset = pageNum * PAGE_SIZE;
    const result = await loadPosts(user?.id, undefined, cat, PAGE_SIZE, offset);
    return { posts: result.posts, hasMore: result.hasMore, error: result.error };
  }, [user]);

  const loadInitial = useCallback(async (cat?: string) => {
    const categoryFilter = cat ?? activeCategory;
    setInitialLoading(true);
    pageRef.current = 0;
    const result = await loadPage(0, categoryFilter);
    setPosts(result.posts);
    setHasMore(result.hasMore);
    setHasError(result.error ?? false);
    setInitialLoading(false);
  }, [loadPage, activeCategory]);

  const loadMore = useCallback(async () => {
    if (loadingMoreRef.current || !hasMore) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    const nextPage = pageRef.current + 1;
    pageRef.current = nextPage;
    const result = await loadPage(nextPage, activeCategory);
    setPosts(prev => [...prev, ...result.posts]);
    setHasMore(result.hasMore);
    setLoadingMore(false);
    loadingMoreRef.current = false;
  }, [hasMore, loadPage, activeCategory]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    setHasError(false);
    pageRef.current = 0;
    const result = await loadPage(0, activeCategory);
    setPosts(result.posts);
    setHasMore(result.hasMore);
    setHasError(result.error ?? false);
    setRefreshing(false);
  }, [loadPage, activeCategory]);

  useEffect(() => {
    loadInitial();
  }, []);

  const handleCategoryChange = useCallback((cat: string) => {
    setActiveCategory(cat);
    setInitialLoading(true);
    setHasError(false);
    pageRef.current = 0;
    (async () => {
      const result = await loadPage(0, cat);
      setPosts(result.posts);
      setHasMore(result.hasMore);
      setHasError(result.error ?? false);
      setInitialLoading(false);
    })();
  }, [loadPage]);

  const handleLike = async (postId: string) => {
    if (!user) return router.push('/auth');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const success = await toggleLikePost(postId, user.id);
    if (success) {
      setPosts(prev => prev.map(p => p.id === postId ? { ...p, isLiked: !p.isLiked, likes: p.isLiked ? p.likes - 1 : p.likes + 1 } : p));
    }
  };

  const handleShare = async (post: Post) => {
    try {
      await Share.share({
        message: `Check out "${post.title}" by ${post.author} on Companion!\n\nhttps://companion.app/post/${post.id}`
      });
    } catch (error) {
      console.error(error);
    }
  };

  const handleDelete = async (postId: string) => {
    const success = await deletePost(postId);
    if (success) setPosts(prev => prev.filter(p => p.id !== postId));
  };

  const renderPost = ({ item: post }: { item: Post }) => (
    <Pressable 
      onPress={() => router.push(`/post/${post.id}`)}
      style={({ pressed }) => [
        styles.postCard,
        pressed && { opacity: 0.96, transform: [{ scale: 0.98 }] }
      ]}
    >
      <View style={styles.postHeader}>
        <View style={[styles.authorAvatar, { backgroundColor: '#E2E8F0', overflow: 'hidden' }]}>
          {post.authorAvatar ? (
            <Image source={{ uri: post.authorAvatar }} style={{ width: '100%', height: '100%' }} />
          ) : (
            <Feather name="user" size={16} color="#64748B" />
          )}
        </View>
        <View style={styles.authorMeta}>
          <Text style={styles.authorName}>{post.author}</Text>
          <Text style={styles.headerDate}>{timeAgo(post.createdAt)}</Text>
        </View>
        <Pressable onPress={() => setActiveMenuPost(activeMenuPost?.id === post.id ? null : post)} style={styles.optionsBtn}>
          <Feather name="more-horizontal" size={18} color="#94A3B8" />
        </Pressable>

        {activeMenuPost?.id === post.id && (
          <>
            <Pressable 
              style={{ position: 'absolute', width: 4000, height: 4000, top: -2000, left: -2000, zIndex: 9998 }}
              onPress={() => setActiveMenuPost(null)}
            />
            <Dropdown 
              post={post}
              user={user}
              onShare={() => { handleShare(post); setActiveMenuPost(null); }}
              onMakePrivate={() => { setActiveMenuPost(null); }}
              onEdit={() => { openPostCreator(post); setActiveMenuPost(null); }}
              onDelete={() => { handleDelete(post.id); setActiveMenuPost(null); }}
            />
          </>
        )}
      </View>

      <View style={{ position: 'relative' }}>
        {post.coverImage ? (
          <Image source={{ uri: post.coverImage }} style={styles.postImage} resizeMode="cover" />
        ) : (
          <LinearGradient 
            colors={(post.thumbnailStyle ? (THUMBNAIL_STYLES.find(t => t.id === post.thumbnailStyle)?.colors || ['#F1F5F9', '#E2E8F0']) : ['#F1F5F9', '#E2E8F0']) as [string, string, ...string[]]}
            style={[styles.postImage, { justifyContent: 'center', alignItems: 'center', padding: 20 }]}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 26, fontWeight: '800', textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.2)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4 }}>
              {post.title}
            </Text>
          </LinearGradient>
        )}
        
        {/* Floating Category Badge */}
        {post.category && (
          <View style={[styles.floatingCategory, { backgroundColor: 'rgba(15, 23, 42, 0.85)' }]}>
            <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 }}>{post.category}</Text>
          </View>
        )}
      </View>

      <View style={styles.contentArea}>
        {!post.thumbnailStyle && (
          <Text style={styles.postTitle} numberOfLines={2}>{post.title}</Text>
        )}
        <Text style={styles.excerpt} numberOfLines={3}>{excerpt(post.content)}</Text>
        
        <View style={[styles.metaRow, { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9' }]}>
          <Pressable onPress={() => handleLike(post.id)} style={styles.metaAction}>
            <Feather name={post.isLiked ? 'heart' : 'heart'} size={20} color={post.isLiked ? '#EF4444' : '#64748B'} />
            <Text style={[styles.metaCount, post.isLiked && { color: '#EF4444' }]}>{post.likes}</Text>
          </Pressable>
          <Pressable onPress={() => handleShare(post)} style={styles.metaAction}>
            <Feather name="share-2" size={18} color="#64748B" />
          </Pressable>
        </View>
      </View>
    </Pressable>
  );

  const renderEmpty = () => (
    <View style={[styles.card, { alignItems: 'center', padding: 40 }]}>
      <Feather name="file-text" size={48} color="#94A3B8" style={{ marginBottom: 12 }} />
      <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700', marginBottom: 6 }}>No Posts Yet</Text>
      <Text style={{ color: colors.textSecondary, textAlign: 'center', marginBottom: 20 }}>
        Be the first to generate and share an AI study note!
      </Text>
      {user?.role === 'admin' && (
        <Pressable onPress={() => openPostCreator()} style={[styles.publishBtn, { backgroundColor: colors.primary }]}>
          <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>Create Your First Post</Text>
        </Pressable>
      )}
    </View>
  );

  const renderFooter = () => {
    if (loadingMore) {
      return (
        <View style={{ paddingVertical: 20, alignItems: 'center' }}>
          <ActivityIndicator color="#2563EB" size="small" />
          <Text style={{ color: '#64748B', fontSize: 13, marginTop: 8 }}>Loading more...</Text>
        </View>
      );
    }
    if (!hasMore && posts.length > 0) {
      return (
        <View style={{ paddingVertical: 24, alignItems: 'center' }}>
          <Text style={{ color: '#94A3B8', fontSize: 13 }}>All posts loaded</Text>
        </View>
      );
    }
    return null;
  };

  return (
    <View style={[styles.container, { backgroundColor: '#F8FAFC' }]}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      
      {/* Blurred Sticky Header over FlatList */}
      <View style={{ flex: 1 }}>
        {initialLoading ? (
          <View style={[styles.scrollContent, { paddingTop: insets.top + 160 }]}>
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </View>
        ) : hasError ? (
          <View style={[styles.card, { alignItems: 'center', padding: 40, marginHorizontal: 20, marginTop: insets.top + 160 }]}>
            <Feather name="alert-triangle" size={48} color="#EF4444" style={{ marginBottom: 12 }} />
            <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700', marginBottom: 6 }}>Database Offline</Text>
            <Text style={{ color: colors.textSecondary, textAlign: 'center', marginBottom: 20 }}>
              Unable to reach the database. It might be down or timing out.
            </Text>
            <Pressable onPress={() => loadInitial()} style={[styles.publishBtn, { backgroundColor: colors.primary }]}>
              <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>Refresh Page</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={posts}
            keyExtractor={(item) => item.id}
            renderItem={renderPost}
            contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 160 }]}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} progressViewOffset={insets.top + 140} />}
            onEndReached={loadMore}
            onEndReachedThreshold={0.3}
            ListEmptyComponent={renderEmpty}
            ListFooterComponent={renderFooter}
          />
        )}
      </View>

      {/* Floating Solid Header */}
      <View style={[styles.floatingHeader, { paddingTop: insets.top }]}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.headerTitle}>Feed</Text>
            <Text style={{ color: '#64748B', fontSize: 14 }}>Browse curated study notes</Text>
          </View>
          <Pressable onPress={() => router.push('/search')} style={styles.searchIconBtn}>
            <Feather name="search" size={20} color="#0F172A" />
          </Pressable>
        </View>

        <View style={{ paddingBottom: 16 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20 }}>
            {CATEGORIES.map(c => {
              const isActive = activeCategory === c;
              return (
                <Pressable
                  key={c}
                  onPress={() => {
                    Haptics.selectionAsync();
                    handleCategoryChange(c);
                  }}
                  style={[
                    { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 24, marginRight: 8, borderWidth: 1 }, 
                    isActive ? { backgroundColor: '#0F172A', borderColor: '#0F172A' } : { backgroundColor: 'rgba(255,255,255,0.7)', borderColor: '#E2E8F0' }
                  ]}
                >
                  <Text style={{ fontWeight: '700', fontSize: 13, color: isActive ? '#FFFFFF' : '#64748B' }}>{c}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </View>



      <PostCreatorModal
        visible={isCreatorVisible}
        onClose={closePostCreator}
          onPostCreated={(post) => setPosts(prev => {
            const exists = prev.find(p => p.id === post.id);
            if (exists) return prev.map(p => p.id === post.id ? post : p);
            return [post, ...prev];
          })}
        initialPost={postToEdit}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerContainer: {
    paddingHorizontal: 12,
    paddingBottom: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 12,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0F172A',
  },
  searchIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingHorizontal: 0,
    paddingBottom: 160,
  },
  postCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    marginBottom: 20,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    elevation: 2,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  publishBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderRadius: 20,
  },
  floatingHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  optionsBtn: {
    padding: 6,
  },
  authorAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  authorName: {
    fontWeight: '700',
    fontSize: 14,
    color: '#0F172A',
  },
  headerDate: {
    fontSize: 10,
    color: '#94A3B8',
    fontWeight: '400',
    marginTop: 1,
  },
  authorMeta: {
    flex: 1,
  },
  postImage: {
    width: '100%',
    aspectRatio: 16 / 10,
  },
  floatingCategory: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    overflow: 'hidden',
  },
  contentArea: {
    padding: 20,
  },
  postTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 28,
    marginBottom: 8,
  },
  excerpt: {
    fontSize: 15,
    lineHeight: 22,
    color: '#475569',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metaAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
  },
  metaCount: {
    fontSize: 14,
    color: '#94A3B8',
    fontWeight: '600',
  },

});
