import React, { useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Modal,
  Animated,
  Dimensions,
  Platform,
  StatusBar,
  LayoutChangeEvent,
} from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { useTheme, borderRadius } from '@/constants/Theme';

export interface DropdownOption {
  id: string;
  label: string;
  subtitle?: string;
  icon: React.ComponentProps<typeof Feather>['name'];
  onPress: () => void;
  destructive?: boolean;
  active?: boolean;
  dividerBefore?: boolean;
  disabled?: boolean;
}

interface CompanionDropdownProps {
  options: DropdownOption[];
  headerTitle?: string;
  headerSubtitle?: string;
  menuWidth?: number;
  trigger?: (open: () => void, isOpen: boolean) => React.ReactNode;
  triggerIconColor?: string;
  triggerBackgroundColor?: string;
}

interface AnchorLayout {
  x: number;
  y: number;
  width: number;
  height: number;
}

const EDGE_MARGIN = 10;

export default function CompanionDropdown({
  options,
  headerTitle,
  headerSubtitle,
  menuWidth = 228,
  trigger,
  triggerIconColor,
  triggerBackgroundColor = 'transparent',
}: CompanionDropdownProps) {
  const { colors, isDark } = useTheme();
  const triggerRef = useRef<React.ComponentRef<typeof View>>(null);
  const [visible, setVisible] = useState(false);
  const [anchor, setAnchor] = useState<AnchorLayout>({ x: 0, y: 0, width: 32, height: 32 });
  const [measuredHeight, setMeasuredHeight] = useState<number>(0);

  const scaleAnim = useRef(new Animated.Value(0.94)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  const animateIn = useCallback(() => {
    scaleAnim.setValue(0.94);
    opacityAnim.setValue(0);
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 140,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 120,
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacityAnim, scaleAnim]);

  const openMenu = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const node = triggerRef.current as any;
    if (node && typeof node.measureInWindow === 'function') {
      node.measureInWindow((x: number, y: number, width: number, height: number) => {
        const androidStatusOffset =
          Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;
        setAnchor({
          x,
          y: y + androidStatusOffset,
          width,
          height,
        });
        setVisible(true);
        animateIn();
      });
    } else {
      const { width } = Dimensions.get('window');
      setAnchor({ x: width - 48, y: 80, width: 32, height: 32 });
      setVisible(true);
      animateIn();
    }
  }, [animateIn]);

  const closeMenu = useCallback(() => {
    Animated.parallel([
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 90,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 0.95,
        duration: 90,
        useNativeDriver: true,
      }),
    ]).start(() => setVisible(false));
  }, [opacityAnim, scaleAnim]);

  const handleSelect = (item: DropdownOption) => {
    if (item.disabled) return;
    Haptics.selectionAsync();
    closeMenu();
    setTimeout(() => item.onPress(), 80);
  };

  const handleMenuLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    if (h > 0 && Math.abs(h - measuredHeight) > 2) {
      setMeasuredHeight(h);
    }
  };

  const { width: screenWidth, height: screenHeight } = Dimensions.get('window');
  const menuHeight =
    measuredHeight || options.length * 48 + (headerTitle ? 46 : 0) + 12;

  // Always position directly UNDER the three dots, flush with its right edge (flip above only if near bottom)
  const leftPosition = Math.max(
    EDGE_MARGIN,
    Math.min(anchor.x + anchor.width - menuWidth, screenWidth - menuWidth - EDGE_MARGIN)
  );
  const fitsBelow = anchor.y + anchor.height + 6 + menuHeight + EDGE_MARGIN <= screenHeight;
  const topPosition = fitsBelow
    ? anchor.y + anchor.height + 6
    : Math.max(EDGE_MARGIN, anchor.y - menuHeight - 6);

  const iconTint = triggerIconColor ?? colors.textSecondary;

  return (
    <>
      <View ref={triggerRef} collapsable={false}>
        {trigger ? (
          trigger(openMenu, visible)
        ) : (
          <Pressable
            onPress={(e) => {
              e.stopPropagation?.();
              openMenu();
            }}
            hitSlop={10}
            style={({ pressed }) => [
              styles.defaultTrigger,
              {
                backgroundColor: visible || pressed ? colors.surfaceMuted : triggerBackgroundColor,
              },
            ]}
          >
            <Feather name="more-horizontal" size={18} color={visible ? colors.text : iconTint} />
          </Pressable>
        )}
      </View>

      <Modal
        visible={visible}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={closeMenu}
      >
        <View style={styles.modalRoot}>
          <Pressable style={styles.backdrop} onPress={closeMenu} />

          <Animated.View
            onLayout={handleMenuLayout}
            style={[
              styles.menuCard,
              {
                width: menuWidth,
                top: topPosition,
                left: leftPosition,
                backgroundColor: colors.surface,
                borderColor: colors.border,
                opacity: opacityAnim,
                transform: [{ scale: scaleAnim }],
              },
            ]}
          >
            {headerTitle ? (
              <View
                style={[
                  styles.menuHeader,
                  { backgroundColor: colors.surfaceMuted, borderBottomColor: colors.border },
                ]}
              >
                <Text style={[styles.menuHeaderTitle, { color: colors.text }]} numberOfLines={1}>
                  {headerTitle}
                </Text>
                {headerSubtitle ? (
                  <Text
                    style={[styles.menuHeaderSub, { color: colors.textSecondary }]}
                    numberOfLines={1}
                  >
                    {headerSubtitle}
                  </Text>
                ) : null}
              </View>
            ) : null}

            <View style={styles.optionsList}>
              {options.map((item) => {
                const rowIconColor = item.destructive
                  ? colors.error
                  : item.active
                  ? colors.accent
                  : colors.text;
                const badgeBg = item.destructive
                  ? isDark
                    ? 'rgba(239, 68, 68, 0.16)'
                    : '#FEF2F2'
                  : colors.surfaceMuted;

                return (
                  <View key={item.id}>
                    {item.dividerBefore ? (
                      <View style={[styles.divider, { backgroundColor: colors.border }]} />
                    ) : null}
                    <Pressable
                      disabled={item.disabled}
                      onPress={() => handleSelect(item)}
                      style={({ pressed }) => [
                        styles.optionRow,
                        pressed && {
                          backgroundColor: item.destructive
                            ? isDark
                              ? 'rgba(239, 68, 68, 0.12)'
                              : '#FEF2F2'
                            : colors.surfaceMuted,
                        },
                        item.disabled && { opacity: 0.4 },
                      ]}
                    >
                      <View style={[styles.iconBadge, { backgroundColor: badgeBg }]}>
                        <Feather name={item.icon} size={14} color={rowIconColor} />
                      </View>
                      <View style={styles.optionTextWrap}>
                        <Text
                          style={[
                            styles.optionLabel,
                            { color: item.destructive ? colors.error : colors.text },
                          ]}
                          numberOfLines={1}
                        >
                          {item.label}
                        </Text>
                        {item.subtitle ? (
                          <Text
                            style={[styles.optionSub, { color: colors.textSecondary }]}
                            numberOfLines={1}
                          >
                            {item.subtitle}
                          </Text>
                        ) : null}
                      </View>
                      {item.active ? (
                        <Feather name="check" size={14} color={colors.accent} />
                      ) : null}
                    </Pressable>
                  </View>
                );
              })}
            </View>
          </Animated.View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  defaultTrigger: {
    width: 32,
    height: 32,
    borderRadius: borderRadius.card,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalRoot: {
    flex: 1,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(15, 23, 42, 0.14)',
  },
  menuCard: {
    position: 'absolute',
    borderRadius: borderRadius.card,
    borderWidth: 1,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.12,
        shadowRadius: 18,
      },
      android: {
        elevation: 12,
      },
      default: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.12,
        shadowRadius: 18,
      },
    }),
  },
  menuHeader: {
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderBottomWidth: 1,
  },
  menuHeaderTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  menuHeaderSub: {
    fontSize: 11,
    marginTop: 1,
  },
  optionsList: {
    paddingVertical: 4,
  },
  divider: {
    height: 1,
    marginVertical: 4,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    paddingHorizontal: 11,
    gap: 10,
  },
  iconBadge: {
    width: 28,
    height: 28,
    borderRadius: borderRadius.card,
    justifyContent: 'center',
    alignItems: 'center',
  },
  optionTextWrap: {
    flex: 1,
  },
  optionLabel: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  optionSub: {
    fontSize: 11,
    marginTop: 1,
  },
});
