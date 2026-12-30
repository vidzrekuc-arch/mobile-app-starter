import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";

import { Btn, Failed, Field, Line, ListSkeleton, Row, Section, Sheet, useScreenPadding } from "@/components/shop/ui";
import { Text } from "@/components/ui/Text";
import { getCustomer, updateCustomer } from "@/lib/api.gen";
import { useShopSession } from "@/lib/session";
import { dateOnly, dateTime, errorText, label, money, warranty } from "@/lib/shop";
import { useLoad } from "@/lib/useLoad";

export default function CustomerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isAdmin } = useShopSession();
  const pad = useScreenPadding();
  const data = useLoad(() => getCustomer({ id }), [id]);
  const [editing, setEditing] = useState(false);
  const [f, setF] = useState({ fullName: "", phone: "", email: "", address: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (data.loading) return <View className="flex-1 bg-background pt-item">{<ListSkeleton />}</View>;
  if (!data.data) return <View className="flex-1 justify-center bg-background">{<Failed message={data.error ?? "This customer could not be opened."} onRetry={() => void data.reload()} />}</View>;
  const c = data.data;
  const live = c.sales.filter((s) => s.status !== "cancelled");
  const spent = live.reduce((t, s) => t + s.total, 0);
  const owing = live.reduce((t, s) => t + s.balance, 0);
  const now = Date.now();

  const save = async () => {
    setError(null);
    if (!f.fullName.trim() || f.phone.replace(/\D/g, "").length < 9) return setError("Enter the name and phone number.");
    setBusy(true);
    try {
      await updateCustomer({ id, fullName: f.fullName.trim(), phone: f.phone.trim(), email: f.email.trim(), address: f.address.trim() });
      setEditing(false);
      void data.reload();
    } catch (e) {
      setError(errorText(e) === "Already exists" ? "Another customer already has that phone number." : errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={pad} refreshControl={<RefreshControl refreshing={data.refreshing} onRefresh={() => void data.refresh()} />}>
      <View className="mb-group px-margin">
        <Text className="text-[28px] font-bold leading-[34px] text-foreground">{c.fullName}</Text>
        <Text className="text-[17px] text-muted-foreground">{c.phone}</Text>
        {c.email ? <Text className="text-[15px] text-muted-foreground">{c.email}</Text> : null}
        {c.address ? <Text className="text-[15px] text-muted-foreground">{c.address}</Text> : null}
        <Text className="text-[13px] text-muted-foreground">Customer since {dateOnly(c.createdAt)}</Text>
      </View>
      <View className="mb-group px-margin">
        {isAdmin ? <Line label="Total spent" value={money(spent)} strong /> : null}
        <Line label="Balance owed" value={money(owing)} tone={owing > 0 ? "warning" : "default"} strong={owing > 0} />
        <Line label={isAdmin ? "Purchases" : "Purchases you served"} value={String(live.length)} />
      </View>
      <View className="mb-group px-inset">
        <Btn label="Edit details" kind="tinted" icon="pencil" onPress={() => (setF({ fullName: c.fullName, phone: c.phone, email: c.email, address: c.address }), setEditing(true))} />
      </View>
      <Section title="Receipts">
        {c.sales.length === 0 ? (
          <Text className="p-inset text-[15px] text-muted-foreground">No purchases to show yet.</Text>
        ) : (
          c.sales.map((s, i) => (
            <Row
              key={s.id}
              title={dateTime(s.createdAt)}
              code={s.receiptNo}
              right={money(s.total)}
              rightDetail={s.status !== "completed" ? label(s.status) : s.balance > 0 ? `${money(s.balance)} owing` : undefined}
              onPress={() => router.push({ pathname: "/sale/[id]", params: { id: s.id } })}
              chevron
              last={i === c.sales.length - 1}
            />
          ))
        )}
      </Section>
      {c.purchases.length > 0 ? (
        <Section title="Products and warranty">
          {c.purchases.map((p, i) => {
            const ends = new Date(p.soldAt).getTime() + p.warrantyDays * 86_400_000;
            return (
              <Row
                key={p.id}
                title={`${p.quantity} × ${p.productName}`}
                subtitle={p.warrantyDays ? (ends > now ? `${warranty(p.warrantyDays)}, until ${dateOnly(new Date(ends).toISOString())}` : `Warranty ended ${dateOnly(new Date(ends).toISOString())}`) : "No warranty"}
                code={p.imei ? `IMEI/Serial ${p.imei}` : p.receiptNo}
                last={i === c.purchases.length - 1}
              />
            );
          })}
        </Section>
      ) : null}
      <Sheet visible={editing} title="Edit customer" onClose={() => setEditing(false)} onSubmit={() => void save()} busy={busy} error={error}>
        <Field label="Full name" value={f.fullName} onChangeText={(fullName) => setF({ ...f, fullName })} autoCapitalize="words" />
        <Field label="Phone number" value={f.phone} onChangeText={(phone) => setF({ ...f, phone })} keyboardType="phone-pad" />
        <Field label="Email" value={f.email} onChangeText={(email) => setF({ ...f, email })} keyboardType="email-address" autoCapitalize="none" placeholder="Optional" />
        <Field label="Location or address" value={f.address} onChangeText={(address) => setF({ ...f, address })} placeholder="Optional" />
      </Sheet>
    </ScrollView>
  );
}
