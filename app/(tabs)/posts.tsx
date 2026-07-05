import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, StatusBar, ActivityIndicator, Platform, Image, Share, RefreshControl, FlatList } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme, shadows } from '@/constants/Theme';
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

const CATEGORIES = ['All', 'Study Notes', 'Discussion', 'Question', 'Resources', 'Tips'];
const PAGE_SIZE = 15;
const THUMBNAIL_STYLES = [
  { id: 'gradient-blue', colors: ['#4FACFE', '#00F2FE'] },
  { id: 'gradient-orange', colors: ['#FA709A', '#FEE140'] },
  { id: 'gradient-purple', colors: ['#667EEA', '#764BA2'] },
  { id: 'gradient-green', colors: ['#43E97B', '#38F9D7'] },
  { id: 'solid-dark', colors: ['#0F172A', '#1E293B'] },
];

function stripMarkdown(text: string): string {
  return text
    .replace(/^###\s*/gm, '')
    .replace(/^##\s*/gm, '')
    .replace(/^#\s*/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/`(.*?)`/g, '$1')
    .replace(/^>\s*/gm, '')
    .replace(/^[-*•]\s*/gm, '')
    .replace(/^\d+\.\s*/gm, '')
    .replace(/^```[\s\S]*?```/gm, '')
    .trim();
}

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

export default function PostsScreen() {
  const { colors } = useTheme();
  const [isCreatorVisible, setCreatorVisible] = useState(false);
  const [postToEdit, setPostToEdit] = useState<Post | undefined>(undefined);
  const [activeMenuPost, setActiveMenuPost] = useState<Post | null>(null);

  const openPostCreator = (post?: Post) => {
    if (post) setPostToEdit(post);
    else setPostToEdit(null);
    setCreatorVisible(true);
  };
  
  const closePostCreator = () => {
    setPostToEdit(null);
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

  const loadPage = useCallback(async (pageNum: number, cat: string, existing: Post[]): Promise<{ posts: Post[]; hasMore: boolean }> => {
    const offset = pageNum * PAGE_SIZE;
    const result = await loadPosts(user?.id, undefined, cat, PAGE_SIZE, offset);
    return { posts: result.posts, hasMore: result.hasMore };
  }, [user]);

  const loadInitial = useCallback(async (cat?: string) => {
    const categoryFilter = cat ?? activeCategory;
    setInitialLoading(true);
    const result = await loadPage(0, categoryFilter, []);
    setPosts(result.posts);
    setHasMore(result.hasMore);
    setInitialLoading(false);
  }, [loadPage, activeCategory]);

  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    const nextPage = Math.ceil(posts.length / PAGE_SIZE);
    const result = await loadPage(nextPage, activeCategory, posts);
    setPosts(prev => [...prev, ...result.posts]);
    setHasMore(result.hasMore);
    setLoadingMore(false);
  }, [loadingMore, hasMore, loadPage, activeCategory, posts.length]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    const result = await loadPage(0, activeCategory, []);
    setPosts(result.posts);
    setHasMore(result.hasMore);
    setRefreshing(false);
  }, [loadPage, activeCategory]);

  useEffect(() => {
    loadInitial();
  }, []);

  const handleCategoryChange = useCallback((cat: string) => {
    setActiveCategory(cat);
    setInitialLoading(true);
    (async () => {
      const result = await loadPage(0, cat, []);
      setPosts(result.posts);
      setHasMore(result.hasMore);
      setInitialLoading(false);
    })();
  }, [loadPage]);

  const handleLike = async (postId: string) => {
    if (!user) return router.push('/auth');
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
    <View style={[styles.postCard, shadows.sm]}>
      <View style={styles.postHeader}>
        <View style={[styles.authorAvatar, { backgroundColor: '#E2E8F0', overflow: 'hidden' }]}>
          {post.authorAvatar ? (
            <Image source={{ uri: post.authorAvatar }} style={{ width: '100%', height: '100%' }} />
          ) : (
            <Feather name="user" size={22} color="#64748B" />
          )}
        </View>
        <View style={styles.authorMeta}>
          <Text style={styles.authorName}>{post.author}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={styles.postDate}>{timeAgo(post.createdAt)}</Text>
            {post.category && (
              <>
                <Text style={{ color: '#CBD5E1', fontSize: 10 }}>•</Text>
                <Text style={{ color: '#3B82F6', fontSize: 12, fontWeight: '600' }}>{post.category}</Text>
              </>
            )}
          </View>
        </View>
        <Pressable onPress={() => setActiveMenuPost(activeMenuPost?.id === post.id ? null : post)} style={styles.optionsBtn}>
          <Feather name="more-horizontal" size={20} color="#64748B" />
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

      {post.coverImage ? (
        <Image source={{ uri: post.coverImage }} style={styles.postImage} resizeMode="cover" />
      ) : post.thumbnailStyle ? (
        <LinearGradient 
          colors={THUMBNAIL_STYLES.find(t => t.id === post.thumbnailStyle)?.colors || ['#F1F5F9', '#E2E8F0']}
          style={[styles.postImage, { justifyContent: 'center', alignItems: 'center', padding: 20 }]}
        >
          <Text style={{ color: '#FFFFFF', fontSize: 24, fontWeight: '800', textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.3)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4 }}>
            {post.title}
          </Text>
        </LinearGradient>
      ) : null}

      <View style={styles.postContentContainer}>
        {!post.thumbnailStyle && <Text style={styles.postTitle} numberOfLines={2}>{post.title}</Text>}
        <Text style={styles.postBody} numberOfLines={3}>{stripMarkdown(post.content)}</Text>
      </View>

      <View style={styles.postFooter}>
        <Pressable onPress={() => handleLike(post.id)} style={styles.footerAction}>
          <Ionicons name={post.isLiked ? 'heart' : 'heart-outline'} size={18} color={post.isLiked ? '#EF4444' : '#94A3B8'} />
          <Text style={[styles.footerActionText, post.isLiked && { color: '#EF4444' }]}>{post.likes}</Text>
        </Pressable>
        
        <Pressable onPress={() => router.push(`/post/${post.id}`)} style={styles.readMoreBtn}>
          <Text style={styles.readMoreText}>Read more</Text>
        </Pressable>

        <Pressable onPress={() => handleShare(post)} style={[styles.footerAction, { marginLeft: 'auto' }]}>
          <Feather name="share" size={16} color="#94A3B8" />
        </Pressable>
      </View>
    </View>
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
    <View style={[styles.container, { backgroundColor: MINT_BG }]}>
      <StatusBar barStyle="dark-content" backgroundColor={MINT_BG} />
      
      <View style={[styles.headerContainer, { paddingTop: insets.top + 10 }]}>
        <View style={styles.headerRow}>
          <Text style={styles.headerTitle}>Catalog</Text>
          <Pressable onPress={() => router.push('/search')} style={styles.searchIconBtn}>
            <Feather name="search" size={22} color="#0F172A" />
          </Pressable>
        </View>
      </View>

      <View style={{ paddingBottom: 12 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20 }}>
          {CATEGORIES.map(c => {
            const isActive = activeCategory === c;
            return (
              <Pressable
                key={c}
                onPress={() => handleCategoryChange(c)}
                style={[{ paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, marginRight: 8, borderWidth: 1 }, isActive ? { backgroundColor: '#2563EB', borderColor: '#2563EB' } : { backgroundColor: '#F8FAFC', borderColor: '#E2E8F0' }]}
              >
                <Text style={{ fontWeight: '600', fontSize: 13, color: isActive ? '#FFFFFF' : '#64748B' }}>{c}</Text>
              </Pressable>
            )
          })}
        </ScrollView>
      </View>

      {initialLoading ? (
        <View style={styles.scrollContent}>
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </View>
      ) : (
        <FlatList
          data={posts}
          keyExtractor={(item) => item.id}
          renderItem={renderPost}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#FFFFFF" />}
          onEndReached={loadMore}
          onEndReachedThreshold={0.3}
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={renderFooter}
        />
      )}

      <PostCreatorModal
        visible={isCreatorVisible}
        onClose={closePostCreator}
        onPostCreated={(post) => setPosts(prev => [post, ...prev])}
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
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0F172A',
  },
  searchIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingHorizontal: 12,
    paddingBottom: 120,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
  },
  publishBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderRadius: 20,
  },
  postCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingVertical: 18,
    marginBottom: 20,
    overflow: 'hidden',
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    gap: 12,
    marginBottom: 16,
  },
  optionsBtn: {
    padding: 8,
  },
  authorAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  authorName: {
    fontWeight: '700',
    fontSize: 16,
  },
  postDate: {
    fontSize: 13,
    marginTop: 2,
    fontWeight: '500',
  },
  deleteBtn: {
    padding: 8,
  },
  authorMeta: {
    flex: 1,
  },
  postImage: {
    width: '100%',
    aspectRatio: 16 / 9,
    marginBottom: 16,
  },
  postContentContainer: {
    paddingHorizontal: 18,
    marginBottom: 16,
  },
  postTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 6,
  },
  postBody: {
    fontSize: 16,
    lineHeight: 24,
    color: '#334155',
    letterSpacing: 0.2,
  },
  postFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    gap: 20,
  },
  footerAction: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  footerActionText: {
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 6,
  },
  readMoreBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
  },
  readMoreText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#3B82F6',
  },
});
