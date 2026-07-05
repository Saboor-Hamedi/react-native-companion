import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@/constants/Theme';
import FeatureCard from '@/components/ui/FeatureCard';
import Feather from '@expo/vector-icons/Feather';
import { loadEvents, getNextMeetingOrTrip, CalendarEvent } from '@/features/calendar/MemoryManager';
import { useRouter } from 'expo-router';

export default function SmartCalendarCard() {
  const { colors, typography } = useTheme();
  const router = useRouter();
  const [nextEvent, setNextEvent] = useState<CalendarEvent | null>(null);

  useEffect(() => {
    let isMounted = true;
    loadEvents().then((evts) => {
      if (isMounted) {
        const next = getNextMeetingOrTrip(evts);
        if (next) setNextEvent(next);
      }
    });
    return () => { isMounted = false; };
  }, []);

  const formatEventTime = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString(undefined, { weekday: 'short' }) + ' @ ' + d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
    } catch {
      return '@ 2 PM';
    }
  };

  return (
    <FeatureCard
      gradientColors={colors.calendarGradient}
      contentStyle={styles.cardContent}
      style={styles.cardWrapper}
      onPress={() => router.push('/calendar')}
    >
      <View style={styles.headerRow}>
        <Text style={[styles.title, { fontSize: typography.sizes.md, fontWeight: typography.weights.bold }]}>
          Smart{"\n"}Calendar
        </Text>
        <Feather name="calendar" size={22} color="#FFFFFF" style={styles.icon} />
      </View>

      <Text style={[styles.event, { fontSize: typography.sizes.sm, lineHeight: 18 }]} numberOfLines={3}>
        Next:{"\n"}{nextEvent ? nextEvent.title : "Team Meeting"}{"\n"}{nextEvent ? formatEventTime(nextEvent.date) : "@ 2 PM"}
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
