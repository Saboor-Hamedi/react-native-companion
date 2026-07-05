import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing, Dimensions } from 'react-native';
import { useTheme } from '@/constants/Theme';

interface AnimatedSplashScreenProps {
  onAnimationComplete: () => void;
}

const { width, height } = Dimensions.get('window');

export default function AnimatedSplashScreen({ onAnimationComplete }: AnimatedSplashScreenProps) {
  const { colors, typography } = useTheme();
  
  // Animation Values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;
  
  const containerFadeAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // 1. Fade in and scale up the logo/text
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 20,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => {
      // 2. Hold for a moment to let the user admire the elegance
      setTimeout(() => {
        // 3. Fade out the entire splash screen
        Animated.timing(containerFadeAnim, {
          toValue: 0,
          duration: 600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }).start(() => {
          onAnimationComplete();
        });
      }, 1500);
    });
  }, []);

  return (
    <Animated.View style={[styles.container, { backgroundColor: colors.background, opacity: containerFadeAnim }]}>
      <Animated.View 
        style={[
          styles.content,
          {
            opacity: fadeAnim,
            transform: [
              { scale: scaleAnim },
              { translateY: slideAnim }
            ]
          }
        ]}
      >
        <View style={[styles.iconContainer, { backgroundColor: colors.primary }]}>
          <Text style={styles.iconText}>C</Text>
        </View>
        <Text style={[styles.title, { color: colors.text, fontFamily: typography.fonts.serif }]}>
          Companion
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Your Editorial Knowledge Base
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999, // Ensure it sits on top of everything (iOS/Web)
    elevation: 9999, // Ensure it covers high-elevation components like FABs on Android
  },
  content: {
    alignItems: 'center',
  },
  iconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  iconText: {
    color: '#FFF',
    fontSize: 36,
    fontWeight: '700',
    fontFamily: 'serif',
  },
  title: {
    fontSize: 42,
    fontWeight: '800',
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '500',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  }
});
