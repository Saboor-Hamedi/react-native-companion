import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@/constants/Theme';
import FeatureCard from '@/components/ui/FeatureCard';
import Feather from '@expo/vector-icons/Feather';
import { loadEvents, getMemoryOrBirthday, CalendarEvent } from '@/features/calendar/MemoryManager';
import { useRouter } from 'expo-router';

export default function MemoryLaneCard() {
  const { colors, typography } = useTheme();
  const router = useRouter();
  const [memoryEvent, setMemoryEvent] = useState<CalendarEvent | null>(null);

  useEffect(() => {
    let isMounted = true;
    loadEvents().then((evts) => {
      if (isMounted) {
        const mem = getMemoryOrBirthday(evts);
        if (mem) setMemoryEvent(mem);
      }
    });
    return () => { isMounted = false; };
  }, []);

  return (
    <FeatureCard
      gradientColors={colors.memoryGradient}
      contentStyle={styles.cardContent}
      style={styles.cardWrapper}
      onPress={() => router.push('/calendar')}
    >
      <View style={styles.headerRow}>
        <Text style={[styles.title, { fontSize: typography.sizes.md, fontWeight: typography.weights.bold }]}>
          Memory{"\n"}Lane
        </Text>
        <Feather name="image" size={22} color="#FFFFFF" style={styles.icon} />
      </View>

      <Text style={[styles.event, { fontSize: typography.sizes.sm, lineHeight: 18 }]} numberOfLines={3}>
        {memoryEvent && memoryEvent.category === 'birthday' ? "Upcoming Birthday:\n" : "Highlight:\n"}
        {memoryEvent ? memoryEvent.title : "3 years ago:\nParis Trip"}
      </Text>
    </FeatureCard>
  );
}

const styles = StyleSheet.create({
  cardWrapper: {
    flex: 1,
  },
  cardContent: {
    padding: 18,
    justifyContent: 'space-between',
    minHeight: 140,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  title: {
    color: '#FFFFFF',
    lineHeight: 20,
  },
  icon: {
    opacity: 0.9,
  },
  event: {
    color: 'rgba(255, 255, 255, 0.95)',
    fontWeight: '500',
  },
});
