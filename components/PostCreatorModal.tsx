import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TextInput, Modal, Pressable,
  ScrollView, ActivityIndicator, KeyboardAvoidingView,
  Platform, Image, Animated
} from 'react-native';
import { useTheme } from '@/constants/Theme';
import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { generatePostWithDeepSeek, saveDeepSeekApiKey, loadDeepSeekApiKey } from '@/services/deepseek';
import { createPost, updatePost, Post } from '@/features/posts/PostManager';
import { useAuth } from '@/services/AuthContext';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';

const TONES: ('Professional' | 'Casual' | 'Academic' | 'Summary')[] = ['Professional', 'Casual', 'Academic', 'Summary'];
const CATEGORIES = ['Study Notes', 'Discussion', 'Question', 'Resources', 'Tips'];
const THUMBNAIL_STYLES = [
  { id: 'gradient-blue', colors: ['#4FACFE', '#00F2FE'] as [string, string] },
  { id: 'gradient-orange', colors: ['#FA709A', '#FEE140'] as [string, string] },
  { id: 'gradient-purple', colors: ['#667EEA', '#764BA2'] as [string, string] },
  { id: 'gradient-green', colors: ['#43E97B', '#38F9D7'] as [string, string] },
  { id: 'solid-dark', colors: ['#0F172A', '#1E293B'] as [string, string] },
];

interface PostCreatorModalProps {
  visible: boolean;
  onClose: () => void;
  onPostCreated?: (post: Post) => void;
  initialPost?: Post | null;
}

export default function PostCreatorModal({ visible, onClose, onPostCreated, initialPost }: PostCreatorModalProps) {
  const { colors } = useTheme();
  const { user } = useAuth();

  const [promptInput, setPromptInput] = useState<string>('');
  const [selectedTone, setSelectedTone] = useState<'Professional' | 'Casual' | 'Academic' | 'Summary'>('Professional');
  const [selectedCategory, setSelectedCategory] = useState<string>('Study Notes');
  const [selectedThumbnail, setSelectedThumbnail] = useState<string>('');

  const [isGenerating, setIsGenerating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [titleInput, setTitleInput] = useState('');
  const [contentInput, setContentInput] = useState('');
  const [imageInput, setImageInput] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState('');

  const [apiKey, setApiKey] = useState('');
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);
  const [abortController, setAbortController] = useState<AbortController | null>(null);

  // Glowing animation for AI generating state
  const glowAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isGenerating) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(glowAnim, { toValue: 1, duration: 900, useNativeDriver: false }),
          Animated.timing(glowAnim, { toValue: 0, duration: 900, useNativeDriver: false }),
        ])
      ).start();
    } else {
      glowAnim.stopAnimation();
      glowAnim.setValue(0);
    }
  }, [isGenerating]);

  const glowColor = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['rgba(37,99,235,0.3)', 'rgba(99,102,241,0.85)'],
  });

  const [promptError, setPromptError] = useState('');
  const [titleError, setTitleError] = useState('');
  const [contentError, setContentError] = useState('');

  const stopGeneration = () => {
    if (abortController) {
      abortController.abort();
      setAbortController(null);
    }
  };

  useEffect(() => {
    if (visible) {
      if (initialPost) {
        setTitleInput(initialPost.title);
        setContentInput(initialPost.content);
        setPromptInput(initialPost.prompt || '');
        setImageInput(initialPost.coverImage || '');
        setSelectedTone((initialPost.tone as any) || 'Professional');
        setSelectedCategory(initialPost.category || 'Study Notes');
        setSelectedThumbnail(initialPost.thumbnailStyle || '');
      } else {
        setTitleInput('');
        setContentInput('');
        setPromptInput('');
        setImageInput('');
        setSelectedTone('Professional');
        setSelectedCategory('Study Notes');
        setSelectedThumbnail('');
      }

      loadDeepSeekApiKey().then(key => {
        if (!key) setShowApiKeyInput(true);
      });
    }
  }, [visible, initialPost]);

  const handlePickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: false,
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      const mimeType = result.assets[0].mimeType || 'image/jpeg';
      setImageInput(`data:${mimeType};base64,${result.assets[0].base64}`);
    }
  };

  const handleGenerate = async () => {
    if (!promptInput.trim()) {
      setPromptError('Please enter a prompt');
      return;
    }
    setPromptError('');
    setIsGenerating(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const controller = new AbortController();
    setAbortController(controller);

    try {
      const response = await generatePostWithDeepSeek({
        prompt: promptInput,
        tone: selectedTone,
        apiKey: apiKey.trim() || undefined,
        signal: controller.signal
      });

      setTitleInput(response.title);
      setContentInput(response.content);
      setTitleError('');
      setContentError('');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err: any) {
      if (err.name === 'AbortError') {
        setPromptError('Generation stopped.');
      } else {
        setPromptError(err.message || 'Failed to generate post. Please try again.');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    } finally {
      setIsGenerating(false);
      setAbortController(null);
    }
  };

  const handlePublishPost = async () => {
    let valid = true;
    if (!titleInput.trim()) {
      setTitleError('Post title is required.');
      valid = false;
    } else {
      setTitleError('');
    }

    if (!contentInput.trim() || contentInput.trim().length < 10) {
      setContentError('Post content must be at least 10 characters.');
      valid = false;
    } else {
      setContentError('');
    }

    if (!valid) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    setIsSubmitting(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      if (initialPost) {
        await updatePost(initialPost.id, {
          title: titleInput,
          content: contentInput,
          prompt: promptInput || titleInput,
          tone: selectedTone,
          coverImage: imageInput.trim() || undefined,
          category: selectedCategory,
          thumbnailStyle: imageInput ? undefined : selectedThumbnail,
        });
        setTitleInput('');
        setContentInput('');
        setImageInput('');
        setPromptInput('');
        onPostCreated?.({ ...initialPost, title: titleInput, content: contentInput, prompt: promptInput || titleInput, tone: selectedTone, coverImage: imageInput.trim() || undefined, category: selectedCategory, thumbnailStyle: imageInput ? undefined : selectedThumbnail });
      } else {
        const newPost = await createPost({
          title: titleInput,
          content: contentInput,
          prompt: promptInput || titleInput,
          tone: selectedTone,
          authorId: user?.id || '',
          tags: ['#DeepSeekAI', '#StudyNotes'],
          coverImage: imageInput.trim() || undefined,
          category: selectedCategory,
          thumbnailStyle: imageInput ? undefined : selectedThumbnail,
        });
        setTitleInput('');
        setContentInput('');
        setImageInput('');
        setPromptInput('');
        if (newPost) onPostCreated?.(newPost);
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onClose();
    } catch (e) {
      console.error(e);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveApiKey = async () => {
    await saveDeepSeekApiKey(apiKey);
    setShowApiKeyInput(false);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={[styles.modalOverlay, { backgroundColor: 'rgba(0,0,0,0.6)' }]}>
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardAvoid}
        >
          <View style={styles.modalCard}>
            {/* Drag Handle */}
            <View style={styles.dragHandle} />

            {/* Header */}
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>{initialPost ? 'Edit Post' : 'New Post'}</Text>
                <Text style={styles.modalSubtitle}>
                  {initialPost ? 'Update your content below' : 'Generate or write your own'}
                </Text>
              </View>
              <Pressable
                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onClose(); }}
                hitSlop={12}
                style={styles.closeBtn}
              >
                <Feather name="x" size={18} color="#64748B" />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 12 }}>

              {/* AI Prompt Section */}
              <View style={styles.sectionBlock}>
                <Text style={styles.label}>✨ AI Topic Prompt</Text>
                <Animated.View style={[
                  styles.promptRow,
                  {
                    borderColor: isGenerating ? glowColor : (promptError ? '#EF4444' : '#E2E8F0'),
                    backgroundColor: promptError ? '#FEF2F2' : '#F8FAFC',
                  }
                ]}>
                  <TextInput
                    style={[styles.promptInput, { color: '#0F172A' }]}
                    placeholder="What should AI write about? e.g. 'Newton's laws of motion'"
                    placeholderTextColor="#94A3B8"
                    value={promptInput}
                    onChangeText={(t) => { setPromptInput(t); if (promptError) setPromptError(''); }}
                    multiline
                  />
                  <Pressable
                    onPress={isGenerating ? stopGeneration : handleGenerate}
                    style={[
                      styles.promptSendBtn,
                      { backgroundColor: isGenerating ? '#EF4444' : '#2563EB' },
                    ]}
                  >
                    {isGenerating ? (
                      <ActivityIndicator size="small" color="#FFF" />
                    ) : (
                      <Feather name="zap" size={16} color="#FFFFFF" />
                    )}
                  </Pressable>
                </Animated.View>
                {isGenerating && (
                  <Text style={styles.generatingText}>✦ AI is writing your post...</Text>
                )}
                {promptError ? <Text style={styles.errorText}>{promptError}</Text> : null}
              </View>

              {/* Tone Row */}
              <View style={styles.sectionBlock}>
                <Text style={styles.label}>Writing Tone</Text>
                <View style={styles.toneRow}>
                  {TONES.map((t) => {
                    const isSel = selectedTone === t;
                    return (
                      <Pressable
                        key={t}
                        onPress={() => { Haptics.selectionAsync(); setSelectedTone(t); }}
                        style={[
                          styles.tonePill,
                          isSel
                            ? { backgroundColor: '#0F172A', borderColor: '#0F172A' }
                            : { backgroundColor: '#F8FAFC', borderColor: '#E2E8F0' },
                        ]}
                      >
                        <Text style={[styles.toneText, { color: isSel ? '#FFFFFF' : '#64748B' }]}>
                          {t}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* API Key */}
              <Pressable onPress={() => setShowApiKeyInput(!showApiKeyInput)} style={styles.apiKeyToggle}>
                <Feather name="key" size={13} color="#94A3B8" style={{ marginRight: 6 }} />
                <Text style={{ color: '#94A3B8', fontSize: 12, fontWeight: '600' }}>
                  {showApiKeyInput ? 'Hide API Key' : 'Configure DeepSeek API Key'}
                </Text>
              </Pressable>

              {showApiKeyInput && (
                <View style={styles.apiKeyBox}>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TextInput
                      style={[styles.input, { flex: 1, height: 44, borderColor: '#E2E8F0', backgroundColor: '#FFFFFF' }]}
                      placeholder="sk-..."
                      placeholderTextColor="#94A3B8"
                      value={apiKey}
                      onChangeText={setApiKey}
                      secureTextEntry
                    />
                    <Pressable onPress={handleSaveApiKey} style={[styles.saveKeyBtn, { backgroundColor: '#0F172A' }]}>
                      <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 13 }}>Save</Text>
                    </Pressable>
                  </View>
                </View>
              )}

              {/* Divider */}
              <View style={styles.divider} />

              {/* Title */}
              <View style={styles.sectionBlock}>
                <Text style={styles.label}>Title *</Text>
                <TextInput
                  style={[styles.input, { borderColor: titleError ? '#EF4444' : '#E2E8F0', backgroundColor: titleError ? '#FEF2F2' : '#FFFFFF', color: '#0F172A' }]}
                  placeholder="Post title..."
                  placeholderTextColor="#94A3B8"
                  value={titleInput}
                  onChangeText={(t) => { setTitleInput(t); if (titleError) setTitleError(''); }}
                />
                {titleError ? <Text style={styles.errorText}>{titleError}</Text> : null}
              </View>

              {/* Category */}
              <View style={styles.sectionBlock}>
                <Text style={styles.label}>Category</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {CATEGORIES.map(c => (
                    <Pressable
                      key={c}
                      onPress={() => { Haptics.selectionAsync(); setSelectedCategory(c); }}
                      style={[styles.tonePill, { marginRight: 8 }, selectedCategory === c ? { backgroundColor: '#0F172A', borderColor: '#0F172A' } : { backgroundColor: '#F8FAFC', borderColor: '#E2E8F0' }]}
                    >
                      <Text style={[styles.toneText, { color: selectedCategory === c ? '#FFFFFF' : '#64748B' }]}>{c}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>

              {/* Cover Image */}
              <View style={styles.sectionBlock}>
                <Text style={styles.label}>Cover Image</Text>
                {!imageInput ? (
                  <>
                    <Pressable onPress={handlePickImage} style={styles.imagePicker}>
                      <Feather name="image" size={18} color="#64748B" />
                      <Text style={{ color: '#64748B', fontWeight: '600', marginLeft: 8 }}>Select from Camera Roll</Text>
                    </Pressable>
                    <Text style={styles.label}>Gradient Thumbnail (if no image)</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      <Pressable
                        onPress={() => setSelectedThumbnail('')}
                        style={[styles.thumbnailOption, { backgroundColor: '#F8FAFC', borderColor: selectedThumbnail === '' ? '#0F172A' : '#E2E8F0' }]}
                      >
                        <Feather name="slash" size={20} color="#94A3B8" />
                      </Pressable>
                      {THUMBNAIL_STYLES.map(ts => (
                        <Pressable
                          key={ts.id}
                          onPress={() => { Haptics.selectionAsync(); setSelectedThumbnail(ts.id); }}
                          style={[styles.thumbnailOption, { borderColor: selectedThumbnail === ts.id ? '#0F172A' : 'transparent', padding: 2 }]}
                        >
                          <LinearGradient colors={ts.colors} style={styles.thumbnailGradient} />
                        </Pressable>
                      ))}
                    </ScrollView>
                  </>
                ) : (
                  <View style={{ position: 'relative' }}>
                    <Image source={{ uri: imageInput }} style={styles.imagePreview} resizeMode="cover" />
                    <Pressable
                      onPress={() => setImageInput('')}
                      style={styles.removeImageBtn}
                    >
                      <Feather name="trash-2" size={14} color="#FFFFFF" />
                    </Pressable>
                  </View>
                )}
              </View>

              {/* Content */}
              <View style={styles.sectionBlock}>
                <Text style={styles.label}>Content *</Text>
                <TextInput
                  style={[styles.textarea, { borderColor: contentError ? '#EF4444' : '#E2E8F0', backgroundColor: contentError ? '#FEF2F2' : '#FFFFFF', color: '#0F172A' }]}
                  placeholder="Write your study notes, or use the AI ✨ button above to generate content..."
                  placeholderTextColor="#94A3B8"
                  value={contentInput}
                  onChangeText={(t) => { setContentInput(t); if (contentError) setContentError(''); }}
                  multiline
                  textAlignVertical="top"
                />
                {contentError ? <Text style={styles.errorText}>{contentError}</Text> : null}
              </View>

            </ScrollView>

            {/* Footer */}
            <View style={styles.modalFooter}>
              <Pressable
                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onClose(); }}
                style={styles.cancelBtn}
                disabled={isSubmitting}
              >
                <Text style={{ color: '#64748B', fontWeight: '700', fontSize: 15 }}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handlePublishPost}
                disabled={isSubmitting}
                style={[styles.saveBtn, { backgroundColor: isSubmitting ? '#94A3B8' : '#0F172A' }]}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <>
                    <Feather name="send" size={15} color="#FFF" style={{ marginRight: 8 }} />
                    <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 16 }}>
                      {initialPost ? 'Update' : 'Publish'}
                    </Text>
                  </>
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  keyboardAvoid: {
    justifyContent: 'flex-end',
    flex: 1,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    paddingTop: 12,
    maxHeight: '92%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 20,
  },
  dragHandle: {
    width: 36,
    height: 4,
    backgroundColor: '#E2E8F0',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 2,
  },
  modalSubtitle: {
    fontSize: 13,
    color: '#94A3B8',
    fontWeight: '500',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionBlock: {
    marginBottom: 4,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 8,
    marginTop: 14,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    borderWidth: 1.5,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 15,
    fontWeight: '500',
  },
  textarea: {
    borderWidth: 1.5,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 15,
    lineHeight: 22,
    height: 200,
    textAlignVertical: 'top',
  },
  promptRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderRadius: 16,
    borderWidth: 1.5,
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 6,
    gap: 8,
  },
  promptInput: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    maxHeight: 80,
    paddingVertical: 6,
  },
  promptSendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
  },
  generatingText: {
    color: '#6366F1',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 8,
    fontStyle: 'italic',
  },
  toneRow: {
    flexDirection: 'row',
    gap: 6,
  },
  tonePill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  toneText: {
    fontSize: 12,
    fontWeight: '700',
  },
  apiKeyToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 4,
  },
  apiKeyBox: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
    marginTop: 8,
  },
  saveKeyBtn: {
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
    height: 44,
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 16,
  },
  imagePicker: {
    padding: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    flexDirection: 'row',
    justifyContent: 'center',
    borderStyle: 'dashed',
  },
  thumbnailOption: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
    overflow: 'hidden',
  },
  thumbnailGradient: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  imagePreview: {
    width: '100%',
    height: 130,
    borderRadius: 16,
    marginTop: 4,
  },
  removeImageBtn: {
    position: 'absolute',
    top: 12,
    right: 10,
    backgroundColor: 'rgba(0,0,0,0.55)',
    padding: 8,
    borderRadius: 20,
  },
  errorText: {
    color: '#EF4444',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 5,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 15,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtn: {
    flex: 2,
    paddingVertical: 15,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
});
