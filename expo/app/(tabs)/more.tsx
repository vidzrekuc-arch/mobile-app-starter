import { type Href, router } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";

import { Confirm, Row, Section, Title, useTabPadding } from "@/components/shop/ui";
import { Text } from "@/components/ui/Text";
import { useShopSession } from "@/lib/session";
import { dateTime } from "@/lib/shop";

interface Item {
  icon: string;
  title: string;
  href: Href;
  detail?: string;
}

export default function MoreScreen() {
  const { me, isAdmin, signOut } = useShopSession();
  const pad = useTabPadding();
  const [leaving, setLeaving] = useState(false);
  const group = (title: string, items: Item[]) => (
    <Section title={title}>
      {items.map((item, i) => (
        <Row key={item.title} icon={item.icon} title={item.title} right={item.detail} rightTone="destructive" onPress={() => router.push(item.href)} chevron last={i === items.length - 1} />
      ))}
    </Section>
  );
  const unread = me?.unreadNotifications ?? 0;
  return (
    <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={pad}>
      <Title>More</Title>
      <View className="mb-group px-margin">
        <Text className="text-[22px] font-bold text-foreground">{me?.fullName || me?.email}</Text>
        <Text className="text-[15px] text-muted-foreground">
          {isAdmin ? "Shop owner" : "Staff"} · {me?.email}
        </Text>
        {!isAdmin && me?.accessExpiresAt ? <Text className="text-[13px] text-muted-foreground">Confirmed at the shop until {dateTime(me.accessExpiresAt)}</Text> : null}
      </View>
      {isAdmin ? (
        <>
          {group("Shop", [
            { icon: "bell", title: "Notifications", href: "/notifications", detail: unread ? String(unread) : undefined },
            { icon: "person.2", title: "Customers", href: "/customers" },
            { icon: "arrow.uturn.left", title: "Returns and refunds", href: "/returns" },
            { icon: "chart.bar", title: "Reports", href: "/reports" },
          ])}
          {group("Buying", [
            { icon: "storefront", title: "Suppliers", href: "/suppliers" },
            { icon: "tray.and.arrow.down", title: "Purchases", href: "/purchases" },
            { icon: "banknote", title: "Expenses", href: "/expenses" },
          ])}
          {group("Team and security", [
            { icon: "person.badge.plus", title: "Employees", href: "/employees" },
            { icon: "mappin.and.ellipse", title: "Shop location and staff access", href: "/location" },
            { icon: "clock.arrow.circlepath", title: "Activity log", href: "/activity" },
            { icon: "gearshape", title: "Settings", href: "/settings" },
          ])}
        </>
      ) : (
        group("Shop", [
          { icon: "person.2", title: "Customers", href: "/customers" },
          ...(me?.canProcessReturns ? [{ icon: "arrow.uturn.left", title: "Returns and refunds", href: "/returns" as Href }] : []),
          { icon: "gearshape", title: "My account", href: "/settings" },
        ])
      )}
      <Section>
        <Row icon="hand.raised" title="Privacy policy" onPress={() => router.push("/privacy")} chevron />
        <Row icon="rectangle.portrait.and.arrow.right" title="Log out" destructive onPress={() => setLeaving(true)} last />
      </Section>
      <Confirm visible={leaving} title="Log out?" message="You will need your email and password to sign in again." confirmLabel="Log out" destructive onConfirm={() => void signOut()} onCancel={() => setLeaving(false)} />
    </ScrollView>
  );
}
