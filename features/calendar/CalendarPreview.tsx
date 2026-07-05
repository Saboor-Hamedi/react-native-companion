import { View, Text, StyleSheet } from 'react-native';
import { useTheme, typography } from '@/constants/Theme';
import FeatureCard from '@/components/ui/FeatureCard';

const daysOfWeek = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export default function CalendarPreview() {
  const { colors } = useTheme();

  const firstWeek = [1, 2, 3, 4, 5, 6, 7];

  return (
    <FeatureCard>
      <View style={styles.splitRow}>
        <View style={styles.leftColumn}>
          <View style={styles.reminderItem}>
            <Text style={[styles.goldIcon, { color: colors.primary }]}>🎁</Text>
            <View style={styles.reminderText}>
              <Text style={[styles.reminderTitle, { color: colors.text, fontSize: typography.sizes.sm }]}>
                Sara's Birthday
              </Text>
              <Text style={[styles.reminderSub, { color: colors.textSecondary, fontSize: typography.sizes.xs }]}>
                2 days
              </Text>
            </View>
          </View>

          <View style={styles.reminderItem}>
            <Text style={styles.goldIcon}>🔔</Text>
            <View style={styles.reminderText}>
              <Text style={[styles.reminderTitle, { color: colors.text, fontSize: typography.sizes.sm }]}>
                Notification Review
              </Text>
            </View>
          </View>
        </View>

        <View style={[styles.rightColumn, { borderLeftColor: colors.border }]}>
          <Text style={[styles.monthLabel, { color: colors.text, fontSize: typography.sizes.xs, fontWeight: typography.weights.semibold }]}>
            Month 2024
          </Text>

          <View style={styles.weekRow}>
            {daysOfWeek.map((day, i) => (
              <Text key={i} style={[styles.dayHeader, { color: colors.textSecondary, fontSize: typography.sizes.xs }]}>
                {day}
              </Text>
            ))}
          </View>

          <View style={styles.datesGrid}>
            {firstWeek.map((date, i) => (
              <Text key={i} style={[styles.dateCell, { color: colors.text, fontSize: typography.sizes.xs }]}>
                {date}
              </Text>
            ))}
          </View>
        </View>
      </View>
    </FeatureCard>
  );
}

const styles = StyleSheet.create({
  splitRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  leftColumn: {
    flex: 1,
    marginRight: 16,
  },
  reminderItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  goldIcon: {
    fontSize: 16,
    marginRight: 10,
  },
  reminderText: {
    flex: 1,
  },
  reminderTitle: {},
  reminderSub: {
    marginTop: 2,
  },
  rightColumn: {
    borderLeftWidth: 1,
    paddingLeft: 16,
    alignItems: 'center',
  },
  monthLabel: {
    marginBottom: 8,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  dayHeader: {
    width: 22,
    textAlign: 'center',
    marginBottom: 4,
  },
  datesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: 154,
  },
  dateCell: {
    width: 22,
    height: 22,
    textAlign: 'center',
    lineHeight: 22,
  },
});
