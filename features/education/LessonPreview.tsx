import { View, Text, StyleSheet } from 'react-native';
import { useTheme, typography } from '@/constants/Theme';
import FeatureCard from '@/components/ui/FeatureCard';

export default function LessonPreview() {
  const { colors } = useTheme();

  return (
    <FeatureCard>
      <Text style={[styles.progressLabel, { color: colors.textSecondary, fontSize: typography.sizes.xs }]}>
        LANGUAGE BASICS | LEVEL 1 | Age 8-10
      </Text>

      <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
        <View style={[styles.progressFill, { backgroundColor: colors.primary, width: '45%' }]} />
      </View>

      <View style={styles.actionRow}>
        <View style={[styles.beginButton, { borderColor: colors.text }]}>
          <Text style={[styles.beginText, { color: colors.text, fontSize: typography.sizes.sm }]}>
            BEGIN LESSON
          </Text>
        </View>
      </View>
    </FeatureCard>
  );
}

const styles = StyleSheet.create({
  progressLabel: {
    letterSpacing: 1,
    marginBottom: 14,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 20,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  beginButton: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  beginText: {
    fontWeight: '600',
    letterSpacing: 0.5,
  },
});
