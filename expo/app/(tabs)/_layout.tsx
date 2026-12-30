import { NativeTabs } from "expo-router/native-tabs";

import { usePlatformTabsOptions } from "@/components/native";
import { useShopSession } from "@/lib/session";
import { accent, accentTint, TABS } from "@/lib/tabs";
import { useAppColorScheme } from "@/lib/theme";

export default function TabsLayout() {
  const tabs = usePlatformTabsOptions();
  const scheme = useAppColorScheme();
  const { isAdmin, me } = useShopSession();
  return (
    <NativeTabs {...tabs} tintColor={accent[scheme]} indicatorColor={accentTint[scheme]} labelVisibilityMode="labeled">
      {TABS.filter((tab) => isAdmin || !tab.adminOnly).map((tab) => (
        <NativeTabs.Trigger key={tab.name} name={tab.name}>
          <NativeTabs.Trigger.Icon sf={tab.sf as never} md={tab.md as never} />
          <NativeTabs.Trigger.Label>{tab.title}</NativeTabs.Trigger.Label>
          {tab.name === "more" && isAdmin && (me?.unreadNotifications ?? 0) > 0 ? <NativeTabs.Trigger.Badge>{String(me?.unreadNotifications)}</NativeTabs.Trigger.Badge> : null}
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
