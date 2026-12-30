import { Tabs } from "expo-router/js-tabs";
import { SymbolView } from "expo-symbols";

import { FloatingTabBar } from "@/components/floating-tab-bar";
import { useShopSession } from "@/lib/session";
import { accent, TABS } from "@/lib/tabs";
import { useAppColorScheme } from "@/lib/theme";

export default function TabsLayout() {
  const scheme = useAppColorScheme();
  const { isAdmin, me } = useShopSession();
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: accent[scheme] }} tabBar={(props) => <FloatingTabBar {...props} />}>
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            href: !isAdmin && tab.adminOnly ? null : undefined,
            tabBarBadge: tab.name === "more" && isAdmin && (me?.unreadNotifications ?? 0) > 0 ? me?.unreadNotifications : undefined,
            tabBarIcon: ({ color, size }) => <SymbolView name={{ web: tab.md as never }} tintColor={color} size={size} />,
          }}
        />
      ))}
    </Tabs>
  );
}
