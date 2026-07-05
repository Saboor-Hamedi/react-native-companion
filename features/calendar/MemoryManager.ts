import { loadItem, saveItem, STORAGE_KEYS } from '@/services/storage';
import { scheduleEventNotification } from '@/services/notifications';

export type EventCategory = 'birthday' | 'meeting' | 'trip' | 'anniversary' | 'reminder';

export interface CalendarEvent {
  id: string;
  title: string;
  category: EventCategory;
  date: string;
  description?: string;
  hasNotification: boolean;
  notificationId?: string;
}

export const EVENT_CATEGORIES: { id: EventCategory; label: string; iconName: string; color: string }[] = [
  { id: 'birthday', label: 'Birthday', iconName: 'gift', color: '#EC4899' },
  { id: 'meeting', label: 'Meeting', iconName: 'briefcase', color: '#0D9488' },
  { id: 'trip', label: 'Trip', iconName: 'map-pin', color: '#3B82F6' },
  { id: 'anniversary', label: 'Anniversary', iconName: 'heart', color: '#E11D48' },
  { id: 'reminder', label: 'Reminder', iconName: 'bell', color: '#8B5CF6' },
];

export const DEFAULT_EVENTS: CalendarEvent[] = [
  {
    id: 'def-1',
    title: 'Team Strategy Meeting @ 2 PM',
    category: 'meeting',
    date: new Date(Date.now() + 86400000).toISOString(), // tomorrow
    description: 'Quarterly planning and review with design team.',
    hasNotification: true,
  },
  {
    id: 'def-2',
    title: 'Mom is Birthday 🎁',
    category: 'birthday',
    date: new Date(Date.now() + 3 * 86400000).toISOString(), // 3 days from now
    description: 'Send flowers and call in the morning.',
    hasNotification: true,
  },
  {
    id: 'def-3',
    title: '3 years ago: Paris Vacation',
    category: 'trip',
    date: new Date(Date.now() - 3 * 365 * 86400000).toISOString(), // 3 years ago
    description: 'Unforgettable memories at the Eiffel Tower and Louvre.',
    hasNotification: false,
  },
];

export async function loadEvents(): Promise<CalendarEvent[]> {
  const events = await loadItem<CalendarEvent[]>(STORAGE_KEYS.EVENTS, []);
  if (events.length === 0) {
    await saveItem(STORAGE_KEYS.EVENTS, DEFAULT_EVENTS);
    return DEFAULT_EVENTS;
  }
  return events;
}

export async function saveEvent(newProps: Omit<CalendarEvent, 'id' | 'notificationId'>): Promise<CalendarEvent> {
  const events = await loadEvents();
  const id = `evt-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  let notificationId: string | undefined;

  if (newProps.hasNotification) {
    const dateObj = new Date(newProps.date);
    const notifId = await scheduleEventNotification(
      `Reminder: ${newProps.title}`,
      `Upcoming ${newProps.category.toUpperCase()} event on your companion calendar.`,
      dateObj
    );
    if (notifId) notificationId = notifId;
  }

  const newEvent: CalendarEvent = {
    ...newProps,
    id,
    notificationId,
  };

  const updated = [newEvent, ...events];
  await saveItem(STORAGE_KEYS.EVENTS, updated);
  return newEvent;
}

export async function deleteEvent(id: string): Promise<CalendarEvent[]> {
  const events = await loadEvents();
  const updated = events.filter((evt) => evt.id !== id);
  await saveItem(STORAGE_KEYS.EVENTS, updated);
  return updated;
}

export function getNextMeetingOrTrip(events: CalendarEvent[]): CalendarEvent | undefined {
  const now = new Date().getTime();
  const future = events
    .filter((e) => (e.category === 'meeting' || e.category === 'trip') && new Date(e.date).getTime() >= now - 3600000)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  return future[0] || events.find((e) => e.category === 'meeting' || e.category === 'trip');
}

export function getMemoryOrBirthday(events: CalendarEvent[]): CalendarEvent | undefined {
  const now = new Date().getTime();
  const pastOrBirthday = events.find((e) => e.category === 'birthday' || new Date(e.date).getTime() < now - 86400000);
  return pastOrBirthday || events[events.length - 1];
}
