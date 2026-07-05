import React from 'react';
import DateTimePicker from '@react-native-community/datetimepicker';

interface SafeDateTimePickerProps {
  value: Date;
  mode: 'date' | 'time';
  display?: 'default' | 'spinner' | 'inline';
  onChange: (event: any, selected?: Date) => void;
}

export default function SafeDateTimePicker({ value, mode, display = 'default', onChange }: SafeDateTimePickerProps) {
  return (
    <DateTimePicker
      value={value}
      mode={mode}
      display={display}
      onChange={onChange}
    />
  );
}
