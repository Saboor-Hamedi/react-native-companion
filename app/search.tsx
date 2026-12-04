import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  FlatList,
  Keyboard,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/services/AuthContext';
import { getApiBase } from '@/utils/apiBase';
import { loadPosts, toggleLikePost, Post } from '@/features/posts/PostManager';
import { useTheme, borderRadius } from '@/constants/Theme';
import Feather from '@expo/vector-icons/Feather';
import SkeletonCard from '@/components/ui/SkeletonCard';
import PostCard from '@/components/posts/PostCard';
import { getBookmarkedPostIds, toggleBookmarkPost } from '@/utils/posts';
import * as Haptics from 'expo-haptics';

const SEARCH_PAGE_SIZE = 15;

export default function SearchScreen() {
  const router = useRouter();
  const { q: initialQueryParam } = useLocalSearchParams<{ q?: string }>();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { user } = useAuth();
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const [query, setQuery] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [results, setResults] = useState<Post[]>([]);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchHasMore, setSearchHasMore] = useState(false);
  const [loadingMoreSearch, setLoadingMoreSearch] = useState(false);
  const loadingMoreSearchRef = useRef(false);
  const searchPageRef = useRef(0);

  useEffect(() => {
    loadHistory();
    getBookmarkedPostIds().then(setBookmarkedIds);
    const paramQ = typeof initialQueryParam === 'string' ? initialQueryParam.trim() : '';
    if (paramQ) {
      doSearch(paramQ);
    } else {
      inputRef.current?.focus();
    }
  }, [initialQueryParam]);

  const loadHistory = async () => {
    if (!user?.id) return;
    try {
      setLoadingHistory(true);
      const res = await fetch(`${getApiBase()}/api/search/history?userId=${user.id}`);
      if (res.ok) {
        const data = await res.json();
        setHistory(data.map((d: any) => d.query));
      }
    } catch {
      // ignore
    } finally {
      setLoadingHistory(false);
    }
  };

  const removeHistory = async (q: string) => {
    if (!user?.id) return;
    setHistory((prev) => prev.filter((h) => h !== q));
    try {
      await fetch(
        `${getApiBase()}/api/search/history?userId=${user.id}&query=${encodeURIComponent(q)}`,
        { method: 'DELETE' }
      );
    } catch {}
  };

  const clearAllHistory = async () => {
    if (!user?.id) return;
    setHistory([]);
    try {
      await fetch(`${getApiBase()}/api/search/history?userId=${user.id}`, { method: 'DELETE' });
    } catch {}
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
    setResults((prev) => [...prev, ...result.posts]);
    setSearchHasMore(result.hasMore);
    setLoadingMoreSearch(false);
    loadingMoreSearchRef.current = false;
  }, [searchHasMore, query, user?.id]);

  const handleLike = async (postId: string) => {
    if (!user) return router.push('/auth');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const success = await toggleLikePost(postId, user.id);
    if (success) {
      setResults((prev) =>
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

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={colors.statusBarStyle} />

      <View
        style={[
          styles.header,
          {
            paddingTop: Math.max(insets.top, 20),
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={[styles.headerRow, { width: '100%', maxWidth: 740, alignSelf: 'center' }]}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={8}
            style={({ pressed }) => [styles.backButton, pressed && { opacity: 0.6 }]}
          >
            <Feather name="arrow-left" size={22} color={colors.text} />
          </Pressable>
          <View
            style={[
              styles.searchBar,
              { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
            ]}
          >
            <Feather name="search" size={17} color={colors.textSecondary} />
            <TextInput
              ref={inputRef}
              style={[styles.searchInput, { color: colors.text }]}
              placeholder="Search posts & study notes..."
              placeholderTextColor={colors.textSecondary}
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
              <Pressable
                onPress={() => {
                  setQuery('');
                  setResults([]);
                  setHasSearched(false);
                  inputRef.current?.focus();
                }}
                style={{ padding: 4 }}
              >
                <Feather name="x-circle" size={17} color={colors.textSecondary} />
              </Pressable>
            )}
          </View>
        </View>
      </View>

      {hasSearched ? (
        searching ? (
          <View style={{ paddingHorizontal: 14, paddingTop: 14 }}>
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </View>
        ) : results.length === 0 ? (
          <View style={styles.emptyBox}>
            <Feather
              name="file-text"
              size={42}
              color={colors.textSecondary}
              style={{ marginBottom: 12 }}
            />
            <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700', marginBottom: 6 }}>
              No Results
            </Text>
            <Text style={{ color: colors.textSecondary, textAlign: 'center' }}>
              No posts found for "{query}". Try a different search term.
            </Text>
          </View>
        ) : (
          <FlatList
            data={results}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{
              paddingHorizontal: 5,
              paddingTop: 5,
              paddingBottom: 40,
              width: '100%',
              maxWidth: 740,
              alignSelf: 'center',
            }}
            ListHeaderComponent={
              <Text style={[styles.resultCount, { color: colors.textSecondary }]}>
                {results.length} result{results.length !== 1 ? 's' : ''} for "{query}"
              </Text>
            }
            ListFooterComponent={
              loadingMoreSearch ? (
                <View style={{ paddingVertical: 20, alignItems: 'center' }}>
                  <ActivityIndicator color={colors.text} size="small" />
                </View>
              ) : !searchHasMore && results.length > 0 ? (
                <View style={{ paddingVertical: 24, alignItems: 'center' }}>
                  <Text style={{ color: colors.textSecondary, fontSize: 13 }}>All results loaded</Text>
                </View>
              ) : undefined
            }
            onEndReached={loadMoreSearch}
            onEndReachedThreshold={0.3}
            renderItem={({ item: post }) => (
              <PostCard
                post={post}
                user={user}
                isBookmarked={bookmarkedIds.includes(post.id)}
                onPress={() => router.push(`/post/${post.id}`)}
                onLike={() => handleLike(post.id)}
                onToggleBookmark={() => handleToggleBookmark(post.id)}
              />
            )}
          />
        )
      ) : (
        /* Full-width, full-screen, flat, theme-matched Recent Searches */
        <View
          style={[
            styles.historySection,
            { backgroundColor: colors.background, width: '100%', maxWidth: 740, alignSelf: 'center' },
          ]}
        >
          {history.length > 0 && (
            <View style={styles.historyHeader}>
              <Text style={[styles.recentTitle, { color: colors.textSecondary }]}>
                Recent Searches
              </Text>
              <Pressable onPress={clearAllHistory} hitSlop={8}>
                <Text style={[styles.clearAllText, { color: colors.accent }]}>Clear All</Text>
              </Pressable>
            </View>
          )}
          {loadingHistory ? (
            <ActivityIndicator color={colors.text} style={{ padding: 24 }} />
          ) : history.length === 0 ? (
            <View style={{ alignItems: 'center', paddingVertical: 48 }}>
              <Feather
                name="clock"
                size={30}
                color={colors.textSecondary}
                style={{ marginBottom: 10 }}
              />
              <Text style={{ color: colors.textSecondary, fontSize: 14 }}>No recent searches</Text>
            </View>
          ) : (
            history.map((item) => (
              <View
                key={item}
                style={[styles.historyItem, { borderBottomColor: colors.border }]}
              >
                <Pressable style={styles.historyRow} onPress={() => doSearch(item)}>
                  <Feather name="clock" size={16} color={colors.textSecondary} />
                  <Text style={[styles.historyItemText, { color: colors.text }]} numberOfLines={1}>
                    {item}
                  </Text>
                </Pressable>
                <Pressable onPress={() => removeHistory(item)} hitSlop={8} style={{ padding: 8 }}>
                  <Feather name="x" size={16} color={colors.textSecondary} />
                </Pressable>
              </View>
            ))
          )}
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
    paddingHorizontal: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
    zIndex: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backButton: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: borderRadius.card,
    paddingHorizontal: 12,
    height: 42,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    marginLeft: 10,
    fontSize: 15,
  },
  emptyBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  resultCount: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 12,
    paddingHorizontal: 2,
  },
  historySection: {
    flex: 1,
    width: '100%',
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 10,
  },
  recentTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  clearAllText: {
    fontSize: 13,
    fontWeight: '600',
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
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
    flex: 1,
  },
});
