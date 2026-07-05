import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, Pressable, StatusBar, ActivityIndicator, Share, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '@/constants/Theme';
import { getPostById, Post, toggleLikePost, purchasePost } from '@/features/posts/PostManager';
import { useAuth } from '@/services/AuthContext';
import { LinearGradient } from 'expo-linear-gradient';
import Feather from '@expo/vector-icons/Feather';
import MarkdownText from '@/components/ui/MarkdownText';

const THUMBNAIL_STYLES = [
  { id: 'gradient-blue', colors: ['#4FACFE', '#00F2FE'] },
  { id: 'gradient-orange', colors: ['#FA709A', '#FEE140'] },
  { id: 'gradient-purple', colors: ['#667EEA', '#764BA2'] },
  { id: 'gradient-green', colors: ['#43E97B', '#38F9D7'] },
  { id: 'solid-dark', colors: ['#0F172A', '#1E293B'] },
];

export default function PostReader() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors, typography } = useTheme();
  const { user } = useAuth();
  
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [localLikes, setLocalLikes] = useState(0);
  const [hasLiked, setHasLiked] = useState(false);

  useEffect(() => {
    async function load() {
      if (id) {
        const p = await getPostById(id, user?.id);
        if (p) {
          setPost(p);
          setLocalLikes(p.likes);
          setHasLiked(p.isLiked || false);
        }
      }
      setLoading(false);
    }
    load();
  }, [id, user]);

  const handlePurchase = async () => {
    if (!user || !post) return;
    setLoading(true);
    const success = await purchasePost(post.id, user.id);
    if (success) {
      const p = await getPostById(post.id, user.id);
      if (p) setPost(p);
    } else {
      Alert.alert('Error', 'Payment failed.');
    }
    setLoading(false);
  };

  const handleShare = async () => {
    if (!post) return;
    try {
      const message = `"${post.title}"\nBy ${post.author}\n\nRead more on Companion: https://companion.app/post/${post.id}\n\n${post.coverImage || ''}`;
      await Share.share({
        message,
        title: post.title,
        url: `https://companion.app/post/${post.id}`,
      });
    } catch (error: any) {
      console.error('Error sharing:', error.message);
    }
  };

  const handleLike = async () => {
    if (!post) return;
    if (!user) return router.push('/auth');
    
    // Optimistic UI Update
    setHasLiked(!hasLiked);
    setLocalLikes(prev => hasLiked ? prev - 1 : prev + 1);
    
    // API Call
    const success = await toggleLikePost(post.id, user.id);
    if (!success) {
      // Revert on failure
      setHasLiked(hasLiked);
      setLocalLikes(prev => hasLiked ? prev + 1 : prev - 1);
    }
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!post) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Text style={{ fontFamily: typography.fonts.serif, fontSize: 18 }}>Post not found.</Text>
        <Pressable onPress={() => router.back()} style={{ marginTop: 20 }}>
          <Text style={{ color: colors.primary, fontWeight: '700' }}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const selectedGradient = post.thumbnailStyle 
    ? THUMBNAIL_STYLES.find(s => s.id === post.thumbnailStyle)?.colors || THUMBNAIL_STYLES[0].colors 
    : null;

  return (
    <ScrollView style={styles.container} bounces={false} showsVerticalScrollIndicator={false}>
      <StatusBar barStyle="dark-content" />
      
      {/* Top Section - Warm Beige Background */}
      <View style={[styles.topSection, { backgroundColor: colors.background }]}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={[styles.iconBtn, { flexDirection: 'row', alignItems: 'center', width: 'auto', paddingHorizontal: 12 }]} hitSlop={10}>
            <Feather name="arrow-left" size={24} color={colors.text} />
            <Text style={{ marginLeft: 6, fontSize: 16, fontWeight: '600', color: colors.text }}>Back</Text>
          </Pressable>
          <View style={styles.headerRight}>
            {!user && (
              <Pressable onPress={() => router.replace('/')} style={styles.iconBtn}>
                <Feather name="home" size={22} color={colors.textSecondary} />
              </Pressable>
            )}
            <Pressable style={styles.iconBtn}>
              <Text style={{ fontWeight: '800', color: colors.textSecondary }}>CC</Text>
            </Pressable>
            <Pressable onPress={handleShare} style={styles.iconBtn}>
              <Feather name="share-2" size={22} color={colors.textSecondary} />
            </Pressable>
          </View>
        </View>

        {post.coverImage ? (
          <Image 
            source={{ uri: post.coverImage }} 
            style={styles.coverImage} 
            resizeMode="cover"
          />
        ) : post.thumbnailStyle ? (
          <LinearGradient 
            colors={selectedGradient || ['#ccc', '#aaa']}
            style={[styles.coverImage, { justifyContent: 'center', alignItems: 'center', padding: 20 }]}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 28, fontWeight: '800', textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.3)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4 }}>
              {post.title}
            </Text>
          </LinearGradient>
        ) : null}
        
        {!post.thumbnailStyle && (
          <Text style={[styles.title, { color: colors.text, fontFamily: typography.fonts.serif }]}>
            {post.title}
          </Text>
        )}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 4 }}>
          <Text style={[styles.author, { color: colors.textSecondary, marginTop: 0 }]}>
            {post.author}
          </Text>
          {post.category && (
            <>
              <Text style={{ color: '#CBD5E1', fontSize: 12 }}>•</Text>
              <Text style={{ color: '#3B82F6', fontSize: 14, fontWeight: '600' }}>{post.category}</Text>
            </>
          )}
        </View>
      </View>

      {/* Floating Stats Pill */}
      <View style={styles.statsWrapper}>
        <View style={[styles.statsContainer, { borderColor: colors.border, backgroundColor: colors.surface }]}>
          <Pressable onPress={handleLike} style={styles.statBox}>
            <Text style={[styles.statValue, { color: hasLiked ? '#E11D48' : '#B45309' }]}>
              {hasLiked ? '❤️' : '🤍'} {localLikes}
            </Text>
            <Text style={styles.statLabel}>Likes</Text>
          </Pressable>
          <View style={styles.statBox}>
            <Text style={[styles.statValue, { color: '#B45309' }]}>{post.tone}</Text>
            <Text style={styles.statLabel}>Tone</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statValue, { color: '#B45309', fontSize: 13 }]}>
              {new Date(post.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
            </Text>
            <Text style={styles.statLabel}>Published</Text>
          </View>
        </View>
      </View>

      {/* Bottom Section */}
      <View style={[styles.bottomSection, { paddingHorizontal: 24, paddingBottom: 80 }]}>
        <Text style={[styles.synopsisHeader, { color: colors.text, fontFamily: typography.fonts.serif }]}>
          Synopsis
        </Text>
        
        {(!user || (post.price && post.price > 0 && !post.hasPurchased)) ? (
          <View style={styles.paywallContainer}>
            <View style={styles.markdownWrapper}>
              {/* Show truncated preview */}
              <MarkdownText text={post.content.length > 150 ? post.content.substring(0, 150) + '...' : post.content} />
            </View>
            
            <View style={[styles.paywallBox, { marginTop: 24, borderWidth: 1, borderColor: colors.border }]}>
              <Feather name={user ? "lock" : "book-open"} size={32} color={colors.primary} style={{ marginBottom: 16 }} />
              <Text style={[styles.paywallTitle, { color: colors.text }]}>{user ? 'Premium Editorial' : 'Keep Reading'}</Text>
              <Text style={[styles.paywallSubtitle, { color: colors.textSecondary }]}>
                {user 
                  ? `This is a premium post. Purchase for $${post.price?.toFixed(2)} to unlock the full content.`
                  : 'Create a free account to read the rest of this editorial and explore the full catalog.'}
              </Text>
              <Pressable 
                style={[styles.paywallBtn, { backgroundColor: colors.primary }]}
                onPress={user ? handlePurchase : () => router.push('/auth')}
              >
                <Text style={styles.paywallBtnText}>
                  {user ? `Pay $${post.price?.toFixed(2)}` : 'Sign In to Continue Reading'}
                </Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={styles.markdownWrapper}>
            <MarkdownText text={post.content} />
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  topSection: {
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 40,
    alignItems: 'center',
  },
  headerRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  iconBtn: {
    padding: 4,
  },
  coverImage: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 8,
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 8,
    paddingHorizontal: 16,
  },
  author: {
    fontSize: 16,
    fontWeight: '500',
    textAlign: 'center',
  },
  statsWrapper: {
    zIndex: 10,
    alignItems: 'center',
    marginTop: -32, // Overlap effect
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    width: '90%',
    paddingVertical: 16,
    borderRadius: 20,
    borderWidth: 1,
  },
  statBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '500',
  },
  bottomSection: {
    flex: 1,
    marginTop: -40, // Pull up to connect under the stats pill
    paddingTop: 60,
  },
  synopsisHeader: {
    fontSize: 26,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 24,
  },
  markdownWrapper: {
    marginTop: 16,
  },
  paywallContainer: {
    marginTop: 16,
    position: 'relative',
  },
  blurredContent: {
    position: 'relative',
    height: 120,
    overflow: 'hidden',
  },
  gradientOverlay: {
    ...StyleSheet.absoluteFillObject,
    bottom: 0,
  },
  paywallBox: {
    alignItems: 'center',
    padding: 32,
    marginTop: -40,
    borderRadius: 16,
    backgroundColor: '#FAFAFA',
    borderWidth: 1,
    borderColor: '#EFEFEF',
  },
  paywallTitle: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 8,
  },
  paywallSubtitle: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  paywallBtn: {
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  paywallBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
  }
});
