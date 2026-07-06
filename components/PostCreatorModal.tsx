import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, Modal, Pressable, ScrollView, ActivityIndicator, KeyboardAvoidingView, Platform, Image } from 'react-native';
import { useTheme, shadows } from '@/constants/Theme';
import Feather from '@expo/vector-icons/Feather';
import { generatePostWithDeepSeek, saveDeepSeekApiKey, loadDeepSeekApiKey } from '@/services/deepseek';
import { createPost, updatePost, Post } from '@/features/posts/PostManager';
import { useAuth } from '@/services/AuthContext';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';

const TONES: ('Professional' | 'Casual' | 'Academic' | 'Summary')[] = ['Professional', 'Casual', 'Academic', 'Summary'];
const CATEGORIES = ['Study Notes', 'Discussion', 'Question', 'Resources', 'Tips'];
const THUMBNAIL_STYLES = [
  { id: 'gradient-blue', colors: ['#4FACFE', '#00F2FE'] },
  { id: 'gradient-orange', colors: ['#FA709A', '#FEE140'] },
  { id: 'gradient-purple', colors: ['#667EEA', '#764BA2'] },
  { id: 'gradient-green', colors: ['#43E97B', '#38F9D7'] },
  { id: 'solid-dark', colors: ['#0F172A', '#1E293B'] },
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

  const stopGeneration = () => {
    if (abortController) {
      abortController.abort();
      setAbortController(null);
    }
  };

  const [promptError, setPromptError] = useState('');
  const [titleError, setTitleError] = useState('');
  const [contentError, setContentError] = useState('');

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
    } catch (err: any) {
      if (err.name === 'AbortError') {
        setPromptError('Generation stopped.');
      } else {
        setPromptError(err.message || 'Failed to generate post. Please try again.');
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

    if (!valid) return;

    setIsSubmitting(true);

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
      onClose();
    } catch (e) {
      console.error(e);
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
      <View style={styles.modalOverlay}>
        <View style={[styles.modalCard, shadows.lg]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{initialPost ? 'Edit Post' : 'Create Post'}</Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <Feather name="x" size={24} color="#64748B" />
            </Pressable>
          </View>

          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flexShrink: 1 }}>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 10 }}>
              <Text style={styles.label}>Topic</Text>
              <View style={[styles.promptRow, { borderColor: promptError ? '#EF4444' : '#E2E8F0', backgroundColor: promptError ? '#FEF2F2' : '#F8FAFC' }]}>
                <TextInput
                  style={[styles.promptInput, { color: '#0F172A' }]}
                  placeholder="What do you want AI to write about?"
                  placeholderTextColor="#94A3B8"
                  value={promptInput}
                  onChangeText={(t) => {
                    setPromptInput(t);
                    if (promptError) setPromptError('');
                  }}
                  multiline
                />
                <Pressable
                  onPress={isGenerating ? stopGeneration : handleGenerate}
                  style={({ pressed }) => [
                    styles.promptSendBtn,
                    { backgroundColor: isGenerating ? '#EF4444' : '#2563EB', opacity: pressed ? 0.85 : 1 },
                  ]}
                >
                  {isGenerating ? (
                    <Feather name="square" size={14} color="#FFFFFF" />
                  ) : (
                    <Feather name="zap" size={16} color="#FFFFFF" />
                  )}
                </Pressable>
              </View>
              {promptError ? <Text style={styles.errorText}>{promptError}</Text> : null}

              <View style={styles.toneRow}>
                {TONES.map((t) => {
                  const isSel = selectedTone === t;
                  return (
                    <Pressable
                      key={t}
                      onPress={() => setSelectedTone(t)}
                      style={[
                        styles.tonePill,
                        isSel
                          ? { backgroundColor: '#2563EB', borderColor: '#2563EB' }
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

              <Pressable onPress={() => setShowApiKeyInput(!showApiKeyInput)} style={styles.apiKeyToggle}>
                <Feather name="key" size={13} color="#94A3B8" style={{ marginRight: 4 }} />
                <Text style={{ color: '#94A3B8', fontSize: 12, fontWeight: '600' }}>
                  {showApiKeyInput ? 'Hide API Key' : 'Configure API Key (Optional)'}
                </Text>
              </Pressable>

              {showApiKeyInput ? (
                <View style={styles.apiKeyBox}>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TextInput
                      style={[styles.input, { flex: 1, height: 40, borderColor: '#E2E8F0', backgroundColor: '#FFFFFF' }]}
                      placeholder="sk-..."
                      placeholderTextColor="#94A3B8"
                      value={apiKey}
                      onChangeText={setApiKey}
                      secureTextEntry
                    />
                    <Pressable onPress={handleSaveApiKey} style={[styles.saveKeyBtn, { backgroundColor: '#2563EB' }]}>
                      <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 13 }}>Save</Text>
                    </Pressable>
                  </View>
                </View>
              ) : null}

              <Text style={styles.label}>Title *</Text>
              <TextInput
                style={[styles.input, { borderColor: titleError ? '#EF4444' : '#E2E8F0', backgroundColor: titleError ? '#FEF2F2' : '#FFFFFF', color: '#0F172A' }]}
                placeholder="Post title..."
                placeholderTextColor="#94A3B8"
                value={titleInput}
                onChangeText={(t) => {
                  setTitleInput(t);
                  if (titleError) setTitleError('');
                }}
              />
              {titleError ? <Text style={styles.errorText}>{titleError}</Text> : null}

              <Text style={styles.label}>Cover Image</Text>
              {!imageInput ? (
                <>
                  <Pressable onPress={handlePickImage} style={{ padding: 12, borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 14, alignItems: 'center', backgroundColor: '#F8FAFC', flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
                    <Feather name="image" size={18} color="#64748B" />
                    <Text style={{ color: '#64748B', fontWeight: '600' }}>Select from Camera Roll</Text>
                  </Pressable>
                  <Text style={styles.label}>Thumbnail Style (Optional)</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                    <Pressable 
                      onPress={() => setSelectedThumbnail('')}
                      style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#F8FAFC', borderWidth: 2, borderColor: selectedThumbnail === '' ? '#2563EB' : '#E2E8F0', justifyContent: 'center', alignItems: 'center', marginRight: 10 }}
                    >
                      <Feather name="slash" size={20} color="#94A3B8" />
                    </Pressable>
                    {THUMBNAIL_STYLES.map(ts => (
                      <Pressable 
                        key={ts.id}
                        onPress={() => setSelectedThumbnail(ts.id)}
                        style={{ marginRight: 10, borderRadius: 22, padding: 2, borderWidth: 2, borderColor: selectedThumbnail === ts.id ? '#2563EB' : 'transparent' }}
                      >
                        <LinearGradient colors={ts.colors} style={{ width: 40, height: 40, borderRadius: 20 }} />
                      </Pressable>
                    ))}
                  </ScrollView>
                </>
              ) : (
                <View style={{ marginTop: 12, position: 'relative' }}>
                  <Image source={{ uri: imageInput }} style={{ width: '100%', height: 120, borderRadius: 12 }} resizeMode="cover" />
                  <Pressable 
                    onPress={() => setImageInput('')} 
                    style={{ position: 'absolute', top: 8, right: 8, backgroundColor: 'rgba(0,0,0,0.5)', padding: 6, borderRadius: 12 }}
                  >
                    <Feather name="trash-2" size={16} color="#FFFFFF" />
                  </Pressable>
                </View>
              )}

              <Text style={styles.label}>Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                {CATEGORIES.map(c => (
                  <Pressable 
                    key={c}
                    onPress={() => setSelectedCategory(c)}
                    style={[styles.tonePill, { marginRight: 8 }, selectedCategory === c ? { backgroundColor: '#2563EB', borderColor: '#2563EB' } : { backgroundColor: '#F8FAFC', borderColor: '#E2E8F0' }]}
                  >
                    <Text style={[styles.toneText, { color: selectedCategory === c ? '#FFFFFF' : '#64748B' }]}>{c}</Text>
                  </Pressable>
                ))}
              </ScrollView>

              <Text style={styles.label}>Content *</Text>
              <TextInput
                style={[styles.textarea, { borderColor: contentError ? '#EF4444' : '#E2E8F0', backgroundColor: contentError ? '#FEF2F2' : '#FFFFFF', color: '#0F172A' }]}
                placeholder="Write your study notes or paste AI generated text here..."
                placeholderTextColor="#94A3B8"
                value={contentInput}
                onChangeText={(t) => {
                  setContentInput(t);
                  if (contentError) setContentError('');
                }}
                multiline
                numberOfLines={6}
                textAlignVertical="top"
              />
              {contentError ? <Text style={styles.errorText}>{contentError}</Text> : null}
            </ScrollView>
          </KeyboardAvoidingView>

          <View style={styles.modalFooter}>
            <Pressable onPress={onClose} style={[styles.cancelBtn, { borderColor: '#E2E8F0' }]} disabled={isSubmitting}>
              <Text style={{ color: '#0F172A', fontWeight: '700' }}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={handlePublishPost}
              disabled={isSubmitting}
              style={({ pressed }) => [
                styles.saveBtn,
                { backgroundColor: isSubmitting ? '#9CA3AF' : '#2563EB', opacity: pressed ? 0.85 : 1 },
              ]}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 16 }}>Publish</Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    maxHeight: '92%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
  },
  textarea: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    lineHeight: 22,
    height: 220,
    textAlignVertical: 'top',
  },
  promptRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderRadius: 14,
    borderWidth: 1,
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
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
  },
  toneRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
  },
  tonePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  toneText: {
    fontSize: 11,
    fontWeight: '700',
  },
  apiKeyToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  apiKeyBox: {
    borderWidth: 1,
    borderRadius: 14,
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
  },
  errorText: {
    color: '#EF4444',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtn: {
    flex: 2,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
