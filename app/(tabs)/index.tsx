import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, StatusBar, Pressable, Image, ActivityIndicator } from 'react-native';
import { useTheme, borderRadius, shadows } from '@/constants/Theme';
import Feather from '@expo/vector-icons/Feather';
import { useRouter } from 'expo-router';
import { loadPosts, Post } from '@/features/posts/PostManager';

const CATEGORIES = ['All', 'Tech', 'Design', 'Science', 'Study', 'Architecture'];

export default function CatalogHome() {
  const { colors, typography } = useTheme();
  const router = useRouter();
  const [activeCategory, setActiveCategory] = useState('All');
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    setLoading(true);
    const { posts: data } = await loadPosts();
    setPosts(data);
    setLoading(false);
  };

  const filteredPosts = activeCategory === 'All' 
    ? posts 
    : posts.filter(p => p.tags.some(tag => tag.toLowerCase().includes(activeCategory.toLowerCase())));

  // Split posts to show how multiple carousels look (Featured vs Trending)
  const featured = filteredPosts.slice(0, Math.ceil(filteredPosts.length / 2));
  const trending = filteredPosts.slice(Math.ceil(filteredPosts.length / 2));

  const renderCard = (post: Post, large = true) => {
    const cardWidth = large ? 240 : 180;
    const imgHeight = large ? 320 : 240;

    return (
      <Pressable 
        key={post.id} 
        style={[styles.card, { width: cardWidth }]}
        onPress={() => router.push(`/post/${post.id}`)}
      >
        <Image 
          source={{ uri: post.coverImage || 'https://images.unsplash.com/photo-1558591710-4b4a1ae0f04d?w=600&q=80' }} 
          style={[styles.coverImage, { height: imgHeight }, shadows.md]} 
        />
        <Text style={[styles.bookTitle, { color: colors.text, fontFamily: typography.fonts.serif }]} numberOfLines={2}>
          {post.title}
        </Text>
        <Text style={[styles.bookAuthor, { color: colors.textSecondary }]}>
          {post.author}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      
      {/* Editorial Header */}
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.text, fontFamily: typography.fonts.serif }]}>
          Catalog
        </Text>
        <Pressable style={styles.profileBtn} onPress={() => router.push('/(tabs)/profile')}>
          <Feather name="bell" size={20} color={colors.textInverse} />
        </Pressable>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        {/* Category Pills */}
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false} 
          style={styles.categoryScroll}
          contentContainerStyle={styles.categoryContent}
        >
          {CATEGORIES.map(cat => {
            const isActive = activeCategory === cat;
            return (
              <Pressable
                key={cat}
                onPress={() => setActiveCategory(cat)}
                style={[
                  styles.pill,
                  { 
                    backgroundColor: isActive ? colors.primary : colors.background,
                    borderColor: isActive ? colors.primary : colors.border,
                  }
                ]}
              >
                <Text style={[
                  styles.pillText,
                  { color: isActive ? colors.textInverse : colors.textSecondary, fontWeight: isActive ? '700' : '500' }
                ]}>
                  {cat}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 60 }} />
        ) : (
          <>
            {/* Featured Section */}
            {featured.length > 0 && (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: typography.fonts.serif }]}>
                    Featured
                  </Text>
                  <Text style={[styles.seeAll, { color: colors.accent }]}>See all</Text>
                </View>
                <ScrollView 
                  horizontal 
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.carouselContent}
                  snapToInterval={260}
                  decelerationRate="fast"
                >
                  {featured.map(p => renderCard(p, true))}
                </ScrollView>
              </View>
            )}

            {/* Trending Section */}
            {trending.length > 0 && (
              <View style={[styles.section, { marginTop: 10, marginBottom: 40 }]}>
                <View style={styles.sectionHeader}>
                  <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: typography.fonts.serif }]}>
                    Trending
                  </Text>
                  <Text style={[styles.seeAll, { color: colors.accent }]}>See all</Text>
                </View>
                <ScrollView 
                  horizontal 
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.carouselContent}
                  snapToInterval={200}
                  decelerationRate="fast"
                >
                  {trending.map(p => renderCard(p, false))}
                </ScrollView>
              </View>
            )}

            {filteredPosts.length === 0 && (
              <View style={{ padding: 40, alignItems: 'center' }}>
                <Feather name="book" size={40} color={colors.textSecondary} style={{ opacity: 0.5, marginBottom: 16 }} />
                <Text style={{ color: colors.textSecondary, fontFamily: typography.fonts.serif, fontSize: 18 }}>
                  No writings found for {activeCategory}.
                </Text>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 60, // Safe area for iOS
    paddingBottom: 20,
  },
  headerTitle: {
    fontSize: 42,
    fontWeight: '800',
    letterSpacing: -1,
  },
  profileBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#111111',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingBottom: 40,
  },
  categoryScroll: {
    marginBottom: 30,
  },
  categoryContent: {
    paddingHorizontal: 24,
    gap: 12,
  },
  pill: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 24,
    borderWidth: 1,
  },
  pillText: {
    fontSize: 15,
  },
  section: {
    marginBottom: 40,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: 24,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  seeAll: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 4,
  },
  carouselContent: {
    paddingHorizontal: 24,
    gap: 20,
  },
  card: {
    marginRight: 4,
  },
  coverImage: {
    width: '100%',
    borderRadius: 16,
    marginBottom: 16,
    backgroundColor: '#E8DACB',
  },
  bookTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
    lineHeight: 24,
  },
  bookAuthor: {
    fontSize: 14,
    fontWeight: '500',
  },
});
