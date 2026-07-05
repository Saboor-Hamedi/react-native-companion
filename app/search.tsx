import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, FlatList, Keyboard, ActivityIndicator, Share, Image, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/services/AuthContext';
import { getApiBase } from '@/utils/apiBase';
import { loadPosts, toggleLikePost, Post } from '@/features/posts/PostManager';
import { useTheme } from '@/constants/Theme';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import SkeletonCard from '@/components/ui/SkeletonCard';

const SEARCH_PAGE_SIZE = 15;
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

export default function SearchScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { colors } = useTheme();
  const inputRef = useRef<TextInput>(null);

  const [query, setQuery] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [results, setResults] = useState<Post[]>([]);
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchHasMore, setSearchHasMore] = useState(false);
  const [loadingMoreSearch, setLoadingMoreSearch] = useState(false);

  useEffect(() => {
    inputRef.current?.focus();
    loadHistory();
  }, []);

  const loadHistory = async () => {
    if (!user?.id) return;
    try {
      setLoadingHistory(true);
      const res = await fetch(`${getApiBase()}/api/search/history?userId=${user.id}`);
      if (res.ok) {
        const data = await res.json();
        setHistory(data.map((d: any) => d.query));
      }
    } catch (e) {
    } finally {
      setLoadingHistory(false);
    }
  };

  const removeHistory = async (q: string) => {
    if (!user?.id) return;
    setHistory(prev => prev.filter(h => h !== q));
    try {
      await fetch(`${getApiBase()}/api/search/history?userId=${user.id}&query=${encodeURIComponent(q)}`, { method: 'DELETE' });
    } catch (e) {}
  };

  const clearAllHistory = async () => {
    if (!user?.id) return;
    setHistory([]);
    try {
      await fetch(`${getApiBase()}/api/search/history?userId=${user.id}`, { method: 'DELETE' });
    } catch (e) {}
  };

  const doSearch = async (q: string) => {
    setQuery(q);
    if (!q.trim()) {
      setResults([]);
      setHasSearched(false);
      return;
    }
    Keyboard.dismiss();
    setSearching(true);
    setHasSearched(true);
    const result = await loadPosts(user?.id, q.trim(), undefined, SEARCH_PAGE_SIZE, 0);
    setResults(result.posts);
    setSearchHasMore(result.hasMore);
    setSearching(false);
  };

  const loadMoreSearch = async () => {
    if (loadingMoreSearch || !searchHasMore) return;
    setLoadingMoreSearch(true);
    const offset = results.length;
    const result = await loadPosts(user?.id, query, undefined, SEARCH_PAGE_SIZE, offset);
    setResults(prev => [...prev, ...result.posts]);
    setSearchHasMore(result.hasMore);
    setLoadingMoreSearch(false);
  };

  const handleLike = async (postId: string) => {
    if (!user) return router.push('/auth');
    const success = await toggleLikePost(postId, user.id);
    if (success) {
      setResults(prev => prev.map(p => p.id === postId ? { ...p, isLiked: !p.isLiked, likes: p.isLiked ? p.likes - 1 : p.likes + 1 } : p));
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

  return (
    <View style={[styles.container, { backgroundColor: '#A5D6CD' }]}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Feather name="chevron-left" size={28} color="#0F172A" />
          </Pressable>
          <View style={styles.searchBar}>
            <Feather name="search" size={18} color="#94A3B8" />
            <TextInput
              ref={inputRef}
              style={styles.searchInput}
              placeholder="Search for study notes..."
              placeholderTextColor="#94A3B8"
              value={query}
              onChangeText={(t) => {
                setQuery(t);
                if (!t.trim()) {
                  setResults([]);
                  setHasSearched(false);
                }
              }}
              onSubmitEditing={(e) => doSearch(e.nativeEvent.text)}
              returnKeyType="search"
            />
            {query.length > 0 && (
              <Pressable onPress={() => { setQuery(''); setResults([]); setHasSearched(false); inputRef.current?.focus(); }} style={{ padding: 4 }}>
                <Feather name="x-circle" size={18} color="#94A3B8" />
              </Pressable>
            )}
          </View>
        </View>
      </View>

      {hasSearched ? (
        searching ? (
          <View style={{ paddingHorizontal: 20, paddingTop: 16 }}>
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </View>
        ) : results.length === 0 ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 }}>
            <Feather name="file-text" size={48} color="#94A3B8" style={{ marginBottom: 12 }} />
            <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '700', marginBottom: 6 }}>No Results</Text>
            <Text style={{ color: '#64748B', textAlign: 'center' }}>No posts found for "{query}". Try a different search term.</Text>
          </View>
        ) : (
          <FlatList
            data={results}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
            ListHeaderComponent={
              <Text style={{ fontSize: 14, color: '#64748B', fontWeight: '600', marginBottom: 12, marginTop: 4 }}>
                {results.length} result{results.length !== 1 ? 's' : ''} for "{query}"
              </Text>
            }
            ListFooterComponent={
              loadingMoreSearch ? (
                <View style={{ paddingVertical: 20, alignItems: 'center' }}>
                  <ActivityIndicator color="#2563EB" size="small" />
                </View>
              ) : !searchHasMore && results.length > 0 ? (
                <View style={{ paddingVertical: 24, alignItems: 'center' }}>
                  <Text style={{ color: '#94A3B8', fontSize: 13 }}>All results loaded</Text>
                </View>
              ) : null
            }
            onEndReached={loadMoreSearch}
            onEndReachedThreshold={0.3}
            renderItem={({ item: post }) => (
              <View style={styles.postCard}>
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
            )}
          />
        )
      ) : (
        <View style={{ flex: 1 }}>
          <View style={styles.historySection}>
            <View style={styles.historyHeader}>
              <Text style={styles.recentTitle}>Recent Searches</Text>
              {history.length > 0 && (
                <Pressable onPress={clearAllHistory}>
                  <Text style={styles.clearAllText}>Clear All</Text>
                </Pressable>
              )}
            </View>
            {loadingHistory ? (
              <ActivityIndicator style={{ padding: 20 }} />
            ) : history.length === 0 ? (
              <View style={{ alignItems: 'center', paddingVertical: 40 }}>
                <Feather name="clock" size={32} color="#94A3B8" style={{ marginBottom: 12 }} />
                <Text style={{ color: '#64748B', fontSize: 15 }}>No recent searches</Text>
              </View>
            ) : (
              history.map((item) => (
                <View key={item} style={styles.historyItem}>
                  <Pressable style={styles.historyRow} onPress={() => doSearch(item)}>
                    <Feather name="clock" size={16} color="#94A3B8" />
                    <Text style={styles.historyItemText} numberOfLines={1}>{item}</Text>
                  </Pressable>
                  <Pressable onPress={() => removeHistory(item)} style={{ padding: 8 }}>
                    <Feather name="x" size={16} color="#CBD5E1" />
                  </Pressable>
                </View>
              ))
            )}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: '#A5D6CD',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 44,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    marginLeft: 10,
    fontSize: 16,
    color: '#0F172A',
  },
  historySection: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginTop: 16,
    borderRadius: 16,
    paddingVertical: 8,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  recentTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },
  clearAllText: {
    fontSize: 13,
    color: '#3B82F6',
    fontWeight: '500',
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingVertical: 14,
  },
  historyItemText: {
    marginLeft: 12,
    fontSize: 15,
    color: '#334155',
    flex: 1,
  },
  postCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingVertical: 16,
    marginBottom: 16,
    overflow: 'hidden',
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 12,
    marginBottom: 14,
  },
  authorAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  authorMeta: {
    flex: 1,
  },
  authorName: {
    fontWeight: '700',
    fontSize: 15,
    color: '#0F172A',
  },
  postDate: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '500',
  },
  postImage: {
    width: '100%',
    aspectRatio: 16 / 9,
    marginBottom: 14,
  },
  postContentContainer: {
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  postTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 6,
  },
  postBody: {
    fontSize: 15,
    lineHeight: 22,
    color: '#334155',
  },
  postFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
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
