import React, { useState } from 'react';
import { View, StyleSheet, Image, Pressable, Platform, ActivityIndicator } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { useTheme, borderRadius } from '@/constants/Theme';
import {
  extractYouTubeId,
  getYouTubeThumbnailUrl,
} from '@/utils/youtube';

interface YouTubeEmbedProps {
  url?: string | null;
  compact?: boolean;
  fullWidth?: boolean;
}

function buildInlineYouTubeHtml(videoId: string): string {
  const src = `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&playsinline=1&rel=0&modestbranding=1&enablejsapi=1`;
  return `<!DOCTYPE html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: 100%; height: 100%; background: #000; overflow: hidden; }
      iframe { width: 100%; height: 100%; border: 0; display: block; }
    </style>
  </head>
  <body>
    <iframe
      src="${src}"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      referrerpolicy="strict-origin-when-cross-origin"
      allowfullscreen
    ></iframe>
  </body>
</html>`;
}

export default function YouTubeEmbed({
  url,
  compact = false,
  fullWidth = false,
}: YouTubeEmbedProps) {
  const { colors } = useTheme();
  const [thumbFailed, setThumbFailed] = useState(false);
  const [isPlayingInline, setIsPlayingInline] = useState(false);
  const [webViewLoading, setWebViewLoading] = useState(true);

  const videoId = extractYouTubeId(url);
  if (!videoId) return null;

  const webEmbedUrl = `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&playsinline=1&rel=0&modestbranding=1`;
  const thumbUrl = getYouTubeThumbnailUrl(videoId);

  const handleStartInline = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsPlayingInline(true);
    setWebViewLoading(true);
  };

  const wrapperStyle = [
    styles.wrapper,
    fullWidth
      ? styles.wrapperFullWidth
      : { borderRadius: borderRadius.card, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  ];

  // Web: responsive inline iframe with strict-origin-when-cross-origin (prevents Error 153)
  if (Platform.OS === 'web' && !compact) {
    return (
      <View style={wrapperStyle}>
        <View style={styles.playerBox}>
          {isPlayingInline ? (
            React.createElement('iframe', {
              src: webEmbedUrl,
              title: 'Video player',
              allow:
                'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share',
              referrerPolicy: 'strict-origin-when-cross-origin',
              allowFullScreen: true,
              style: {
                width: '100%',
                height: '100%',
                border: 0,
                display: 'block',
              },
            })
          ) : (
            <Pressable onPress={handleStartInline} style={styles.posterPress}>
              {!thumbFailed ? (
                <Image
                  source={{ uri: thumbUrl }}
                  style={styles.thumbImage}
                  resizeMode="cover"
                  onError={() => setThumbFailed(true)}
                />
              ) : (
                <View style={[styles.thumbFallback, { backgroundColor: '#0F172A' }]}>
                  <Feather name="play-circle" size={38} color="#FFFFFF" />
                </View>
              )}
              <View style={styles.scrim} />
              <View style={styles.playBadge}>
                <Feather name="play" size={22} color="#FFFFFF" style={{ marginLeft: 2 }} />
              </View>
            </Pressable>
          )}
        </View>
      </View>
    );
  }

  // Native (iOS / Android): HTML wrapper with valid HTTPS baseUrl prevents YouTube Error 153
  let NativeWebView: any = null;
  if (Platform.OS !== 'web' && isPlayingInline && !compact) {
    try {
      NativeWebView = require('react-native-webview').WebView;
    } catch {
      NativeWebView = null;
    }
  }

  return (
    <View style={wrapperStyle}>
      <View style={styles.playerBox}>
        {isPlayingInline && NativeWebView && !compact ? (
          <>
            <NativeWebView
              source={{
                html: buildInlineYouTubeHtml(videoId),
                baseUrl: 'https://www.youtube-nocookie.com',
              }}
              originWhitelist={['*']}
              style={styles.nativeWebView}
              allowsFullscreenVideo
              allowsInlineMediaPlayback
              mediaPlaybackRequiresUserAction={false}
              javaScriptEnabled
              domStorageEnabled
              onLoadEnd={() => setWebViewLoading(false)}
            />
            {webViewLoading && (
              <View style={styles.loadingOverlay} pointerEvents="none">
                <ActivityIndicator color="#FFFFFF" />
              </View>
            )}
          </>
        ) : (
          <Pressable
            onPress={compact ? undefined : handleStartInline}
            style={styles.posterPress}
          >
            {!thumbFailed ? (
              <Image
                source={{ uri: thumbUrl }}
                style={styles.thumbImage}
                resizeMode="cover"
                onError={() => setThumbFailed(true)}
              />
            ) : (
              <View style={[styles.thumbFallback, { backgroundColor: '#0F172A' }]}>
                <Feather name="play-circle" size={36} color="#FFFFFF" />
              </View>
            )}
            <View style={styles.scrim} />
            <View style={styles.playBadge}>
              <Feather name="play" size={22} color="#FFFFFF" style={{ marginLeft: 2 }} />
            </View>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    overflow: 'hidden',
    marginBottom: 18,
    backgroundColor: '#000000',
  },
  wrapperFullWidth: {
    marginHorizontal: -20,
    borderRadius: 0,
    borderWidth: 0,
  },
  playerBox: {
    width: '100%',
    aspectRatio: 16 / 9,
    position: 'relative',
    backgroundColor: '#000000',
  },
  posterPress: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  nativeWebView: {
    flex: 1,
    backgroundColor: '#000000',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  thumbImage: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  thumbFallback: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  playBadge: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: 'rgba(12, 12, 12, 0.78)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
