import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, StatusBar, Modal, TextInput, Alert, Platform } from 'react-native';
import { useTheme, borderRadius, shadows } from '@/constants/Theme';
import Feather from '@expo/vector-icons/Feather';
import { CalendarEvent, EventCategory, EVENT_CATEGORIES, loadEvents, saveEvent, deleteEvent } from '@/features/calendar/MemoryManager';
import { triggerInstantTestNotification } from '@/services/notifications';
import Header from '@/components/ui/Header';
import ConfirmModal from '@/components/ui/ConfirmModal';
import StatusModal from '@/components/ui/StatusModal';
import MonthCalendar from '@/components/ui/MonthCalendar';
import SafeDateTimePicker from '@/components/ui/SafeDateTimePicker';

export default function CalendarScreen() {
  const { colors, typography } = useTheme();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [isModalVisible, setIsModalVisible] = useState<boolean>(false);
  const [showCalendarGrid, setShowCalendarGrid] = useState<boolean>(true);

  // Success Alert Modal State
  const [successModal, setSuccessModal] = useState<{ visible: boolean; title: string; message: string }>({
    visible: false,
    title: '',
    message: '',
  });

  // Delete Confirm Modal State
  const [deleteModalVisible, setDeleteModalVisible] = useState<boolean>(false);
  const [eventToDelete, setEventToDelete] = useState<{ id: string; title: string } | null>(null);

  // Form State
  const [title, setTitle] = useState<string>('');
  const [titleError, setTitleError] = useState<boolean>(false);
  const [category, setCategory] = useState<EventCategory>('meeting');
  const [description, setDescription] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<Date>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(9, 0, 0, 0);
    return d;
  });
  const [hasNotification, setHasNotification] = useState<boolean>(true);

  // Native Date & Time Picker State
  const [showDatePicker, setShowDatePicker] = useState<boolean>(false);
  const [showTimePicker, setShowTimePicker] = useState<boolean>(false);

  const fetchEvents = useCallback(async () => {
    const data = await loadEvents();
    setEvents(data);
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const handleOpenModal = () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(9, 0, 0, 0);
    setSelectedDate(d);
    setTitle('');
    setTitleError(false);
    setDescription('');
    setCategory('meeting');
    setIsModalVisible(true);
  };

  const onDateChange = (event: any, selected?: Date) => {
    if (Platform.OS === 'android' || Platform.OS === 'web') {
      setShowDatePicker(false);
    }
    if (selected) {
      const newD = new Date(selectedDate);
      newD.setFullYear(selected.getFullYear(), selected.getMonth(), selected.getDate());
      setSelectedDate(newD);
    }
  };

  const onTimeChange = (event: any, selected?: Date) => {
    if (Platform.OS === 'android' || Platform.OS === 'web') {
      setShowTimePicker(false);
    }
    if (selected) {
      const newD = new Date(selectedDate);
      newD.setHours(selected.getHours(), selected.getMinutes(), 0, 0);
      setSelectedDate(newD);
    }
  };

  const setTestAlertIn2Mins = () => {
    const d = new Date(Date.now() + 120000);
    setSelectedDate(d);
  };

  const handleSaveEvent = async () => {
    if (!title.trim()) {
      setTitleError(true);
      return;
    }
    setTitleError(false);

    await saveEvent({
      title: title.trim(),
      category,
      date: selectedDate.toISOString(),
      description: description.trim() || undefined,
      hasNotification,
    });

    setTitle('');
    setDescription('');
    setIsModalVisible(false);
    await fetchEvents();
    setSuccessModal({
      visible: true,
      title: 'Event Saved! 📅',
      message: `"${title}" is scheduled for ${formatDate(selectedDate.toISOString())}${hasNotification ? ' with push notifications enabled!' : '.'}`,
    });
  };

  const handleDeleteClick = (id: string, eventTitle: string) => {
    setEventToDelete({ id, title: eventTitle });
    setDeleteModalVisible(true);
  };

  const confirmDelete = async () => {
    if (eventToDelete) {
      const updated = await deleteEvent(eventToDelete.id);
      setEvents(updated);
    }
    setDeleteModalVisible(false);
    setEventToDelete(null);
  };

  const filteredEvents = selectedFilter === 'all'
    ? events
    : events.filter((e) => e.category === selectedFilter);

  const formatDate = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) +
        ' @ ' +
        d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    } catch {
      return isoString;
    }
  };

  const getCategoryMeta = (cat: EventCategory) => {
    return EVENT_CATEGORIES.find((c) => c.id === cat) || EVENT_CATEGORIES[0];
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <Header title="Smart Calendar" subtitle="Never miss a meeting, trip, or birthday." />

      <View style={styles.actionsWrapper}>
        <View style={styles.actionButtonsRow}>
          <Pressable
            onPress={handleOpenModal}
            style={[styles.addBtn, { backgroundColor: colors.primary }]}
          >
            <Feather name="plus" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
            <Text style={styles.addBtnText}>New Event</Text>
          </Pressable>

          <Pressable
            onPress={() => setShowCalendarGrid(!showCalendarGrid)}
            style={[styles.testBtn, { borderColor: colors.border }]}
          >
            <Feather name="calendar" size={16} color="#0D9488" style={{ marginRight: 6 }} />
            <Text style={[styles.testBtnText, { color: colors.text }]}>{showCalendarGrid ? 'Hide Grid' : 'Month View'}</Text>
          </Pressable>
        </View>
      </View>

      {/* Visual Month Grid with Event Marker Dots */}
      {showCalendarGrid && (
        <MonthCalendar
          events={events}
          selectedDate={selectedDate}
          onSelectDate={(d) => {
            setSelectedDate(d);
            setIsModalVisible(true);
          }}
        />
      )}

      <View style={styles.filterWrapper}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          <Pressable
            onPress={() => setSelectedFilter('all')}
            style={[
              styles.filterChip,
              selectedFilter === 'all'
                ? { backgroundColor: '#0F172A', borderColor: '#0F172A' }
                : { backgroundColor: '#FFFFFF', borderColor: colors.border },
            ]}
          >
            <Text style={[styles.chipText, { color: selectedFilter === 'all' ? '#FFFFFF' : colors.text }]}>
              All Events ({events.length})
            </Text>
          </Pressable>

          {EVENT_CATEGORIES.map((cat) => {
            const isSelected = selectedFilter === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => setSelectedFilter(cat.id)}
                style={[
                  styles.filterChip,
                  isSelected
                    ? { backgroundColor: cat.color, borderColor: cat.color }
                    : { backgroundColor: '#FFFFFF', borderColor: colors.border },
                ]}
              >
                <Feather name={cat.iconName as any} size={14} color={isSelected ? '#FFFFFF' : cat.color} style={{ marginRight: 6 }} />
                <Text style={[styles.chipText, { color: isSelected ? '#FFFFFF' : colors.text }]}>
                  {cat.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        {filteredEvents.length === 0 ? (
          <View style={styles.emptyBox}>
            <Feather name="calendar" size={40} color="#94A3B8" />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>No Events Found</Text>
            <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
              Tap any day on the calendar grid above or "New Event" to schedule using real OS date/time pickers.
            </Text>
          </View>
        ) : (
          filteredEvents.map((evt) => {
            const meta = getCategoryMeta(evt.category);
            return (
              <View key={evt.id} style={[styles.eventCard, shadows.md, { borderColor: colors.border }]}>
                <View style={styles.cardTop}>
                  <View style={[styles.catBadge, { backgroundColor: `${meta.color}15` }]}>
                    <Feather name={meta.iconName as any} size={16} color={meta.color} style={{ marginRight: 6 }} />
                    <Text style={[styles.catText, { color: meta.color }]}>{meta.label.toUpperCase()}</Text>
                  </View>

                  <View style={styles.cardActions}>
                    {evt.hasNotification && (
                      <View style={[styles.notifBadge, { backgroundColor: '#EFF6FF' }]}>
                        <Feather name="bell" size={12} color="#2563EB" style={{ marginRight: 4 }} />
                        <Text style={{ fontSize: 11, color: '#2563EB', fontWeight: '700' }}>Active Alert</Text>
                      </View>
                    )}
                    <Pressable
                      onPress={() => handleDeleteClick(evt.id, evt.title)}
                      style={styles.deleteBtn}
                      hitSlop={8}
                    >
                      <Feather name="trash-2" size={16} color="#EF4444" />
                    </Pressable>
                  </View>
                </View>

                <Text style={[styles.eventTitle, { color: colors.text, fontSize: typography.sizes.lg, fontWeight: typography.weights.bold }]}>
                  {evt.title}
                </Text>

                {evt.description ? (
                  <Text style={[styles.eventDesc, { color: colors.textSecondary }]}>{evt.description}</Text>
                ) : null}

                <View style={styles.cardBottom}>
                  <Feather name="clock" size={14} color="#64748B" style={{ marginRight: 6 }} />
                  <Text style={styles.dateText}>{formatDate(evt.date)}</Text>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Upgraded Add New Event Modal with Real Native OS Date & Time Picker */}
      <Modal visible={isModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, shadows.lg]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Create Smart Event</Text>
              <Pressable onPress={() => setIsModalVisible(false)} hitSlop={8}>
                <Feather name="x" size={24} color={colors.textSecondary} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
              <Text style={[styles.label, titleError && { color: '#EF4444' }]}>Event Title *</Text>
              <TextInput
                style={[
                  styles.input,
                  { color: colors.text, borderColor: titleError ? '#EF4444' : colors.border },
                  titleError && { borderWidth: 2, backgroundColor: '#FEF2F2' },
                ]}
                placeholder="Type event title..."
                placeholderTextColor="#94A3B8"
                value={title}
                onChangeText={(t) => {
                  setTitle(t);
                  if (t.trim()) setTitleError(false);
                }}
              />

              <Text style={styles.label}>Category</Text>
              <View style={styles.categoryGrid}>
                {EVENT_CATEGORIES.map((cat) => {
                  const isSel = category === cat.id;
                  return (
                    <Pressable
                      key={cat.id}
                      onPress={() => setCategory(cat.id)}
                      style={[
                        styles.catOption,
                        isSel ? { backgroundColor: cat.color, borderColor: cat.color } : { borderColor: colors.border },
                      ]}
                    >
                      <Feather name={cat.iconName as any} size={14} color={isSel ? '#FFFFFF' : cat.color} style={{ marginRight: 6 }} />
                      <Text style={{ color: isSel ? '#FFFFFF' : colors.text, fontWeight: '600', fontSize: 13 }}>{cat.label}</Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Real Native OS Calendar & Time Picker Controls */}
              <Text style={styles.label}>When is this event?</Text>
              <View style={styles.nativePickersRow}>
                <Pressable
                  onPress={() => setShowDatePicker(true)}
                  style={({ pressed }) => [
                    styles.pickerCard,
                    { backgroundColor: pressed ? '#E0E7FF' : '#EEF2FF', borderColor: '#C7D2FE' },
                  ]}
                >
                  <View style={[styles.pickerIconCircle, { backgroundColor: '#4F46E5' }]}>
                    <Feather name="calendar" size={16} color="#FFFFFF" />
                  </View>
                  <Text style={[styles.pickerLabel, { color: '#4338CA' }]}>DATE</Text>
                  <Text style={[styles.pickerValue, { color: '#1E1B4B' }]} numberOfLines={1}>
                    {selectedDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setShowTimePicker(true)}
                  style={({ pressed }) => [
                    styles.pickerCard,
                    { backgroundColor: pressed ? '#DCFCE7' : '#F0FDF4', borderColor: '#BBF7D0' },
                  ]}
                >
                  <View style={[styles.pickerIconCircle, { backgroundColor: '#10B981' }]}>
                    <Feather name="clock" size={16} color="#FFFFFF" />
                  </View>
                  <Text style={[styles.pickerLabel, { color: '#15803D' }]}>TIME</Text>
                  <Text style={[styles.pickerValue, { color: '#052E16' }]} numberOfLines={1}>
                    {selectedDate.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                  </Text>
                </Pressable>
              </View>

              <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 10 }}>
                <Pressable
                  onPress={setTestAlertIn2Mins}
                  style={[styles.testAlertBtn, { backgroundColor: '#FEF3C7', borderColor: '#F59E0B' }]}
                >
                  <Text style={{ color: '#B45309', fontWeight: '700', fontSize: 13 }}>⚡ Set to +2 Mins (Test Alert)</Text>
                </Pressable>
              </View>

              {showDatePicker && (
                <SafeDateTimePicker
                  value={selectedDate}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={onDateChange}
                />
              )}

              {showTimePicker && (
                <SafeDateTimePicker
                  value={selectedDate}
                  mode="time"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={onTimeChange}
                />
              )}

              <Text style={styles.label}>Notes or Description (Optional)</Text>
              <TextInput
                style={[styles.input, styles.textArea, { borderColor: colors.border, color: colors.text }]}
                placeholder="Add special notes, gift idea, meeting link..."
                placeholderTextColor="#94A3B8"
                multiline
                numberOfLines={3}
                value={description}
                onChangeText={setDescription}
              />

              <Pressable
                onPress={() => setHasNotification(!hasNotification)}
                style={[styles.notifToggleRow, { borderColor: colors.border }]}
              >
                <View style={[styles.checkbox, hasNotification && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
                  {hasNotification && <Feather name="check" size={14} color="#FFFFFF" />}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.toggleTitle, { color: colors.text }]}>Scheduled Alert Reminder</Text>
                  <Text style={[styles.toggleSub, { color: colors.textSecondary }]}>Receive a push reminder strictly when the event time arrives.</Text>
                </View>
              </Pressable>
            </ScrollView>

            <View style={styles.modalFooter}>
              <Pressable onPress={() => setIsModalVisible(false)} style={[styles.cancelBtn, { borderColor: colors.border }]}>
                <Text style={{ color: colors.text, fontWeight: '700' }}>Cancel</Text>
              </Pressable>
              <Pressable onPress={handleSaveEvent} style={[styles.saveBtn, { backgroundColor: colors.primary }]}>
                <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 16 }}>Save Event</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Beautiful Small ConfirmModal for Deleting Events */}
      <ConfirmModal
        visible={deleteModalVisible}
        title="Delete Event?"
        message={`Are you sure you want to remove "${eventToDelete?.title || 'this event'}" from your calendar?`}
        confirmText="Delete Event"
        cancelText="Cancel"
        onCancel={() => {
          setDeleteModalVisible(false);
          setEventToDelete(null);
        }}
        onConfirm={confirmDelete}
      />

      {/* Beautiful Custom StatusModal for Event Saved Success */}
      <StatusModal
        visible={successModal.visible}
        title={successModal.title}
        message={successModal.message}
        onClose={() => setSuccessModal({ ...successModal, visible: false })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  actionsWrapper: {
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  addBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 16,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  testBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    backgroundColor: '#FFFFFF',
  },
  testBtnText: {
    fontWeight: '600',
    fontSize: 13,
  },
  filterWrapper: {
    marginBottom: 12,
  },
  filterScroll: {
    paddingHorizontal: 20,
    gap: 10,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  list: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 14,
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    marginTop: 20,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 12,
  },
  emptySub: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: 30,
  },
  eventCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.xl,
    padding: 18,
    borderWidth: 1,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  catBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  catText: {
    fontSize: 11,
    fontWeight: '800',
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  notifBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  deleteBtn: {
    padding: 4,
  },
  eventTitle: {
    marginBottom: 6,
    letterSpacing: -0.3,
  },
  eventDesc: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 14,
  },
  cardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  dateText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '600',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    maxHeight: '92%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
  },
  textArea: {
    height: 70,
    textAlignVertical: 'top',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  catOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  nativePickersRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  pickerCard: {
    flex: 1,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: 'flex-start',
  },
  pickerIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  pickerLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  pickerValue: {
    fontSize: 15,
    fontWeight: '700',
  },
  testAlertBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  notifToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 16,
    marginBottom: 10,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#94A3B8',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  toggleTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  toggleSub: {
    fontSize: 12,
    marginTop: 2,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtn: {
    flex: 2,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subLabel: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 10,
    marginBottom: 6,
  },
  pillScroll: {
    gap: 8,
    paddingBottom: 4,
  },
  quickPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
    backgroundColor: '#FFFFFF',
  },
  quickPillText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
