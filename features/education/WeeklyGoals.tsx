import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@/constants/Theme';
import ProgressBar from '@/components/ui/ProgressBar';

export default function WeeklyGoals() {
  const { colors, typography } = useTheme();

  const goals = [
    { label: 'Vocabulary', progress: 0.7, color: colors.accent },
    { label: 'Reading', progress: 0.35, color: colors.success },
    { label: 'Consistency', progress: 0.2, color: '#6366F1' },
  ];

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: colors.text, fontSize: typography.sizes.lg, fontWeight: typography.weights.bold }]}>
        Weekly Goals
      </Text>

      <View style={styles.list}>
        {goals.map((item, index) => (
          <View key={index} style={styles.row}>
            <Text style={[styles.label, { color: colors.textSecondary, fontSize: typography.sizes.md, fontWeight: typography.weights.medium }]}>
              {item.label}
            </Text>
            <View style={styles.barContainer}>
              <ProgressBar
                progress={item.progress}
                fillColor={item.color}
                trackColor={colors.surfaceMuted}
                height={10}
              />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 8,
    marginBottom: 24,
  },
  title: {
    marginBottom: 16,
    letterSpacing: -0.3,
  },
  list: {
    gap: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  label: {
    width: 100,
  },
  barContainer: {
    flex: 1,
  },
});
