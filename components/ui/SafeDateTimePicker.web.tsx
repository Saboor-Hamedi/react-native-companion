import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';

interface SafeDateTimePickerProps {
  value: Date;
  mode: 'date' | 'time';
  display?: 'default' | 'spinner' | 'inline';
  onChange: (event: any, selected?: Date) => void;
}

export default function SafeDateTimePicker({ value, mode, onChange }: SafeDateTimePickerProps) {
  // Web fallback: simple stepper controls for Web so Metro never loads native module
  const handleAdd = (amount: number) => {
    const newD = new Date(value);
    if (mode === 'date') {
      newD.setDate(newD.getDate() + amount);
    } else {
      newD.setHours(newD.getHours() + amount);
    }
    onChange({ type: 'set' }, newD);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        {mode === 'date' ? 'Web Date Picker' : 'Web Time Picker'}:{' '}
        {mode === 'date'
          ? value.toLocaleDateString()
          : value.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
      </Text>
      <View style={styles.row}>
        <Pressable onPress={() => handleAdd(-1)} style={styles.btn}>
          <Text style={styles.btnText}>{mode === 'date' ? '-1 Day' : '-1 Hour'}</Text>
        </Pressable>
        <Pressable onPress={() => handleAdd(1)} style={styles.btn}>
          <Text style={styles.btnText}>{mode === 'date' ? '+1 Day' : '+1 Hour'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 12,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    marginVertical: 8,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
  },
  btn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#2563EB',
    borderRadius: 8,
  },
  btnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 13,
  },
});
