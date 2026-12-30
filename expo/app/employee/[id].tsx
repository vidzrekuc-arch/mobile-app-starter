import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";

import { Toggle } from "@/components/native";
import { Btn, Failed, Field, Line, ListSkeleton, Row, Section, Sheet, useScreenPadding } from "@/components/shop/ui";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { getEmployee, resetEmployeePassword, updateEmployee, type UpdateEmployeeInput } from "@/lib/api.gen";
import { useShopSession } from "@/lib/session";
import { dateTime, errorText, label, money } from "@/lib/shop";
import { useLoad } from "@/lib/useLoad";

export default function EmployeeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { me } = useShopSession();
  const pad = useScreenPadding();
  const toast = useToast();
  const data = useLoad(() => getEmployee({ id }), [id]);
  const [sheet, setSheet] = useState<"edit" | "password" | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (data.loading) return <View className="flex-1 bg-background pt-item">{<ListSkeleton />}</View>;
  if (!data.data) return <View className="flex-1 justify-center bg-background">{<Failed message={data.error ?? "This employee could not be opened."} onRetry={() => void data.reload()} />}</View>;
  const { employee: e, logins, activity, salesCount, salesTotal } = data.data;
  const self = e.id === me?.userId;
  const owner = e.role === "admin";

  // Switches apply at once and roll back if the shop's records refuse the change.
  const toggle = async (patch: Omit<UpdateEmployeeInput, "id">) => {
    const before = data.data;
    if (before) data.set({ ...before, employee: { ...before.employee, ...patch } });
    try {
      await updateEmployee({ id, ...patch });
    } catch (err) {
      if (before) data.set(before);
      toast.show({ message: errorText(err) });
    }
  };

  const submit = async () => {
    setError(null);
    setBusy(true);
    try {
      if (sheet === "edit") {
        if (!name.trim()) return setError("Enter the name.");
        await updateEmployee({ id, fullName: name.trim(), phone: phone.trim() });
        toast.show({ message: "Details saved" });
      } else {
        if (password.length < 8) return setError("The password needs at least 8 characters.");
        await resetEmployeePassword({ id, password });
        setPassword("");
        toast.show({ message: "Password changed. They must confirm they are at the shop again." });
      }
      setSheet(null);
      void data.reload();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={pad} refreshControl={<RefreshControl refreshing={data.refreshing} onRefresh={() => void data.refresh()} />}>
      <View className="mb-group px-margin">
        <Text className="text-[28px] font-bold leading-[34px] text-foreground">{e.fullName || "Employee"}</Text>
        <Text className="text-[15px] text-muted-foreground">
          {label(e.role)} · {e.email}
          {e.phone ? ` · ${e.phone}` : ""}
        </Text>
      </View>
      <View className="mb-group px-margin">
        <Line label="Sales made" value={String(salesCount)} />
        <Line label="Sales value" value={money(salesTotal)} strong />
      </View>
      {owner ? null : (
        <Section title="Access">
          <View className="px-inset py-stack">
            <Toggle label="Account active" detail="Switch off to stop them signing in." value={e.active} onChange={(active) => void toggle({ active })} disabled={self} />
            <View className="my-stack h-hairline bg-border" />
            <Toggle label="Can process returns" detail="You still approve every refund." value={e.canProcessReturns} onChange={(canProcessReturns) => void toggle({ canProcessReturns })} />
            <View className="my-stack h-hairline bg-border" />
            <Toggle label="Can give discounts" value={e.canGiveDiscounts} onChange={(canGiveDiscounts) => void toggle({ canGiveDiscounts })} />
          </View>
        </Section>
      )}
      <View className="mb-group gap-stack px-inset">
        <Btn label="Edit details" kind="tinted" icon="pencil" onPress={() => (setName(e.fullName), setPhone(e.phone ?? ""), setError(null), setSheet("edit"))} />
        {self ? null : <Btn label="Set a new password" kind="tinted" icon="key" onPress={() => (setError(null), setSheet("password"))} />}
        <Btn label="See their activity log" kind="plain" onPress={() => router.push({ pathname: "/activity", params: { userId: id } })} />
      </View>
      {owner ? null : (
        <Section title="Shop check-ins">
          {logins.length === 0 ? (
            <Text className="p-inset text-[15px] text-muted-foreground">They have not started work on this app yet.</Text>
          ) : (
            logins.map((l, i) => (
              <Row key={l.id} title={l.success ? "Confirmed at the shop" : "Refused"} subtitle={l.success ? `By ${label(l.method).toLowerCase()}` : (l.reason ?? undefined)} code={dateTime(l.createdAt)} right={l.success ? undefined : "Refused"} rightTone="destructive" last={i === logins.length - 1} />
            ))
          )}
        </Section>
      )}
      <Section title="Recent activity">
        {activity.length === 0 ? (
          <Text className="p-inset text-[15px] text-muted-foreground">Nothing recorded yet.</Text>
        ) : (
          activity.slice(0, 15).map((a, i) => <Row key={a.id} title={label(a.action)} subtitle={label(a.entity)} code={dateTime(a.createdAt)} last={i === Math.min(activity.length, 15) - 1} />)
        )}
      </Section>
      <Sheet visible={sheet !== null} title={sheet === "edit" ? "Edit details" : "New password"} onClose={() => setSheet(null)} onSubmit={() => void submit()} busy={busy} error={error}>
        {sheet === "edit" ? (
          <>
            <Field label="Full name" value={name} onChangeText={setName} autoCapitalize="words" />
            <Field label="Phone number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          </>
        ) : (
          <Field label="New password" value={password} onChangeText={setPassword} autoCapitalize="none" autoCorrect={false} hint="At least 8 characters. Give it to them in person." />
        )}
      </Sheet>
    </ScrollView>
  );
}
