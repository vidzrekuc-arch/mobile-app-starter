import { router } from "expo-router";
import { useEffect } from "react";
import { RefreshControl, ScrollView } from "react-native";

import { Empty, Failed, ListSkeleton, Row, Section, useScreenPadding } from "@/components/shop/ui";
import { listNotifications, markNotificationsRead } from "@/lib/api.gen";
import { useShopSession } from "@/lib/session";
import { dateTime } from "@/lib/shop";
import { useLoad } from "@/lib/useLoad";

const ICONS: Record<string, string> = {
  low_stock: "exclamationmark.triangle",
  out_of_stock: "exclamationmark.triangle",
  stock_received: "tray.and.arrow.down",
  refund_requested: "arrow.uturn.left",
  sale_cancelled: "xmark.circle",
  staff_action: "person",
  balance: "banknote",
};

export default function NotificationsScreen() {
  const pad = useScreenPadding();
  const { refresh } = useShopSession();
  const list = useLoad(() => listNotifications(), []);
  const rows = list.data?.notifications ?? [];
  const loaded = list.data !== undefined;

  // Opening the list is reading it: the badge clears, and this visit still shows what was new.
  useEffect(() => {
    if (loaded) void markNotificationsRead().then(refresh).catch(() => {});
  }, [loaded, refresh]);

  const open = (entity: string | null, id: string | null) => {
    if (!id) return;
    if (entity === "product") router.push({ pathname: "/product/[id]", params: { id } });
    else if (entity === "sale") router.push({ pathname: "/sale/[id]", params: { id } });
    else if (entity === "refund") router.push("/returns");
    else if (entity === "receipt") router.push("/purchases");
  };

  return (
    <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={pad} refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={() => void list.refresh()} />}>
      {list.loading ? (
        <ListSkeleton />
      ) : !list.data ? (
        <Failed message={list.error ?? "Notifications could not be loaded."} onRetry={() => void list.reload()} />
      ) : rows.length === 0 ? (
        <Empty title="Nothing to report" detail="Low stock, refund requests, cancelled sales and balances owed show up here." />
      ) : (
        <Section>
          {rows.map((n, i) => (
            <Row key={n.id} icon={ICONS[n.type] ?? "bell"} title={n.title} subtitle={n.body} code={dateTime(n.createdAt)} right={n.read ? undefined : "New"} rightTone="destructive" onPress={n.entityId ? () => open(n.entity, n.entityId) : undefined} chevron={Boolean(n.entityId)} last={i === rows.length - 1} />
          ))}
        </Section>
      )}
    </ScrollView>
  );
}
