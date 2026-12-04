import React, { useState } from 'react';
import { View, Text, StyleSheet, Linking, Image } from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/constants/Theme';
import { READING_FONT_SCALE } from '@/services/preferences';

interface MarkdownTextProps {
  text: string;
  style?: any;
  isUser?: boolean;
  fullBleedMedia?: boolean;
  onPressHashtag?: (tag: string) => void;
}

function InlineMarkdownImage({
  uri,
  fullBleed,
}: {
  uri: string;
  fullBleed?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <View style={[styles.imageWrap, fullBleed && styles.imageFullBleed]}>
      <Image
        source={{ uri }}
        style={styles.inlineImage}
        resizeMode="cover"
        onError={() => setFailed(true)}
      />
    </View>
  );
}

// Matches **bold**, [label](url), `inline code`, bare https://... URLs, and #hashtags (Latin + Unicode)
const INLINE_TOKEN_REGEX =
  /(\*\*[^*\n]+?\*\*|\[[^\]]+\]\(https?:\/\/[^\s)]+\)|`[^`\n]+`|https?:\/\/[^\s<>()]+|(?<![\w/])#[\p{L}\p{N}_]{2,40})/gu;

export default function MarkdownText({
  text,
  style,
  isUser,
  fullBleedMedia = false,
  onPressHashtag,
}: MarkdownTextProps) {
  const router = useRouter();
  const { colors, typography, fontSize } = useTheme();
  const scale = READING_FONT_SCALE[fontSize]?.scale ?? 1;
  const scaledBaseSize = Math.round(17 * scale);
  const scaledLineHeight = Math.round(28 * scale);

  if (!text) return null;

  const handleOpenLink = (rawUrl: string) => {
    Haptics.selectionAsync();
    const cleaned = rawUrl.replace(/[.,;:!?)]+$/, '');
    Linking.openURL(cleaned).catch(() => {});
  };

  const handleTagPress = (rawTag: string) => {
    Haptics.selectionAsync();
    const cleanTag = rawTag.replace(/^#/, '').trim();
    if (!cleanTag) return;
    if (onPressHashtag) {
      onPressHashtag(cleanTag);
    } else {
      router.push({ pathname: '/search', params: { q: `#${cleanTag}` } });
    }
  };

  // Split text by newlines to process lines and bullet points
  const lines = text.split('\n');

  const renderInline = (lineContent: string, lineKey: string) => {
    const tokens = lineContent.split(INLINE_TOKEN_REGEX);
    const linkColor = isUser ? '#FFFFFF' : colors.accent;

    return (
      <Text
        key={lineKey}
        style={[
          styles.baseText,
          { fontSize: scaledBaseSize, lineHeight: scaledLineHeight, color: isUser ? '#FFFFFF' : colors.text },
          style,
        ]}
      >
        {tokens.map((part, index) => {
          if (!part) return null;

          // **bold**
          if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
            return (
              <Text key={index} style={{ fontWeight: '800' }}>
                {part.slice(2, -2)}
              </Text>
            );
          }

          // [label](https://...)
          const mdLink = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
          if (mdLink) {
            return (
              <Text
                key={index}
                onPress={() => handleOpenLink(mdLink[2])}
                style={{
                  color: linkColor,
                  textDecorationLine: 'underline',
                }}
              >
                {mdLink[1]}
              </Text>
            );
          }

          // Bare URL https://...
          if (/^https?:\/\//i.test(part)) {
            const trailingMatch = part.match(/([.,;:!?)]+)$/);
            const cleanUrl = trailingMatch ? part.slice(0, -trailingMatch[1].length) : part;
            const trailing = trailingMatch ? trailingMatch[1] : '';
            const displayUrl = cleanUrl.replace(/^https?:\/\/(www\.)?/i, '');
            return (
              <Text key={index}>
                <Text
                  onPress={() => handleOpenLink(cleanUrl)}
                  style={{
                    color: linkColor,
                    textDecorationLine: 'underline',
                  }}
                >
                  {displayUrl}
                </Text>
                {trailing}
              </Text>
            );
          }

          // #hashtag (same font & size as post, clickable link to find similar posts)
          if (/^#[\p{L}\p{N}_]{2,40}$/u.test(part)) {
            return (
              <Text
                key={index}
                onPress={() => handleTagPress(part)}
                style={{
                  color: linkColor,
                  fontWeight: '600',
                }}
              >
                {part}
              </Text>
            );
          }

          // `inline code`
          if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
            return (
              <Text
                key={index}
                style={[
                  styles.inlineCode,
                  {
                    backgroundColor: isUser ? 'rgba(255,255,255,0.2)' : colors.surfaceMuted,
                    color: isUser ? '#FFFFFF' : colors.text,
                  },
                ]}
              >
                {part.slice(1, -1)}
              </Text>
            );
          }

          return <Text key={index}>{part}</Text>;
        })}
      </Text>
    );
  };

  return (
    <View style={styles.container}>
      {lines.map((line, idx) => {
        const trimmed = line.trim();

        // Handle standalone Markdown images ![alt](https://...)
        const imgMatch = trimmed.match(/^!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)$/);
        if (imgMatch) {
          return (
            <InlineMarkdownImage
              key={idx}
              uri={imgMatch[2]}
              fullBleed={fullBleedMedia}
            />
          );
        }

        // Handle headers ### (requires at least one space after # so #hashtags are NEVER treated as headings!)
        const headerMatch = trimmed.match(/^(#{1,6})\s+(.*)/);
        if (headerMatch) {
          const headerLevel = headerMatch[1].length;
          const headerText = headerMatch[2];
          return (
            <Text
              key={idx}
              style={[
                styles.headerText,
                headerLevel === 1 ? { fontSize: 24 } : headerLevel === 2 ? { fontSize: 20 } : { fontSize: 18 },
                { color: isUser ? '#FFFFFF' : colors.text, fontFamily: typography.fonts.serif },
                idx > 0 && { marginTop: 12 },
                style,
              ]}
            >
              {headerText}
            </Text>
          );
        }

        // Handle blockquotes >
        if (trimmed.startsWith('>')) {
          const quoteText = trimmed.replace(/^>\s*/, '');
          return (
            <View key={idx} style={[styles.blockquote, { borderLeftColor: colors.primary }]}>
              {renderInline(quoteText, `quote-${idx}`)}
            </View>
          );
        }

        // Handle bullet and numbered lists
        const listMatch = trimmed.match(/^([-*•]|\d+\.)\s+(.*)/);
        if (listMatch) {
          const symbol = listMatch[1];
          const content = listMatch[2];
          return (
            <View key={idx} style={styles.bulletRow}>
              <Text style={[styles.bulletSymbol, { color: isUser ? '#FFFFFF' : colors.text }]}>{symbol}</Text>
              <View style={styles.bulletContent}>
                {renderInline(content, `list-${idx}`)}
              </View>
            </View>
          );
        }

        // Handle code blocks ```
        if (trimmed.startsWith('```')) {
          return null; // Ignore code block fences for clean chat view
        }

        // Empty line spacer
        if (!trimmed) {
          return <View key={idx} style={{ height: 6 }} />;
        }

        return (
          <View key={idx} style={idx > 0 ? { marginTop: 4 } : undefined}>
            {renderInline(line, `line-${idx}`)}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  baseText: {
    fontSize: 17,
    lineHeight: 28,
  },
  headerText: {
    fontWeight: '800',
    lineHeight: 32,
    marginBottom: 8,
    marginTop: 8,
  },
  blockquote: {
    borderLeftWidth: 3,
    paddingLeft: 12,
    marginVertical: 8,
    opacity: 0.8,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginVertical: 4,
    paddingLeft: 4,
  },
  bulletSymbol: {
    fontSize: 15,
    fontWeight: '600',
    marginRight: 8,
    lineHeight: 22,
  },
  bulletContent: {
    flex: 1,
  },
  inlineCode: {
    fontFamily: 'monospace',
    fontSize: 13,
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 4,
  },
  imageWrap: {
    marginVertical: 14,
    overflow: 'hidden',
  },
  imageFullBleed: {
    marginHorizontal: -20,
  },
  inlineImage: {
    width: '100%',
    aspectRatio: 16 / 10,
  },
});
