import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Image, Pressable, ScrollView, Dimensions } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { useAuth } from '@/services/AuthContext';
import { useTheme, shadows, borderRadius } from '@/constants/Theme';
import Feather from '@expo/vector-icons/Feather';
import { LinearGradient } from 'expo-linear-gradient';
import { loadPosts, Post } from '@/features/posts/PostManager';

const { width } = Dimensions.get('window');

export default function LandingPage() {
  const { user, isLoading } = useAuth();
  const { colors, typography } = useTheme();
  const router = useRouter();
  
  const [recentPosts, setRecentPosts] = useState<Post[]>([]);

  useEffect(() => {
    async function fetchTopPosts() {
      const { posts: allPosts } = await loadPosts();
      setRecentPosts(allPosts.slice(0, 3));
    }
    fetchTopPosts();
  }, []);

  if (isLoading) return null;

  // If already logged in, skip the landing page and go straight to the feed
  if (user) {
    return <Redirect href="/(tabs)" />;
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} bounces={false}>
      {/* Hero Section */}
      <View style={styles.hero}>
        <Image 
          source={{ uri: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?q=80&w=1000&auto=format&fit=crop' }} 
          style={styles.heroBg} 
        />
        <LinearGradient
          colors={['transparent', colors.background]}
          style={styles.heroOverlay}
        />
        
        <View style={styles.heroContent}>
          <View style={[styles.glassCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={[styles.logoBadge, { backgroundColor: colors.accent }]}>
              <Text style={styles.logoText}>C</Text>
            </View>
            <Text style={[styles.title, { fontFamily: typography.fonts.serif, color: colors.text }]}>Companion</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Curated knowledge, elevated reading, and an editorial experience designed for thinkers.</Text>
            
            <Pressable 
              style={[styles.primaryBtn, { backgroundColor: colors.accent }]}
              onPress={() => router.push('/(tabs)')}
            >
              <Text style={styles.primaryBtnText}>Explore the Feed</Text>
              <Feather name="arrow-right" size={20} color="#FFF" style={{ marginLeft: 8 }} />
            </Pressable>

            <Pressable 
              style={[styles.secondaryBtn, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}
              onPress={() => router.push('/auth')}
            >
              <Text style={[styles.secondaryBtnText, { color: colors.text }]}>Sign In to Account</Text>
            </Pressable>
          </View>
        </View>
      </View>

      {/* Featured Catalog Snippets */}
      <View style={[styles.catalogPreview, { backgroundColor: colors.background, paddingHorizontal: 0 }]}>
        <View style={{ paddingHorizontal: 24 }}>
          <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: typography.fonts.serif }]}>
            Recently Published
          </Text>
          <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
            A glimpse into our curated collection. Login to read the full editorials.
          </Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 24, gap: 16 }}>
          {recentPosts.map((post) => (
            <Pressable 
              key={post.id} 
              style={[styles.postCardRow, shadows.sm, { backgroundColor: colors.surface }]}
              onPress={() => router.push(`/post/${post.id}`)}
            >
              {post.coverImage ? (
                <Image source={{ uri: post.coverImage }} style={styles.postCoverRow} />
              ) : (
                <View style={[styles.postCoverRow, { backgroundColor: '#E2E8F0', justifyContent: 'center', alignItems: 'center' }]}>
                   <Feather name="image" size={24} color="#94A3B8" />
                </View>
              )}
              <View style={styles.postInfo}>
                <Text style={[styles.postTitle, { color: colors.text }]} numberOfLines={2}>
                  {post.title}
                </Text>
                <Text style={[styles.postExcerpt, { color: colors.textSecondary }]} numberOfLines={2}>
                  {post.content.substring(0, 100).replace(/\n/g, ' ')}...
                </Text>
                
                <View style={[styles.readMoreContainer, { borderTopColor: colors.border }]}>
                  <Text style={[styles.readMoreText, { color: colors.accent }]}>Login to read</Text>
                  <Feather name="chevron-right" size={16} color={colors.accent} />
                </View>
              </View>
            </Pressable>
          ))}
        </ScrollView>
        
        <View style={{ paddingHorizontal: 24, marginTop: 24 }}>
          <Pressable 
            style={[styles.signInLargeBtn, { backgroundColor: colors.accent, borderRadius: borderRadius.card }]}
            onPress={() => router.push('/auth')}
          >
            <Text style={styles.signInLargeText}>Sign in to view the full Feed</Text>
          </Pressable>
        </View>
      </View>

      {/* Features Section */}
      <View style={styles.features}>
        <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: typography.fonts.serif }]}>
          Why join Companion?
        </Text>
        
        <View style={styles.featureItem}>
          <View style={[styles.featureIcon, { backgroundColor: colors.surfaceMuted }]}>
            <Feather name="book-open" size={24} color={colors.accent} />
          </View>
          <View style={styles.featureText}>
            <Text style={[styles.featureTitle, { color: colors.text }]}>Premium Editorials</Text>
            <Text style={[styles.featureDesc, { color: colors.textSecondary }]}>Access exclusive, high-quality posts formatted for a beautiful reading experience.</Text>
          </View>
        </View>

        <View style={styles.featureItem}>
          <View style={[styles.featureIcon, { backgroundColor: colors.surfaceMuted }]}>
            <Feather name="lock" size={24} color={colors.accent} />
          </View>
          <View style={styles.featureText}>
            <Text style={[styles.featureTitle, { color: colors.text }]}>Unlock Content</Text>
            <Text style={[styles.featureDesc, { color: colors.textSecondary }]}>Pass beyond the paywall to read full in-depth articles without ads.</Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  hero: {
    height: 600,
    justifyContent: 'flex-end',
    position: 'relative',
  },
  heroBg: {
    ...StyleSheet.absoluteFill,
  },
  heroOverlay: {
    ...StyleSheet.absoluteFill,
  },
  heroContent: {
    padding: 24,
    paddingBottom: 40,
  },
  glassCard: {
    padding: 24,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.4)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  logoBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  logoText: {
    color: '#FFF',
    fontSize: 24,
    fontWeight: '800',
    fontFamily: 'serif',
  },
  title: {
    fontSize: 48,
    fontWeight: '800',
    color: '#111',
    letterSpacing: -1,
    marginBottom: 16,
  },
  subtitle: {
    fontSize: 18,
    lineHeight: 28,
    color: '#444',
    marginBottom: 40,
  },
  primaryBtn: {
    flexDirection: 'row',
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
  primaryBtnText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '700',
  },
  secondaryBtn: {
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CCC',
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
  secondaryBtnText: {
    fontSize: 16,
    fontWeight: '600',
  },
  features: {
    padding: 32,
    paddingTop: 48,
    paddingBottom: 80,
  },
  sectionTitle: {
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 32,
  },
  featureItem: {
    flexDirection: 'row',
    marginBottom: 32,
  },
  featureIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  featureText: {
    flex: 1,
    justifyContent: 'center',
  },
  featureTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  featureDesc: {
    fontSize: 15,
    lineHeight: 22,
  },
  catalogPreview: {
    padding: 24,
    paddingTop: 48,
    backgroundColor: '#F8FAFC',
  },
  sectionSubtitle: {
    fontSize: 16,
    marginBottom: 24,
    marginTop: -20,
    lineHeight: 24,
  },
  postCardRow: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 20,
    width: 280,
  },
  postCoverRow: {
    width: '100%',
    height: 160,
  },
  postInfo: {
    padding: 16,
  },
  postTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 8,
  },
  postExcerpt: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 16,
  },
  readMoreContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  readMoreText: {
    fontWeight: '700',
    fontSize: 14,
    marginRight: 4,
  },
  signInLargeBtn: {
    marginTop: 12,
    height: 56,
    borderRadius: 12,
    backgroundColor: '#0F172A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  signInLargeText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
  }
});
