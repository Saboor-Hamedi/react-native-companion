import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, StatusBar, ActivityIndicator, Platform, KeyboardAvoidingView, TextInput, Image, Share, Modal, DeviceEventEmitter } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useTheme, shadows } from '@/constants/Theme';
import Feather from '@expo/vector-icons/Feather';
import MarkdownText from '@/components/ui/MarkdownText';
import { loadPosts, toggleLikePost, deletePost, Post } from '@/features/posts/PostManager';
import { usePostCreator } from '@/services/PostCreatorContext';
import { useAuth } from '@/services/AuthContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PostCreatorModal from '@/components/PostCreatorModal';
import Dropdown from '@/components/Dropdown';
import SearchComponent from '@/components/SearchComponent';
import { LinearGradient } from 'expo-linear-gradient';

const CATEGORIES = ['All', 'Study Notes', 'Discussion', 'Question', 'Resources', 'Tips'];
const THUMBNAIL_STYLES = [
  { id: 'gradient-blue', colors: ['#4FACFE', '#00F2FE'] },
  { id: 'gradient-orange', colors: ['#FA709A', '#FEE140'] },
  { id: 'gradient-purple', colors: ['#667EEA', '#764BA2'] },
  { id: 'gradient-green', colors: ['#43E97B', '#38F9D7'] },
  { id: 'solid-dark', colors: ['#0F172A', '#1E293B'] },
];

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
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [currentSearch, setCurrentSearch] = useState<string>('');

  const fetchPosts = useCallback(async (searchQuery?: string, cat?: string) => {
    setIsLoading(true);
    const categoryFilter = cat ?? activeCategory;
    const data = await loadPosts(user?.id, searchQuery || undefined, categoryFilter);
    setPosts(data);
    setIsLoading(false);
  }, [user, activeCategory]);

  useEffect(() => {
    const subscription = DeviceEventEmitter.addListener('POST_CREATED', () => {
      fetchPosts();
    });
    return () => subscription.remove();
  }, [fetchPosts]);

  useFocusEffect(useCallback(() => {
    fetchPosts();
  }, [fetchPosts]));

  const handleLike = async (postId: string) => {
    if (!user) return router.push('/auth');
    const success = await toggleLikePost(postId, user.id);
    if (success) fetchPosts();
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
    if (success) fetchPosts();
  };

  return (
    <View style={[styles.container, { backgroundColor: MINT_BG }]}>
      <StatusBar barStyle="dark-content" backgroundColor={MINT_BG} />
      
      {/* Search Bar Header */}
      <View style={[styles.headerContainer, { paddingTop: insets.top + 10 }]}>
        <SearchComponent onSearch={(q) => { setCurrentSearch(q); fetchPosts(q, activeCategory); }} />
      </View>

      {/* Category Filters */}
      <View style={{ paddingBottom: 12 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20 }}>
          {CATEGORIES.map(c => {
            const isActive = activeCategory === c;
            return (
              <Pressable
                key={c}
                onPress={() => { setActiveCategory(c); fetchPosts(currentSearch, c); }}
                style={[{ paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, marginRight: 8, borderWidth: 1 }, isActive ? { backgroundColor: '#2563EB', borderColor: '#2563EB' } : { backgroundColor: '#F8FAFC', borderColor: '#E2E8F0' }]}
              >
                <Text style={{ fontWeight: '600', fontSize: 13, color: isActive ? '#FFFFFF' : '#64748B' }}>{c}</Text>
              </Pressable>
            )
          })}
        </ScrollView>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, zIndex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {currentSearch ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 16 }}>
              <Text style={{ fontSize: 16, color: '#64748B', fontWeight: '600' }}>
                Results for "{currentSearch}"
              </Text>
              <Pressable onPress={() => { setCurrentSearch(''); fetchPosts('', activeCategory); }}>
                <Text style={{ color: '#EF4444', fontWeight: '700' }}>Clear</Text>
              </Pressable>
            </View>
          ) : null}

          {isLoading ? (
            <View style={{ padding: 40, alignItems: 'center' }}>
              <ActivityIndicator color="#FFFFFF" size="large" />
              <Text style={{ color: '#FFFFFF', marginTop: 12, fontWeight: '600' }}>Loading community posts...</Text>
            </View>
          ) : posts.length === 0 ? (
            <View style={[styles.card, { alignItems: 'center', padding: 40 }]}>
              <Feather name="file-text" size={48} color="#94A3B8" style={{ marginBottom: 12 }} />
              <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700', marginBottom: 6 }}>No Posts Yet</Text>
              <Text style={{ color: colors.textSecondary, textAlign: 'center', marginBottom: 20 }}>
                Be the first to generate and share an AI study note!
              </Text>
              {user?.role === 'admin' && (
                <Pressable onPress={() => openPostCreator()} style={[styles.publishBtn, { backgroundColor: colors.primary }]}>
                  <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>✨ Create Your First Post</Text>
                </Pressable>
              )}
            </View>
          ) : (
            posts.map((post) => (
              <Pressable key={post.id} onPress={() => router.push(`/post/${post.id}`)} style={[styles.postCard, shadows.sm]}>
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

                  {/* Popover Dropdown */}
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

                {/* Post Cover or Rich Thumbnail */}
                {post.coverImage ? (
                  <Pressable onPress={() => router.push(`/post/${post.id}`)}>
                    <Image source={{ uri: post.coverImage }} style={styles.postImage} resizeMode="cover" />
                  </Pressable>
                ) : post.thumbnailStyle ? (
                  <Pressable onPress={() => router.push(`/post/${post.id}`)}>
                    <LinearGradient 
                      colors={THUMBNAIL_STYLES.find(t => t.id === post.thumbnailStyle)?.colors || ['#F1F5F9', '#E2E8F0']}
                      style={[styles.postImage, { justifyContent: 'center', alignItems: 'center', padding: 20 }]}
                    >
                      <Text style={{ color: '#FFFFFF', fontSize: 24, fontWeight: '800', textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.3)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4 }}>
                        {post.title}
                      </Text>
                    </LinearGradient>
                  </Pressable>
                ) : null}

                {/* Post Content */}
                <Pressable onPress={() => router.push(`/post/${post.id}`)} style={styles.postContentContainer}>
                  {!post.thumbnailStyle && <Text style={styles.postTitle} numberOfLines={2}>{post.title}</Text>}
                  <Text style={styles.postBody} numberOfLines={3}>{post.content}</Text>
                </Pressable>

                <View style={styles.postFooter}>
                  <Pressable onPress={() => handleLike(post.id)} style={styles.footerAction}>
                    <Feather name="heart" size={16} color={post.isLiked ? '#EF4444' : '#94A3B8'} />
                    <Text style={[styles.footerActionText, post.isLiked && { color: '#EF4444' }]}>{post.likes}</Text>
                  </Pressable>
                  
                  <Pressable onPress={() => handleShare(post)} style={[styles.footerAction, { marginLeft: 'auto' }]}>
                    <Feather name="share" size={16} color="#94A3B8" />
                  </Pressable>
                </View>
              </Pressable>
            ))
          )}
        </ScrollView>
        <PostCreatorModal
          visible={isCreatorVisible}
          onClose={closePostCreator}
          onPostCreated={fetchPosts}
          initialPost={postToEdit}
        />
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerContainer: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    zIndex: 9999,
    elevation: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 20,
    paddingHorizontal: 16,
    height: 48,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 16,
    color: '#0F172A',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 120, // Leave lots of room for floating tab bar and FAB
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
  }
});
