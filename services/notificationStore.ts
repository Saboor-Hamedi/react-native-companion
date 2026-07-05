export interface AppNotification {
  id: string;
  title: string;
  body: string;
  iconName?: string;
  color?: string;
  timestamp: string;
}

type Listener = (notifs: AppNotification[]) => void;
let notificationsQueue: AppNotification[] = [];
let listeners: Listener[] = [];

export function addNotification(
  title: string,
  body: string,
  iconName = 'bell',
  color = '#2563EB'
) {
  const newNotif: AppNotification = {
    id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    title,
    body,
    iconName,
    color,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };

  // Prepend to queue and keep up to 8 recent notifications
  notificationsQueue = [newNotif, ...notificationsQueue].slice(0, 8);
  listeners.forEach((l) => l(notificationsQueue));

  // Auto-dismiss notification after 7 seconds if still in queue
  setTimeout(() => {
    removeNotification(newNotif.id);
  }, 7000);
}

export function removeNotification(id: string) {
  notificationsQueue = notificationsQueue.filter((n) => n.id !== id);
  listeners.forEach((l) => l(notificationsQueue));
}

export function clearAllNotifications() {
  notificationsQueue = [];
  listeners.forEach((l) => l(notificationsQueue));
}

export function subscribeToNotifications(listener: Listener): () => void {
  listeners.push(listener);
  listener(notificationsQueue);
  return () => {
    listeners = listeners.filter((l) => l !== listener);
  };
}
