import { router } from "expo-router";
import { useEffect, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, RefreshControl, View } from "react-native";

import { Btn, Empty, Failed, Field, ListSkeleton, Row, SearchField, Sheet, useScreenPadding } from "@/components/shop/ui";
import { createCustomer, listCustomers } from "@/lib/api.gen";
import { useShopSession } from "@/lib/session";
import { errorText, money } from "@/lib/shop";
import { useLoad } from "@/lib/useLoad";
import { cn } from "@/lib/utils";

export default function CustomersScreen() {
  const { isAdmin } = useShopSession();
  const pad = useScreenPadding();
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setSearch(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);
  const list = useLoad(() => listCustomers({ q: search || undefined }), [search]);
  const rows = list.data?.customers ?? [];

  const add = async () => {
    setError(null);
    if (!name.trim()) return setError("Enter the customer's name.");
    if (phone.replace(/\D/g, "").length < 9) return setError("Enter the customer's phone number.");
    setBusy(true);
    try {
      await createCustomer({ fullName: name.trim(), phone: phone.trim(), email: email.trim(), address: address.trim() });
      setAdding(false);
      setName("");
      setPhone("");
      setEmail("");
      setAddress("");
      void list.reload();
    } catch (e) {
      setError(errorText(e) === "Already exists" ? "A customer with that phone number is already saved." : errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <FlatList
        className="flex-1 bg-background"
        data={rows}
        keyExtractor={(c) => c.id}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={pad}
        refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={() => void list.refresh()} />}
        ListHeaderComponent={
          <View>
            <SearchField value={q} onChangeText={setQ} placeholder="Name or phone number" />
            <View className="mb-item px-inset">
              <Btn label="New customer" kind="tinted" icon="plus" onPress={() => setAdding(true)} />
            </View>
            {list.loading ? <ListSkeleton /> : list.error && !list.data ? <Failed message={list.error} onRetry={() => void list.reload()} /> : null}
          </View>
        }
        ListEmptyComponent={list.loading || list.error ? undefined : <Empty title={search ? "No customer matches" : "No customers yet"} detail="Customers are saved when you add them to a sale." />}
        renderItem={({ item, index }) => (
          <View className={cn("mx-inset overflow-hidden bg-card", index === 0 && "rounded-t-card", index === rows.length - 1 && "rounded-b-card")}>
            <Row
              title={item.fullName}
              subtitle={item.phone}
              right={item.balance > 0 ? money(item.balance) : isAdmin && item.totalSpent !== null ? money(item.totalSpent) : undefined}
              rightDetail={item.balance > 0 ? "owing" : isAdmin ? `${item.purchases} purchases` : undefined}
              rightTone={item.balance > 0 ? "warning" : "default"}
              onPress={() => router.push({ pathname: "/customer/[id]", params: { id: item.id } })}
              chevron
              last={index === rows.length - 1}
            />
          </View>
        )}
      />
      <Sheet visible={adding} title="New customer" onClose={() => setAdding(false)} onSubmit={() => void add()} busy={busy} error={error}>
        <Field label="Full name" value={name} onChangeText={setName} autoCapitalize="words" autoComplete="name" textContentType="name" />
        <Field label="Phone number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" placeholder="024 000 0000" />
        <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" placeholder="Optional" />
        <Field label="Location or address" value={address} onChangeText={setAddress} placeholder="Optional" />
      </Sheet>
    </KeyboardAvoidingView>
  );
}
