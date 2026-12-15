// Local notifications only: no server, no push token, works in Expo Go.
// Later, the backend can send real pushes through Expo's push service with the same payload shape.
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { Platform } from 'react-native';
import { set, showToast, type State } from './data/store';

export type Case = { key: string; label: string; toggle: keyof State['toggles']; title: string; body: string; go: string; icon: 'list' | 'invite' | 'wallet' | 'rain' | 'bell' };

export const CASES: Case[] = [
  { key: 'reminder', label: 'Trip reminder', toggle: 'reminders', title: 'Charleston in 3 days', body: 'Your packing list is 18 of 32 packed.', go: '/packing', icon: 'bell' },
  { key: 'rain', label: 'Rain alert', toggle: 'weather', title: 'Rain likely Saturday', body: 'Charleston, Sat Nov 27: 70% chance. Indoor stops are already in your plan.', go: '/weather', icon: 'rain' },
  { key: 'budget', label: 'Budget at 80%', toggle: 'budget', title: 'Budget at 80%', body: 'Charleston: $2,400 of $3,000 spent.', go: '/budget', icon: 'wallet' },
  { key: 'invite', label: 'Trip invitation', toggle: 'invites', title: 'Priya Shah invited you', body: 'Lisbon, Mar 18–26, 2028, as Editor.', go: '/notifications', icon: 'invite' },
  { key: 'itinerary', label: 'Itinerary ready', toggle: 'itinerary', title: 'Itinerary ready', body: 'Charleston: 4 days, 11 activities.', go: '/itinerary', icon: 'list' },
];

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldPlaySound: false, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }),
});

export const askPermission = async () => {
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('default', { name: 'TripSmart', importance: Notifications.AndroidImportance.DEFAULT });
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
};

// Schedules the notification a few seconds out so you can lock the phone or leave the app first.
export const sendTest = async (c: Case, enabled: boolean, seconds = 5) => {
  if (!enabled) return showToast(`${c.label} is turned off in Settings`);
  if (!(await askPermission())) return showToast('Notifications are off. Turn them on in your phone settings.');
  await Notifications.scheduleNotificationAsync({
    content: { title: c.title, body: c.body, data: { go: c.go } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds, channelId: 'default' },
  });
  set((x) => ({ notices: [{ id: `n${Date.now()}`, title: c.title, time: 'Just now', body: c.body, today: true, unread: true, icon: c.icon, go: c.go }, ...x.notices] }));
  showToast(`Sending in ${seconds} seconds. You can leave the app.`);
};

// Opens the right screen when a notification is tapped.
export const handleTap = (r: Notifications.NotificationResponse) => {
  const go = r.notification.request.content.data?.go;
  if (typeof go === 'string') router.push(go as never);
};
