import React, { useRef, useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Image, Animated, Easing } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTheme, borderRadius, typography } from '@/constants/Theme';
import { Post } from '@/features/posts/PostManager';
import { excerpt } from '@/utils/markdown';
import { extractYouTubeId, getYouTubeThumbnailUrl } from '@/utils/youtube';
import {
  getThumbnailColors,
  timeAgo,
  formatPrice,
  formatCount,
  sharePost,
  estimateReadingTime,
} from '@/utils/posts';
import PostDropdown from '@/components/posts/PostDropdown';

interface PostCardProps {
  post: Post;
  user: any;
  isBookmarked?: boolean;
  onPress: () => void;
  onLike: () => void;
  onToggleBookmark?: () => void;
  onTogglePrivacy?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}

function PostCard({
  post,
  user,
  isBookmarked = false,
  onPress,
  onLike,
  onToggleBookmark,
  onTogglePrivacy,
  onEdit,
  onDelete,
}: PostCardProps) {
  const { colors } = useTheme();
  const isPaid = Boolean(post.price && post.price > 0);
  const youtubeId = extractYouTubeId(post.youtubeUrl);
  const effectiveCover = post.coverImage || (youtubeId ? getYouTubeThumbnailUrl(youtubeId) : undefined);
  const [coverFailed, setCoverFailed] = useState(false);

  useEffect(() => {
    setCoverFailed(false);
  }, [effectiveCover]);

  const likeScale = useRef(new Animated.Value(1)).current;
  const bookmarkScale = useRef(new Animated.Value(1)).current;
  const cardScale = useRef(new Animated.Value(1)).current;
  const mountOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(mountOpacity, {
      toValue: 1,
      duration: 200,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [mountOpacity]);

  const handleCardPressIn = () => {
    Animated.spring(cardScale, {
      toValue: 0.986,
      friction: 7,
      tension: 260,
      useNativeDriver: true,
    }).start();
  };

  const handleCardPressOut = () => {
    Animated.spring(cardScale, {
      toValue: 1,
      friction: 6,
      tension: 200,
      useNativeDriver: true,
    }).start();
  };

  const triggerBounce = (anim: Animated.Value, peak = 1.32) => {
    anim.setValue(1);
    Animated.sequence([
      Animated.spring(anim, {
        toValue: peak,
        friction: 4,
        tension: 220,
        useNativeDriver: true,
      }),
      Animated.spring(anim, {
        toValue: 1,
        friction: 5,
        tension: 160,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleLikePress = (e: any) => {
    e.stopPropagation?.();
    triggerBounce(likeScale, 1.35);
    onLike();
  };

  const handleBookmarkPress = (e: any) => {
    e.stopPropagation?.();
    triggerBounce(bookmarkScale, 1.25);
    onToggleBookmark?.();
  };

  return (
    <Animated.View style={{ opacity: mountOpacity, transform: [{ scale: cardScale }] }}>
      <Pressable
        onPress={onPress}
        onPressIn={handleCardPressIn}
        onPressOut={handleCardPressOut}
        style={[
          styles.postCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
      {/* Editorial Author Header */}
      <View style={styles.postHeader}>
        <View
          style={[
            styles.authorAvatar,
            { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
          ]}
        >
          {post.authorAvatar ? (
            <Image source={{ uri: post.authorAvatar }} style={styles.avatarImage} />
          ) : (
            <Feather name="user" size={14} color={colors.textSecondary} />
          )}
        </View>

        <View style={styles.authorMeta}>
          <Text style={[styles.authorName, { color: colors.text }]} numberOfLines={1}>
            {post.author}
          </Text>
          <Text style={[styles.headerDate, { color: colors.textSecondary }]}>
            {timeAgo(post.createdAt)} · {estimateReadingTime(post.content)}
          </Text>
        </View>

        <PostDropdown
          post={post}
          user={user}
          isBookmarked={isBookmarked}
          onToggleBookmark={onToggleBookmark}
          onShare={() => sharePost(post)}
          onTogglePrivacy={onTogglePrivacy}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      </View>

      {/* Visual Cover */}
      <View style={styles.mediaWrapper}>
        {effectiveCover && !coverFailed ? (
          <>
            <Image
              source={{ uri: effectiveCover }}
              style={styles.postImage}
              resizeMode="cover"
              onError={() => setCoverFailed(true)}
            />
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.38)']}
              style={styles.coverScrim}
            />
          </>
        ) : (
          <LinearGradient
            colors={getThumbnailColors(post.thumbnailStyle)}
            style={[styles.postImage, styles.gradientCover]}
          >
            <Text style={styles.gradientTitle} numberOfLines={3}>
              {post.title}
            </Text>
          </LinearGradient>
        )}

        {/* Unified Editorial Top Badges (Category & Premium look identical on top of the image) */}
        {post.category ? (
          <View style={[styles.coverBadge, styles.coverBadgeTopLeft]}>
            <Text style={styles.coverBadgeText}>{post.category}</Text>
          </View>
        ) : null}

        {isPaid && (
          <View style={[styles.coverBadge, styles.coverBadgeTopRight]}>
            <Feather
              name={post.hasPurchased ? 'check' : 'lock'}
              size={10}
              color={post.hasPurchased ? '#34D399' : '#FFFFFF'}
            />
            <Text style={styles.coverBadgeText}>
              {post.hasPurchased ? 'UNLOCKED' : `PREMIUM · ${formatPrice(post.price)}`}
            </Text>
          </View>
        )}

        {youtubeId ? (
          <View style={[styles.coverBadge, styles.coverBadgeBottomRight]}>
            <Feather name="youtube" size={11} color="#EF4444" />
            <Text style={styles.coverBadgeText}>VIDEO</Text>
          </View>
        ) : null}
      </View>

      {/* Editorial Body */}
      <View style={styles.contentArea}>
        {(!post.thumbnailStyle || (effectiveCover && !coverFailed)) && (
          <Text style={[styles.postTitle, { color: colors.text }]} numberOfLines={2}>
            {post.title}
          </Text>
        )}
        <Text style={[styles.excerpt, { color: colors.textSecondary }]} numberOfLines={3}>
          {excerpt(post.content)}
        </Text>

        {/* Clean Borderless Actions (no background) */}
        <View style={[styles.metaRow, { borderTopColor: colors.border }]}>
          <View style={styles.metaLeft}>
            <Pressable
              onPress={handleLikePress}
              hitSlop={10}
              style={styles.actionBtn}
            >
              <Animated.View style={{ transform: [{ scale: likeScale }] }}>
                <Ionicons
                  name={post.isLiked ? 'heart' : 'heart-outline'}
                  size={20}
                  color={post.isLiked ? colors.accent : colors.textSecondary}
                />
              </Animated.View>
              <Text
                style={[
                  styles.metaCount,
                  { color: post.isLiked ? colors.accent : colors.textSecondary },
                ]}
              >
                {formatCount(post.likes)}
              </Text>
            </Pressable>

            {onToggleBookmark && (
              <Pressable
                onPress={handleBookmarkPress}
                hitSlop={10}
                style={styles.actionBtn}
              >
                <Animated.View style={{ transform: [{ scale: bookmarkScale }] }}>
                  <Ionicons
                    name={isBookmarked ? 'bookmark' : 'bookmark-outline'}
                    size={19}
                    color={isBookmarked ? colors.text : colors.textSecondary}
                  />
                </Animated.View>
              </Pressable>
            )}
          </View>

          <Pressable
            onPress={(e) => {
              e.stopPropagation?.();
              sharePost(post);
            }}
            hitSlop={10}
            style={({ pressed }) => [styles.actionBtn, pressed && { opacity: 0.6 }]}
          >
            <Feather name="share-2" size={18} color={colors.textSecondary} />
          </Pressable>
        </View>
      </View>
    </Pressable>
    </Animated.View>
  );
}

export default React.memo(PostCard);

const styles = StyleSheet.create({
  postCard: {
    borderRadius: borderRadius.card,
    marginBottom: 8,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
    paddingVertical: 10,
    gap: 9,
  },
  authorAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  authorMeta: {
    flex: 1,
  },
  authorName: {
    fontWeight: '700',
    fontSize: 13.5,
  },
  headerDate: {
    fontSize: 11,
    marginTop: 1,
  },
  coverBadge: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(12, 12, 12, 0.72)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.card,
  },
  coverBadgeTopLeft: {
    top: 10,
    left: 10,
  },
  coverBadgeTopRight: {
    top: 10,
    right: 10,
  },
  coverBadgeBottomRight: {
    bottom: 10,
    right: 10,
  },
  coverBadgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  mediaWrapper: {
    position: 'relative',
  },
  postImage: {
    width: '100%',
    aspectRatio: 16 / 10,
  },
  coverScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 64,
  },
  gradientCover: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 22,
  },
  gradientTitle: {
    color: '#FFFFFF',
    fontFamily: typography.fonts.serif,
    fontSize: 23,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 30,
    textShadowColor: 'rgba(0,0,0,0.22)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 5,
  },
  contentArea: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 10,
  },
  postTitle: {
    fontFamily: typography.fonts.serif,
    fontSize: 19.5,
    fontWeight: '700',
    lineHeight: 26,
    letterSpacing: -0.35,
    marginBottom: 5,
  },
  excerpt: {
    fontSize: 13.8,
    lineHeight: 20.5,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 11,
    paddingTop: 9,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  metaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  metaCount: {
    fontSize: 13.5,
    fontWeight: '600',
  },
});
