import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useTheme, borderRadius, shadows } from '@/constants/Theme';
import Feather from '@expo/vector-icons/Feather';
import { CalendarEvent } from '@/features/calendar/MemoryManager';

interface MonthCalendarProps {
  events: CalendarEvent[];
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
}

const DAYS_OF_WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function MonthCalendar({ events, selectedDate, onSelectDate }: MonthCalendarProps) {
  const { colors, typography } = useTheme();
  const [currentMonth, setCurrentMonth] = useState<Date>(() => new Date(selectedDate));

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const handlePrevMonth = () => {
    setCurrentMonth(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonth(new Date(year, month + 1, 1));
  };

  const monthName = currentMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

  // Map events to day numbers
  const eventDaysMap: { [day: number]: string[] } = {};
  events.forEach((e) => {
    try {
      const d = new Date(e.date);
      if (d.getFullYear() === year && d.getMonth() === month) {
        const dayNum = d.getDate();
        if (!eventDaysMap[dayNum]) eventDaysMap[dayNum] = [];
        eventDaysMap[dayNum].push(e.category);
      }
    } catch {}
  });

  const renderGrid = () => {
    const totalSlots = Math.ceil((firstDayOfMonth + daysInMonth) / 7) * 7;
    const grid: React.JSX.Element[] = [];

    for (let i = 0; i < totalSlots; i++) {
      const dayNum = i - firstDayOfMonth + 1;
      const isValidDay = dayNum > 0 && dayNum <= daysInMonth;
      const isSelected =
        isValidDay &&
        selectedDate.getDate() === dayNum &&
        selectedDate.getMonth() === month &&
        selectedDate.getFullYear() === year;

      const isToday =
        isValidDay &&
        new Date().getDate() === dayNum &&
        new Date().getMonth() === month &&
        new Date().getFullYear() === year;

      const dots = isValidDay && eventDaysMap[dayNum] ? eventDaysMap[dayNum] : [];

      grid.push(
        <Pressable
          key={i}
          disabled={!isValidDay}
          onPress={() => {
            if (isValidDay) {
              const newD = new Date(year, month, dayNum, 12, 0, 0);
              onSelectDate(newD);
            }
          }}
          style={styles.dayCell}
        >
          {isValidDay ? (
            <View
              style={[
                styles.dayInner,
                isSelected && { backgroundColor: colors.primary },
                isToday && !isSelected && { borderWidth: 1.5, borderColor: colors.primary },
              ]}
            >
              <Text
                style={[
                  styles.dayText,
                  { color: isSelected ? '#FFFFFF' : isToday ? colors.primary : colors.text },
                  isSelected && { fontWeight: '800' },
                ]}
              >
                {dayNum}
              </Text>
              {dots.length > 0 && (
                <View style={styles.dotsRow}>
                  {dots.slice(0, 3).map((cat, idx) => (
                    <View
                      key={idx}
                      style={[
                        styles.dot,
                        {
                          backgroundColor:
                            isSelected
                              ? '#FFFFFF'
                              : cat === 'birthday'
                              ? '#EC4899'
                              : cat === 'meeting'
                              ? '#0D9488'
                              : cat === 'trip'
                              ? '#3B82F6'
                              : '#8B5CF6',
                        },
                      ]}
                    />
                  ))}
                </View>
              )}
            </View>
          ) : null}
        </Pressable>
      );
    }
    return grid;
  };

  return (
    <View style={[styles.container, shadows.sm, { borderColor: colors.border }]}>
      <View style={styles.header}>
        <Pressable onPress={handlePrevMonth} style={styles.arrowBtn} hitSlop={10}>
          <Feather name="chevron-left" size={20} color={colors.text} />
        </Pressable>
        <Text style={[styles.monthTitle, { color: colors.text, fontSize: typography.sizes.lg, fontWeight: typography.weights.bold }]}>
          {monthName}
        </Text>
        <Pressable onPress={handleNextMonth} style={styles.arrowBtn} hitSlop={10}>
          <Feather name="chevron-right" size={20} color={colors.text} />
        </Pressable>
      </View>

      <View style={styles.weekRow}>
        {DAYS_OF_WEEK.map((day, idx) => (
          <Text key={idx} style={[styles.weekDayText, { color: colors.textSecondary }]}>
            {day}
          </Text>
        ))}
      </View>

      <View style={styles.daysGrid}>{renderGrid()}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.xl,
    padding: 16,
    borderWidth: 1,
    marginHorizontal: 20,
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingHorizontal: 8,
  },
  monthTitle: {
    letterSpacing: -0.3,
  },
  arrowBtn: {
    padding: 4,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  weekDayText: {
    width: '14.28%',
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '700',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 2,
  },
  dayInner: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dayText: {
    fontSize: 14,
    fontWeight: '600',
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 3,
    marginTop: 2,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
});
