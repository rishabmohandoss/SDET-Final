import { Tabs } from 'expo-router';
import { Briefcase, CalendarSearch, Compass, House, User } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../../theme';
import { tap } from '../../ui';

const TABS = [
  { name: 'home', title: 'Home', icon: House }, { name: 'plan', title: 'Plan', icon: CalendarSearch }, { name: 'trips', title: 'Trips', icon: Briefcase },
  { name: 'explore', title: 'Explore', icon: Compass }, { name: 'profile', title: 'Profile', icon: User },
];

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={({ state, navigateToTab }) => (
      <View style={{ flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.96)', borderTopWidth: 0.5, borderTopColor: C.hairline, paddingBottom: Math.max(insets.bottom - 8, 8) }}>
        {state.routes.map((route, i) => {
          const tab = TABS.find((t) => t.name === route.name);
          if (!tab) return null;
          const on = state.index === i;
          const Icon = tab.icon;
          return (
            <Pressable key={route.key} accessibilityRole="tab" accessibilityLabel={tab.title} onPress={() => { tap(); navigateToTab(route.key); }} style={{ flex: 1, alignItems: 'center', gap: 3, minHeight: 48 }}>
              <View style={{ width: 20, height: 2, backgroundColor: on ? C.gold : 'transparent', marginBottom: 5 }} />
              <Icon size={22} color={on ? C.ink : C.secondary} strokeWidth={on ? 1.8 : 1.5} />
              <Text style={{ fontSize: 11, fontWeight: on ? '600' : '400', color: on ? C.ink : C.secondary }}>{tab.title}</Text>
            </Pressable>
          );
        })}
      </View>
    )}>
      {TABS.map((t) => <Tabs.Screen key={t.name} name={t.name} options={{ title: t.title }} />)}
    </Tabs>
  );
}
