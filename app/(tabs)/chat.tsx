import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, StatusBar, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { useTheme, borderRadius, shadows } from '@/constants/Theme';
import Feather from '@expo/vector-icons/Feather';
import Header from '@/components/ui/Header';
import MarkdownText from '@/components/ui/MarkdownText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  time: string;
}

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'm1',
    sender: 'ai',
    text: "Hola Alex! 👋 I am your conversational AI Language and Tech Tutor. How can I assist you today? You can practice live conversation with me, ask for code explanations, or explore our structured curriculum!",
    time: '10:00 AM',
  },
  {
    id: 'm2',
    sender: 'user',
    text: "¿Cómo se dice 'I would like a table for two' en español?",
    time: '10:01 AM',
  },
  {
    id: 'm3',
    sender: 'ai',
    text: "In Spanish, you say: **\"Me gustaría una mesa para dos, por favor.\"**\n\nHere is a quick breakdown:\n• **Me gustaría** = I would like\n• **una mesa** = a table\n• **para dos** = for two\n\nWould you like to try ordering an appetizer next?",
    time: '10:01 AM',
  },
];

const SUGGESTIONS = [
  "💬 Practice Spanish café dialogue",
  "💻 How do Neural Networks learn?",
  "🔬 Explain Black Holes simply",
  "📝 Give me a 3-question tech quiz",
];

export default function ChatScreen() {
  const { colors, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [inputText, setInputText] = useState<string>('');
  const [isTyping, setIsTyping] = useState<boolean>(false);

  const handleSend = (textToSend?: string) => {
    const query = textToSend || inputText;
    if (!query.trim()) return;

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: query.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInputText('');
    setIsTyping(true);

    // Simulate AI response
    setTimeout(() => {
      let replyText = "I'm analyzing your request! That is a great question. In our structured lessons, we cover the core principles of this topic. Would you like me to generate a practice exercise for you?";
      const lower = query.toLowerCase();
      if (lower.includes('spanish') || lower.includes('café') || lower.includes('dialogue')) {
        replyText = "¡Excelente! Let's roleplay. I am the waiter at a café in Madrid:\n\n**\"¡Buenos días! ¿Qué le gustaría tomar hoy? ¿Café o té?\"**\n\nHow do you reply in Spanish?";
      } else if (lower.includes('neural') || lower.includes('network') || lower.includes('ai')) {
        replyText = "Neural Networks learn through **Backpropagation**! Imagine adjusting knobs on a radio until the music is crystal clear. When the AI makes an error, it calculates the difference (loss) and tunes billions of artificial neurons to improve!";
      } else if (lower.includes('black hole') || lower.includes('science')) {
        replyText = "A black hole is a region in space where gravity is so intense that nothing—not even light—can escape! They form when supermassive stars collapse at the end of their lifecycle.";
      } else if (lower.includes('quiz')) {
        replyText = "Here is a quick quiz:\n\n**Question:** Which HTTP method is typically used to update an existing resource on a server?\nA) GET\n**B) PUT / PATCH**\nC) DELETE\n\nReply with your letter choice!";
      }

      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: replyText,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, aiMsg]);
      setIsTyping(false);
    }, 1000);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <Header title="AI Tutor Chat" subtitle="Live conversational assistant & practice." />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 20}
      >
        {/* Messages List */}
        <ScrollView contentContainerStyle={styles.messagesScroll} showsVerticalScrollIndicator={false}>
          {messages.map((msg) => {
            const isAI = msg.sender === 'ai';
            return (
              <View
                key={msg.id}
                style={[
                  styles.messageRow,
                  isAI ? styles.aiRow : styles.userRow,
                ]}
              >
                <View
                  style={[
                    styles.bubble,
                    isAI
                      ? [styles.aiBubble, shadows.sm, { backgroundColor: '#FFFFFF', borderColor: colors.border }]
                      : [styles.userBubble, { backgroundColor: colors.primary }],
                  ]}
                >
                  <MarkdownText text={msg.text} isUser={!isAI} />
                  <Text style={[styles.messageTime, { color: isAI ? colors.textSecondary : 'rgba(255, 255, 255, 0.7)', marginTop: 4 }]}>
                    {msg.time}
                  </Text>
                </View>
              </View>
            );
          })}

          {isTyping && (
            <View style={[styles.messageRow, styles.aiRow]}>
              <View style={[styles.bubble, styles.aiBubble, { backgroundColor: '#FFFFFF', borderColor: colors.border, paddingVertical: 12 }]}>
                <Text style={{ color: colors.textSecondary, fontStyle: 'italic' }}>AI Tutor is typing...</Text>
              </View>
            </View>
          )}
        </ScrollView>

        {/* Quick Suggestions */}
        <View style={styles.suggestionsWrapper}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.suggestionsScroll}>
            {SUGGESTIONS.map((sug, idx) => (
              <Pressable
                key={idx}
                onPress={() => handleSend(sug)}
                style={[styles.suggestionChip, { backgroundColor: '#F1F5F9', borderColor: '#E2E8F0' }]}
              >
                <Text style={[styles.suggestionText, { color: '#0F172A' }]}>{sug}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Input Bar */}
        <View style={[styles.inputContainer, { backgroundColor: colors.background, borderTopColor: colors.border, paddingBottom: 90 + insets.bottom }]}>
          <View style={[styles.inputRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Feather name="message-circle" size={18} color={colors.textSecondary} style={{ marginLeft: 4, marginBottom: 9 }} />
            <TextInput
              style={[styles.textInput, { color: colors.text }]}
              placeholder="Ask your AI Tutor anything..."
              placeholderTextColor={colors.textSecondary}
              value={inputText}
              onChangeText={setInputText}
              onSubmitEditing={() => handleSend()}
              multiline
            />
            <Pressable
              onPress={() => handleSend()}
              style={({ pressed }) => [
                styles.sendBtn,
                { backgroundColor: inputText.trim() ? colors.primary : colors.border, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <Feather name="arrow-up" size={20} color={inputText.trim() ? colors.textInverse : colors.textSecondary} />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  messagesScroll: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 16,
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 4,
  },
  aiRow: {
    justifyContent: 'flex-start',
  },
  userRow: {
    justifyContent: 'flex-end',
  },
  bubble: {
    maxWidth: '80%',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
  },
  aiBubble: {
    borderBottomLeftRadius: 4,
    borderWidth: 1,
  },
  userBubble: {
    borderBottomRightRadius: 4,
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20,
  },
  messageTime: {
    fontSize: 10,
    alignSelf: 'flex-end',
    marginTop: 6,
  },
  suggestionsWrapper: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    marginHorizontal: 16,
  },
  suggestionsScroll: {
    paddingHorizontal: 20,
    gap: 8,
  },
  suggestionChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
  },
  suggestionText: {
    fontSize: 12,
    fontWeight: '600',
  },
  inputContainer: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: 1,
    paddingBottom: 10,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 6,
    gap: 8,
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    maxHeight: 100,
    paddingVertical: 6,
  },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
