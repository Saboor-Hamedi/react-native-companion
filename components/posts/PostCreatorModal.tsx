import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Modal,
  Pressable,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, borderRadius } from '@/constants/Theme';
import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { generatePostWithDeepSeek } from '@/services/deepseek';
import { createPost, updatePost, Post } from '@/features/posts/PostManager';
import { useAuth } from '@/services/AuthContext';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { POST_CATEGORIES, POST_TONES, THUMBNAIL_STYLES, PostTone } from '@/utils/posts';
import { PAYPAL_ME_HANDLE } from '@/services/paypal';
import { extractYouTubeId, normalizeImageUrl, normalizeYouTubeUrl } from '@/utils/youtube';
import YouTubeEmbed from '@/components/posts/YouTubeEmbed';

interface PostCreatorModalProps {
  visible: boolean;
  onClose: () => void;
  onPostCreated?: (post: Post) => void;
  initialPost?: Post | null;
}

export default function PostCreatorModal({
  visible,
  onClose,
  onPostCreated,
  initialPost,
}: PostCreatorModalProps) {
  const { colors, typography } = useTheme();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();

  const [titleInput, setTitleInput] = useState('');
  const [contentInput, setContentInput] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Study Notes');
  const [selectedTone, setSelectedTone] = useState<PostTone>('Professional');
  const [selectedThumbnail, setSelectedThumbnail] = useState<string>('');
  const [imageInput, setImageInput] = useState<string>('');
  const [imageUrlField, setImageUrlField] = useState<string>('');
  const [imagePreviewError, setImagePreviewError] = useState<boolean>(false);
  const [youtubeInput, setYoutubeInput] = useState<string>('');
  const [isPaidPost, setIsPaidPost] = useState<boolean>(false);
  const [priceInput, setPriceInput] = useState<string>('');

  // Compact collapsible Companion writer drawer
  const [showAiPanel, setShowAiPanel] = useState(false);
  const [promptInput, setPromptInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [abortController, setAbortController] = useState<AbortController | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (visible) {
      setErrorMsg('');
      setShowAiPanel(false);
      setImagePreviewError(false);

      if (initialPost) {
        setTitleInput(initialPost.title);
        setContentInput(initialPost.content);
        setPromptInput(initialPost.prompt || '');
        setImageInput(initialPost.coverImage || '');
        setImageUrlField(
          initialPost.coverImage && /^https?:\/\//i.test(initialPost.coverImage)
            ? initialPost.coverImage
            : ''
        );
        setYoutubeInput(initialPost.youtubeUrl || '');
        setSelectedTone((initialPost.tone as PostTone) || 'Professional');
        setSelectedCategory(initialPost.category || 'Study Notes');
        setSelectedThumbnail(initialPost.thumbnailStyle || '');
        const hasPrice = Boolean(initialPost.price && initialPost.price > 0);
        setIsPaidPost(hasPrice);
        setPriceInput(hasPrice ? String(initialPost.price) : '');
      } else {
        setTitleInput('');
        setContentInput('');
        setPromptInput('');
        setImageInput('');
        setImageUrlField('');
        setYoutubeInput('');
        setSelectedTone('Professional');
        setSelectedCategory('Study Notes');
        setSelectedThumbnail('');
        setIsPaidPost(false);
        setPriceInput('');
      }
    }
  }, [visible, initialPost]);

  const handlePickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [16, 10],
      quality: 0.45,
      base64: true,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setImagePreviewError(false);
      setImageUrlField('');
      if (asset.base64) {
        const mimeType = asset.mimeType || 'image/jpeg';
        setImageInput(`data:${mimeType};base64,${asset.base64}`);
        setSelectedThumbnail('');
      } else if (asset.uri) {
        setImageInput(asset.uri);
        setSelectedThumbnail('');
      }
      Haptics.selectionAsync();
    }
  };

  const handleApplyImageUrl = () => {
    const trimmed = imageUrlField.trim();
    if (!trimmed) {
      setImageInput('');
      setImagePreviewError(false);
      return;
    }
    const normalized = normalizeImageUrl(trimmed);
    if (!normalized) {
      setErrorMsg('Please enter a valid image URL starting with https://');
      return;
    }
    setErrorMsg('');
    setImagePreviewError(false);
    setImageInput(normalized);
    setSelectedThumbnail('');
    Haptics.selectionAsync();
  };

  const handleGenerate = async () => {
    if (!promptInput.trim()) {
      setErrorMsg('Enter a topic or idea for Companion to write about.');
      return;
    }
    setErrorMsg('');
    setIsGenerating(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const controller = new AbortController();
    setAbortController(controller);

    try {
      const response = await generatePostWithDeepSeek({
        prompt: promptInput,
        tone: selectedTone,
        signal: controller.signal,
      });

      setTitleInput(response.title);
      setContentInput(response.content);
      if (response.category && (POST_CATEGORIES as readonly string[]).includes(response.category)) {
        setSelectedCategory(response.category);
      }
      setShowAiPanel(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        setErrorMsg(err.message || 'Could not generate draft. Try again.');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    } finally {
      setIsGenerating(false);
      setAbortController(null);
    }
  };

  const handleStopGenerate = () => {
    abortController?.abort();
    setAbortController(null);
    setIsGenerating(false);
  };

  const handlePublishPost = async () => {
    if (!titleInput.trim()) {
      setErrorMsg('Please add a title before publishing.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    if (!contentInput.trim() || contentInput.trim().length < 10) {
      setErrorMsg('Post content must be at least 10 characters.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    setErrorMsg('');
    setIsSubmitting(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const parsedPrice = isPaidPost ? Math.max(0.5, parseFloat(priceInput) || 4.99) : 0;

    // Validate image URL if pasted directly without pressing Apply
    const rawCover = imageInput.trim() || imageUrlField.trim();
    const cleanCover = rawCover ? normalizeImageUrl(rawCover) || '' : '';
    if (rawCover && !cleanCover) {
      setErrorMsg('Cover image link is not a valid URL.');
      setIsSubmitting(false);
      return;
    }

    const rawYoutube = youtubeInput.trim();
    const cleanYoutube = rawYoutube ? normalizeYouTubeUrl(rawYoutube) || '' : '';
    if (rawYoutube && !cleanYoutube) {
      setErrorMsg('Please enter a valid YouTube link (youtube.com or youtu.be).');
      setIsSubmitting(false);
      return;
    }

    const cleanThumb = cleanCover ? '' : selectedThumbnail;

    try {
      if (initialPost) {
        await updatePost(initialPost.id, {
          title: titleInput.trim(),
          content: contentInput.trim(),
          prompt: promptInput || titleInput.trim(),
          tone: selectedTone,
          coverImage: cleanCover,
          youtubeUrl: cleanYoutube,
          category: selectedCategory,
          thumbnailStyle: cleanThumb,
          price: parsedPrice,
        });
        onPostCreated?.({
          ...initialPost,
          title: titleInput.trim(),
          content: contentInput.trim(),
          prompt: promptInput || titleInput.trim(),
          tone: selectedTone,
          coverImage: cleanCover || undefined,
          youtubeUrl: cleanYoutube || undefined,
          category: selectedCategory,
          thumbnailStyle: cleanThumb || undefined,
          price: parsedPrice,
        });
      } else {
        const newPost = await createPost({
          title: titleInput.trim(),
          content: contentInput.trim(),
          prompt: promptInput || titleInput.trim(),
          tone: selectedTone,
          authorId: user?.id || '',
          tags: ['#Companion'],
          coverImage: cleanCover || undefined,
          youtubeUrl: cleanYoutube || undefined,
          category: selectedCategory,
          thumbnailStyle: cleanThumb || undefined,
          price: parsedPrice,
        });
        if (newPost) onPostCreated?.(newPost);
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onClose();
    } catch (e) {
      console.error(e);
      setErrorMsg('Could not publish right now. Please try again.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.screen, { backgroundColor: colors.surface }]}>
        {/* Compact, Convenient Top Bar with Publish always 1 tap away */}
        <View
          style={[
            styles.topBar,
            {
              paddingTop: Math.max(insets.top, 12) + 4,
              backgroundColor: colors.surface,
              borderBottomColor: colors.border,
            },
          ]}
        >
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onClose();
            }}
            hitSlop={10}
            style={styles.closeBtn}
          >
            <Feather name="x" size={22} color={colors.text} />
          </Pressable>

          <View style={styles.topActions}>
            <Pressable
              onPress={() => {
                Haptics.selectionAsync();
                setShowAiPanel((prev) => !prev);
              }}
              style={[
                styles.aiToggleBtn,
                {
                  backgroundColor: showAiPanel ? colors.primary : colors.surfaceMuted,
                  borderColor: showAiPanel ? colors.primary : colors.border,
                },
              ]}
            >
              <Feather
                name="feather"
                size={13}
                color={showAiPanel ? colors.textInverse : colors.accent}
              />
              <Text
                style={[
                  styles.aiToggleText,
                  { color: showAiPanel ? colors.textInverse : colors.text },
                ]}
              >
                Companion
              </Text>
            </Pressable>

            <Pressable
              onPress={handlePublishPost}
              disabled={isSubmitting}
              style={[
                styles.publishBtn,
                { backgroundColor: isSubmitting ? colors.textSecondary : colors.accent },
              ]}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.publishBtnText}>
                  {initialPost ? 'Update' : 'Publish'}
                </Text>
              )}
            </Pressable>
          </View>
        </View>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}
          style={{ flex: 1 }}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[
              styles.scrollBody,
              { paddingBottom: Math.max(insets.bottom + 40, 60) },
            ]}
          >
            {errorMsg ? (
              <View style={styles.errorBanner}>
                <Feather name="alert-circle" size={14} color="#DC2626" />
                <Text style={styles.errorBannerText}>{errorMsg}</Text>
              </View>
            ) : null}

            {/* Collapsible Sleek Companion Writer */}
            {showAiPanel && (
              <View
                style={[
                  styles.aiDrawer,
                  { backgroundColor: colors.background, borderColor: colors.border },
                ]}
              >
                <View style={styles.aiDrawerHeader}>
                  <Text style={[styles.aiDrawerTitle, { color: colors.text }]}>
                    Companion Writer (writes title, category & full post)
                  </Text>
                </View>

                <View
                  style={[
                    styles.aiInputBox,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <TextInput
                    style={[styles.aiPromptInput, { color: colors.text }]}
                    placeholder="Describe your topic in Persian, English, or Indonesian..."
                    placeholderTextColor={colors.textSecondary}
                    value={promptInput}
                    onChangeText={(t) => {
                      setPromptInput(t);
                      if (errorMsg) setErrorMsg('');
                    }}
                    multiline
                    numberOfLines={3}
                    textAlignVertical="top"
                  />
                  <Pressable
                    onPress={isGenerating ? handleStopGenerate : handleGenerate}
                    style={[
                      styles.aiGoBtn,
                      { backgroundColor: isGenerating ? colors.error : colors.primary },
                    ]}
                  >
                    {isGenerating ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Feather name="arrow-up" size={16} color={colors.textInverse} />
                    )}
                  </Pressable>
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 6, marginTop: 8 }}
                >
                  {POST_TONES.map((t) => {
                    const sel = selectedTone === t;
                    return (
                      <Pressable
                        key={t}
                        onPress={() => {
                          Haptics.selectionAsync();
                          setSelectedTone(t);
                        }}
                        style={[
                          styles.miniChip,
                          {
                            backgroundColor: sel ? colors.primary : colors.surface,
                            borderColor: sel ? colors.primary : colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.miniChipText,
                            { color: sel ? colors.textInverse : colors.textSecondary },
                          ]}
                        >
                          {t}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            )}

            {/* Writer-First Title & Spacious Content Editor right at the top */}
            <TextInput
              style={[
                styles.titleInput,
                { color: colors.text, fontFamily: typography.fonts.serif },
              ]}
              placeholder="Title..."
              placeholderTextColor={colors.textSecondary}
              value={titleInput}
              onChangeText={(t) => {
                setTitleInput(t);
                if (errorMsg) setErrorMsg('');
              }}
              multiline
            />

            <TextInput
              style={[styles.contentInput, { color: colors.text }]}
              placeholder="Write your story, insights, or study notes here..."
              placeholderTextColor={colors.textSecondary}
              value={contentInput}
              onChangeText={(t) => {
                setContentInput(t);
                if (errorMsg) setErrorMsg('');
              }}
              multiline
              scrollEnabled={false}
              textAlignVertical="top"
            />

            {/* Clean Post Settings Divider */}
            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            {/* Category */}
            <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>CATEGORY</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 7, marginBottom: 18 }}
            >
              {POST_CATEGORIES.map((c) => {
                const active = selectedCategory === c;
                return (
                  <Pressable
                    key={c}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setSelectedCategory(c);
                    }}
                    style={[
                      styles.miniChip,
                      {
                        backgroundColor: active ? colors.primary : colors.surfaceMuted,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.miniChipText,
                        { color: active ? colors.textInverse : colors.textSecondary },
                      ]}
                    >
                      {c}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Access & PayPal Monetization */}
            <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
              ACCESS & PAYMENT
            </Text>
            <View style={styles.accessRow}>
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync();
                  setIsPaidPost(false);
                  setPriceInput('');
                }}
                style={[
                  styles.accessBtn,
                  {
                    backgroundColor: !isPaidPost ? colors.primary : colors.surfaceMuted,
                    borderColor: !isPaidPost ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.accessBtnText,
                    { color: !isPaidPost ? colors.textInverse : colors.textSecondary },
                  ]}
                >
                  Free Post
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  Haptics.selectionAsync();
                  setIsPaidPost(true);
                  if (!priceInput) setPriceInput('4.99');
                }}
                style={[
                  styles.accessBtn,
                  {
                    backgroundColor: isPaidPost ? '#003087' : colors.surfaceMuted,
                    borderColor: isPaidPost ? '#003087' : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.accessBtnText,
                    { color: isPaidPost ? '#FFFFFF' : colors.textSecondary },
                  ]}
                >
                  Paid (PayPal)
                </Text>
              </Pressable>
            </View>

            {isPaidPost && (
              <View
                style={[
                  styles.paidBox,
                  { backgroundColor: colors.background, borderColor: colors.border },
                ]}
              >
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {['1.99', '4.99', '9.99', '19.99'].map((preset) => {
                    const active = priceInput === preset;
                    return (
                      <Pressable
                        key={preset}
                        onPress={() => {
                          Haptics.selectionAsync();
                          setPriceInput(preset);
                        }}
                        style={[
                          styles.presetBtn,
                          {
                            backgroundColor: active ? '#003087' : colors.surface,
                            borderColor: active ? '#003087' : colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: '700',
                            color: active ? '#FFFFFF' : colors.text,
                          }}
                        >
                          ${preset}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <TextInput
                  style={[
                    styles.priceInput,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                  placeholder="Custom USD price (e.g. 4.99)"
                  placeholderTextColor={colors.textSecondary}
                  keyboardType="decimal-pad"
                  value={priceInput}
                  onChangeText={setPriceInput}
                />
                <Text style={{ fontSize: 11.5, color: colors.textSecondary }}>
                  Readers pay via paypal.me/{PAYPAL_ME_HANDLE} to unlock this post.
                </Text>
              </View>
            )}

            {/* Cover Image / Link / Gradient */}
            <Text style={[styles.sectionLabel, { color: colors.textSecondary, marginTop: 18 }]}>
              COVER IMAGE (UPLOAD OR LINK)
            </Text>

            {/* Paste External Image URL */}
            <View style={styles.urlInputRow}>
              <TextInput
                style={[
                  styles.urlInput,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
                placeholder="Paste image link (https://...)"
                placeholderTextColor={colors.textSecondary}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                value={imageUrlField}
                onChangeText={(val) => {
                  setImageUrlField(val);
                  if (errorMsg) setErrorMsg('');
                }}
                onSubmitEditing={handleApplyImageUrl}
                returnKeyType="done"
              />
              <Pressable
                onPress={handleApplyImageUrl}
                style={[styles.urlApplyBtn, { backgroundColor: colors.primary }]}
              >
                <Text style={[styles.urlApplyText, { color: colors.textInverse }]}>Load</Text>
              </Pressable>
            </View>

            {imageInput ? (
              <View style={{ position: 'relative', marginTop: 10 }}>
                {imagePreviewError ? (
                  <View
                    style={[
                      styles.brokenImgBox,
                      { backgroundColor: colors.background, borderColor: colors.error },
                    ]}
                  >
                    <Feather name="alert-triangle" size={20} color={colors.error} />
                    <Text style={{ color: colors.error, fontSize: 12.5, fontWeight: '600', textAlign: 'center' }}>
                      Could not load image from that link. Try a direct image URL (.jpg, .png, .webp).
                    </Text>
                  </View>
                ) : (
                  <Image
                    key={imageInput.slice(0, 64) + imageInput.length}
                    source={{ uri: imageInput }}
                    style={styles.imagePreview}
                    resizeMode="cover"
                    onError={() => setImagePreviewError(true)}
                    onLoad={() => setImagePreviewError(false)}
                  />
                )}
                <View style={styles.coverOverlayBtns}>
                  <Pressable onPress={handlePickImage} style={styles.coverActionBtn}>
                    <Feather name="image" size={14} color="#FFFFFF" />
                    <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>Change</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      setImageInput('');
                      setImageUrlField('');
                      setImagePreviewError(false);
                    }}
                    style={styles.coverActionBtn}
                  >
                    <Feather name="trash-2" size={14} color="#FFFFFF" />
                  </Pressable>
                </View>
              </View>
            ) : (
              <View style={{ gap: 10, marginTop: 10 }}>
                <Pressable
                  onPress={handlePickImage}
                  style={[
                    styles.imagePicker,
                    { backgroundColor: colors.background, borderColor: colors.border },
                  ]}
                >
                  <Feather name="image" size={16} color={colors.textSecondary} />
                  <Text style={{ color: colors.textSecondary, fontWeight: '600', fontSize: 13 }}>
                    Upload Cover Photo
                  </Text>
                </Pressable>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 8 }}
                >
                  <Pressable
                    onPress={() => setSelectedThumbnail('')}
                    style={[
                      styles.thumbSwatch,
                      {
                        backgroundColor: colors.surfaceMuted,
                        borderColor: selectedThumbnail === '' ? colors.text : colors.border,
                      },
                    ]}
                  >
                    <Feather name="slash" size={16} color={colors.textSecondary} />
                  </Pressable>
                  {THUMBNAIL_STYLES.map((ts) => (
                    <Pressable
                      key={ts.id}
                      onPress={() => {
                        Haptics.selectionAsync();
                        setSelectedThumbnail(ts.id);
                      }}
                      style={[
                        styles.thumbSwatch,
                        {
                          borderColor: selectedThumbnail === ts.id ? colors.text : 'transparent',
                          padding: 2,
                        },
                      ]}
                    >
                      <LinearGradient colors={ts.colors} style={styles.thumbGradient} />
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* Lightweight YouTube Video Link */}
            <Text style={[styles.sectionLabel, { color: colors.textSecondary, marginTop: 20 }]}>
              YOUTUBE VIDEO LINK (OPTIONAL)
            </Text>
            <View
              style={[
                styles.ytInputWrap,
                { backgroundColor: colors.background, borderColor: colors.border },
              ]}
            >
              <Feather name="youtube" size={16} color="#DC2626" />
              <TextInput
                style={[styles.ytInput, { color: colors.text }]}
                placeholder="https://youtu.be/... or youtube.com/watch?v=..."
                placeholderTextColor={colors.textSecondary}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                value={youtubeInput}
                onChangeText={(val) => {
                  setYoutubeInput(val);
                  if (errorMsg) setErrorMsg('');
                }}
              />
              {youtubeInput.length > 0 && (
                <Pressable onPress={() => setYoutubeInput('')} hitSlop={8}>
                  <Feather name="x" size={15} color={colors.textSecondary} />
                </Pressable>
              )}
            </View>
            {youtubeInput.trim().length > 0 && !extractYouTubeId(youtubeInput) && (
              <Text style={{ fontSize: 11.5, color: colors.error, marginTop: 5 }}>
                Paste a valid YouTube link (watch, shorts, or youtu.be).
              </Text>
            )}
            {extractYouTubeId(youtubeInput) ? (
              <View style={{ marginTop: 10 }}>
                <YouTubeEmbed url={youtubeInput} compact />
              </View>
            ) : null}
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  closeBtn: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  aiToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: borderRadius.card,
    borderWidth: 1,
  },
  aiToggleText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  publishBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: borderRadius.card,
    minWidth: 78,
    alignItems: 'center',
  },
  publishBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
  scrollBody: {
    paddingHorizontal: 18,
    paddingTop: 14,
    width: '100%',
    maxWidth: 740,
    alignSelf: 'center',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(239,68,68,0.12)',
    borderColor: 'rgba(239,68,68,0.35)',
    borderWidth: 1,
    borderRadius: borderRadius.card,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 12,
  },
  errorBannerText: {
    color: '#EF4444',
    fontSize: 12.5,
    fontWeight: '600',
    flex: 1,
  },
  aiDrawer: {
    borderRadius: borderRadius.card,
    borderWidth: 1,
    padding: 12,
    marginBottom: 16,
  },
  aiDrawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  aiDrawerTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  apiKeyRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 8,
  },
  apiKeyInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: borderRadius.card,
    paddingHorizontal: 10,
    height: 36,
    fontSize: 13,
  },
  apiSaveBtn: {
    paddingHorizontal: 12,
    borderRadius: borderRadius.card,
    justifyContent: 'center',
  },
  aiInputBox: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderWidth: 1,
    borderRadius: borderRadius.card,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  aiPromptInput: {
    flex: 1,
    fontSize: 14.5,
    minHeight: 68,
    maxHeight: 120,
    paddingTop: 2,
    textAlignVertical: 'top',
  },
  aiGoBtn: {
    width: 34,
    height: 34,
    borderRadius: borderRadius.card,
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleInput: {
    fontSize: 25,
    fontWeight: '700',
    lineHeight: 32,
    paddingVertical: 6,
    marginBottom: 8,
  },
  contentInput: {
    fontSize: 16,
    lineHeight: 25,
    minHeight: 220,
    paddingVertical: 4,
    marginBottom: 16,
  },
  divider: {
    height: 1,
    marginBottom: 18,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
    marginBottom: 8,
  },
  miniChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: borderRadius.card,
    borderWidth: 1,
  },
  miniChipText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  accessRow: {
    flexDirection: 'row',
    gap: 8,
  },
  accessBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: borderRadius.card,
    borderWidth: 1,
    alignItems: 'center',
  },
  accessBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  paidBox: {
    marginTop: 10,
    borderWidth: 1,
    borderRadius: borderRadius.card,
    padding: 12,
    gap: 10,
  },
  presetBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: borderRadius.card,
    borderWidth: 1,
    alignItems: 'center',
  },
  priceInput: {
    borderWidth: 1,
    borderRadius: borderRadius.card,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  imagePicker: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: borderRadius.card,
  },
  thumbSwatch: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.card,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  thumbGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 3,
  },
  imagePreview: {
    width: '100%',
    height: 150,
    borderRadius: borderRadius.card,
  },
  coverOverlayBtns: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    gap: 6,
  },
  coverActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(0,0,0,0.68)',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: borderRadius.card,
  },
  urlInputRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  urlInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: borderRadius.card,
    paddingHorizontal: 12,
    height: 40,
    fontSize: 13.5,
  },
  urlApplyBtn: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: borderRadius.card,
    justifyContent: 'center',
    alignItems: 'center',
  },
  urlApplyText: {
    fontSize: 13,
    fontWeight: '700',
  },
  brokenImgBox: {
    height: 120,
    borderRadius: borderRadius.card,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    gap: 8,
  },
  ytInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderWidth: 1,
    borderRadius: borderRadius.card,
    paddingHorizontal: 12,
    height: 42,
  },
  ytInput: {
    flex: 1,
    fontSize: 13.5,
    height: '100%',
  },
});
