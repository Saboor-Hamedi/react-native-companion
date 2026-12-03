import React, { useState, useEffect, useRef, useCallback } from 'react';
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
  const loadingMoreSearchRef = useRef(false);
  const searchPageRef = useRef(0);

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
    searchPageRef.current = 0;
    const result = await loadPosts(user?.id, q.trim(), undefined, SEARCH_PAGE_SIZE, 0);
    setResults(result.posts);
    setSearchHasMore(result.hasMore);
    setSearching(false);
  };

  const loadMoreSearch = useCallback(async () => {
    if (loadingMoreSearchRef.current || !searchHasMore) return;
    loadingMoreSearchRef.current = true;
    setLoadingMoreSearch(true);
    searchPageRef.current += 1;
    const offset = searchPageRef.current * SEARCH_PAGE_SIZE;
    const result = await loadPosts(user?.id, query, undefined, SEARCH_PAGE_SIZE, offset);
    setResults(prev => [...prev, ...result.posts]);
    setSearchHasMore(result.hasMore);
    setLoadingMoreSearch(false);
    loadingMoreSearchRef.current = false;
  }, [searchHasMore, query, user?.id]);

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
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 20) }]}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Feather name="arrow-left" size={24} color="#0F172A" />
          </Pressable>
          <View style={styles.searchBar}>
            <Feather name="search" size={18} color="#94A3B8" />
            <TextInput
              ref={inputRef}
              style={styles.searchInput}
              placeholder="Search study notes..."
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
                </View>

                <View style={{ position: 'relative' }}>
                  {post.coverImage ? (
                    <Image source={{ uri: post.coverImage }} style={styles.postImage} resizeMode="cover" />
                  ) : post.thumbnailStyle ? (
                    <LinearGradient
                      colors={(THUMBNAIL_STYLES.find(t => t.id === post.thumbnailStyle)?.colors || ['#F1F5F9', '#E2E8F0']) as [string, string, ...string[]]}
                      style={[styles.postImage, { justifyContent: 'center', alignItems: 'center', padding: 20 }]}
                    >
                      <Text style={{ color: '#FFFFFF', fontSize: 22, fontWeight: '800', textAlign: 'center' }}>
                        {post.title}
                      </Text>
                    </LinearGradient>
                  ) : (
                    <View style={[styles.postImage, { backgroundColor: '#F8FAFC', justifyContent: 'center', alignItems: 'center' }]}>
                      <Feather name="file-text" size={32} color="#CBD5E1" />
                    </View>
                  )}
                </View>

                <View style={styles.contentArea}>
                  {!post.thumbnailStyle && (
                    <Text style={styles.postTitle} numberOfLines={1}>{post.title}</Text>
                  )}
                  <Text style={styles.excerpt} numberOfLines={2}>{excerpt(post.content)}</Text>
                  <View style={styles.metaRow}>
                    <Pressable onPress={() => handleLike(post.id)} style={styles.metaAction}>
                      <Ionicons name={post.isLiked ? 'heart' : 'heart-outline'} size={20} color={post.isLiked ? '#EF4444' : '#94A3B8'} />
                      <Text style={[styles.metaCount, post.isLiked && { color: '#EF4444' }]}>{post.likes}</Text>
                    </Pressable>
                    <Text style={styles.metaDot}>·</Text>
                    <Pressable onPress={() => handleShare(post)} style={styles.metaAction}>
                      <Feather name="share" size={18} color="#94A3B8" />
                    </Pressable>
                  </View>
                </View>
              </Pressable>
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
    paddingHorizontal: 12,
    paddingBottom: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    zIndex: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 24,
    paddingHorizontal: 16,
    height: 44,
    borderWidth: 1,
    borderColor: '#E2E8F0',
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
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
    borderRadius: 8,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  authorAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  authorMeta: {
    flex: 1,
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
  postImage: {
    width: '100%',
    aspectRatio: 16 / 9,
  },
  contentArea: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  postTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 22,
    marginBottom: 6,
  },
  excerpt: {
    fontSize: 13,
    lineHeight: 18,
    color: '#64748B',
    marginBottom: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },

  metaDot: {
    fontSize: 10,
    color: '#CBD5E1',
    marginHorizontal: 2,
  },
  metaAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  metaCount: {
    fontSize: 14,
    color: '#94A3B8',
    fontWeight: '600',
  },

});
