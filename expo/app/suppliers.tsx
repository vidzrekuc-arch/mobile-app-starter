import { router } from "expo-router";
import { useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";

import { Btn, Confirm, Empty, Failed, Field, ListSkeleton, Row, Section, Sheet, useScreenPadding } from "@/components/shop/ui";
import { useToast } from "@/components/ui/Toast";
import { createSupplier, deleteSupplier, listSuppliers, type ListSuppliersOutput, updateSupplier } from "@/lib/api.gen";
import { errorText, money } from "@/lib/shop";
import { useLoad } from "@/lib/useLoad";

type Supplier = ListSuppliersOutput["suppliers"][number];
const blank = { name: "", contactPerson: "", phone: "", email: "", address: "" };

export default function SuppliersScreen() {
  const pad = useScreenPadding();
  const toast = useToast();
  const list = useLoad(() => listSuppliers(), []);
  const [editing, setEditing] = useState<Supplier | "new" | null>(null);
  const [f, setF] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);
  const rows = list.data?.suppliers ?? [];

  const open = (s: Supplier | "new") => {
    setError(null);
    setF(s === "new" ? blank : { name: s.name, contactPerson: s.contactPerson, phone: s.phone, email: s.email, address: s.address });
    setEditing(s);
  };
  const save = async () => {
    setError(null);
    if (!f.name.trim()) return setError("Enter the supplier's name.");
    setBusy(true);
    try {
      if (editing === "new") await createSupplier(f);
      else if (editing) await updateSupplier({ id: editing.id, ...f });
      setEditing(null);
      void list.reload();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    if (!editing || editing === "new") return;
    setBusy(true);
    try {
      await deleteSupplier({ id: editing.id });
      toast.show({ message: "Supplier removed" });
      setEditing(null);
      void list.reload();
    } catch (e) {
      toast.show({ message: errorText(e) });
    } finally {
      setBusy(false);
      setRemoving(false);
    }
  };

  return (
    <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={pad} refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={() => void list.refresh()} />}>
      <View className="mb-item px-inset">
        <Btn label="New supplier" icon="plus" onPress={() => open("new")} />
      </View>
      {list.loading ? (
        <ListSkeleton />
      ) : !list.data ? (
        <Failed message={list.error ?? "Suppliers could not be loaded."} onRetry={() => void list.reload()} />
      ) : rows.length === 0 ? (
        <Empty title="No suppliers yet" detail="Add the people you buy stock from, then choose them when you receive stock." />
      ) : (
        <Section>
          {rows.map((s, i) => (
            <Row
              key={s.id}
              title={s.name}
              subtitle={[s.contactPerson, s.phone].filter(Boolean).join(" · ") || undefined}
              code={`${s.products} product${s.products === 1 ? "" : "s"} supplied · bought ${money(s.purchasesTotal)}`}
              right={s.balance > 0 ? money(s.balance) : undefined}
              rightDetail={s.balance > 0 ? "you owe" : undefined}
              rightTone="warning"
              onPress={() => open(s)}
              chevron
              last={i === rows.length - 1}
            />
          ))}
        </Section>
      )}
      <Sheet visible={editing !== null} title={editing === "new" ? "New supplier" : "Supplier"} onClose={() => setEditing(null)} onSubmit={() => void save()} busy={busy} error={error}>
        <Field label="Supplier name" value={f.name} onChangeText={(name) => setF({ ...f, name })} autoCapitalize="words" />
        <Field label="Contact person" value={f.contactPerson} onChangeText={(contactPerson) => setF({ ...f, contactPerson })} autoCapitalize="words" />
        <Field label="Phone number" value={f.phone} onChangeText={(phone) => setF({ ...f, phone })} keyboardType="phone-pad" />
        <Field label="Email" value={f.email} onChangeText={(email) => setF({ ...f, email })} keyboardType="email-address" autoCapitalize="none" />
        <Field label="Business address" value={f.address} onChangeText={(address) => setF({ ...f, address })} multiline />
        {editing && editing !== "new" ? (
          <View className="gap-stack">
            <Btn label="See purchases from this supplier" kind="tinted" onPress={() => (setEditing(null), router.push({ pathname: "/purchases", params: { supplierId: editing.id } }))} />
            <Btn label="Remove supplier" kind="destructive" onPress={() => setRemoving(true)} />
          </View>
        ) : null}
        <Confirm visible={removing} title="Remove this supplier?" message="Past purchases stay in your records without the supplier's name." confirmLabel="Remove" destructive busy={busy} onConfirm={() => void remove()} onCancel={() => setRemoving(false)} />
      </Sheet>
    </ScrollView>
  );
}
