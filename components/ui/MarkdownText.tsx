import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@/constants/Theme';

interface MarkdownTextProps {
  text: string;
  style?: any;
  isUser?: boolean;
}

export default function MarkdownText({ text, style, isUser }: MarkdownTextProps) {
  const { colors, typography } = useTheme();

  if (!text) return null;

  // Split text by newlines to process lines and bullet points
  const lines = text.split('\n');

  const renderInline = (lineContent: string, lineKey: string) => {
    // Split by **bold** first
    const boldParts = lineContent.split(/(\*\*.*?\*\*)/g);

    return (
      <Text key={lineKey} style={[styles.baseText, { color: isUser ? '#FFFFFF' : colors.text }, style]}>
        {boldParts.map((part, index) => {
          if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
            const innerText = part.slice(2, -2);
            return (
              <Text key={index} style={{ fontWeight: '800' }}>
                {innerText}
              </Text>
            );
          }

          // Check for inline backtick `code` inside non-bold parts
          const codeParts = part.split(/(`.*?`)/g);
          return codeParts.map((subPart, subIdx) => {
            if (subPart.startsWith('`') && subPart.endsWith('`') && subPart.length >= 2) {
              const codeText = subPart.slice(1, -1);
              return (
                <Text
                  key={`${index}-${subIdx}`}
                  style={[
                    styles.inlineCode,
                    {
                      backgroundColor: isUser ? 'rgba(255,255,255,0.2)' : '#F1F5F9',
                      color: isUser ? '#FFFFFF' : '#0F172A',
                    },
                  ]}
                >
                  {codeText}
                </Text>
              );
            }
            return <Text key={`${index}-${subIdx}`}>{subPart}</Text>;
          });
        })}
      </Text>
    );
  };

  return (
    <View style={styles.container}>
      {lines.map((line, idx) => {
        const trimmed = line.trim();

        // Handle headers ###
        const headerMatch = trimmed.match(/^(#{1,6})\s*(.*)/);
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
    fontSize: 16,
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
});
