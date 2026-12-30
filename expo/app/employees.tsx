import { router } from "expo-router";
import { useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";

import { Toggle } from "@/components/native";
import { Btn, Empty, Failed, Field, ListSkeleton, Row, Section, Sheet, useScreenPadding } from "@/components/shop/ui";
import { Text } from "@/components/ui/Text";
import { createEmployee, listEmployees } from "@/lib/api.gen";
import { errorText, label } from "@/lib/shop";
import { useLoad } from "@/lib/useLoad";

export default function EmployeesScreen() {
  const pad = useScreenPadding();
  const list = useLoad(() => listEmployees(), []);
  const [adding, setAdding] = useState(false);
  const [f, setF] = useState({ fullName: "", email: "", phone: "", password: "", canProcessReturns: false, canGiveDiscounts: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rows = list.data?.employees ?? [];

  const save = async () => {
    setError(null);
    if (!f.fullName.trim()) return setError("Enter the employee's name.");
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) return setError("Enter the employee's email address.");
    if (f.password.length < 8) return setError("The password needs at least 8 characters.");
    setBusy(true);
    try {
      await createEmployee({ ...f, fullName: f.fullName.trim(), email: f.email.trim().toLowerCase(), phone: f.phone.trim() });
      setAdding(false);
      setF({ fullName: "", email: "", phone: "", password: "", canProcessReturns: false, canGiveDiscounts: false });
      void list.reload();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={pad} refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={() => void list.refresh()} />}>
      <View className="mb-item px-inset">
        <Btn label="Add an employee" icon="person.badge.plus" onPress={() => (setError(null), setAdding(true))} />
      </View>
      {list.loading ? (
        <ListSkeleton />
      ) : !list.data ? (
        <Failed message={list.error ?? "Employees could not be loaded."} onRetry={() => void list.reload()} />
      ) : rows.length === 0 ? (
        <Empty title="No employees yet" />
      ) : (
        <Section>
          {rows.map((e, i) => (
            <Row
              key={e.id}
              title={e.fullName || e.email || "Employee"}
              subtitle={`${label(e.role)}${e.email ? ` · ${e.email}` : ""}`}
              right={e.active ? undefined : "Switched off"}
              rightTone="destructive"
              onPress={() => router.push({ pathname: "/employee/[id]", params: { id: e.id } })}
              chevron
              last={i === rows.length - 1}
            />
          ))}
        </Section>
      )}
      <Sheet visible={adding} title="New employee" onClose={() => setAdding(false)} onSubmit={() => void save()} submitLabel="Add" busy={busy} error={error}>
        <Field label="Full name" value={f.fullName} onChangeText={(fullName) => setF({ ...f, fullName })} autoCapitalize="words" />
        <Field label="Email (they sign in with it)" value={f.email} onChangeText={(email) => setF({ ...f, email })} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
        <Field label="Phone number" value={f.phone} onChangeText={(phone) => setF({ ...f, phone })} keyboardType="phone-pad" placeholder="Optional" />
        <Field label="First password" value={f.password} onChangeText={(password) => setF({ ...f, password })} autoCapitalize="none" autoCorrect={false} hint="At least 8 characters. Give it to them in person." />
        <View className="rounded-card bg-card px-inset py-stack">
          <Toggle label="Can process returns" detail="You still approve every refund." value={f.canProcessReturns} onChange={(canProcessReturns) => setF({ ...f, canProcessReturns })} />
          <View className="my-stack h-hairline bg-border" />
          <Toggle label="Can give discounts" value={f.canGiveDiscounts} onChange={(canGiveDiscounts) => setF({ ...f, canGiveDiscounts })} />
        </View>
        <Text className="mt-item text-[13px] text-muted-foreground">Staff can sell, check stock and see their own sales, and only while they are at the shop. They never see costs, profits or reports.</Text>
      </Sheet>
    </ScrollView>
  );
}
