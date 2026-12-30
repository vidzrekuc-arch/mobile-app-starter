import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";

import { Toggle } from "@/components/native";
import { Btn, Confirm, Failed, Field, ListSkeleton, Section, Sheet, useScreenPadding } from "@/components/shop/ui";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { supabase } from "@/integrations/supabase/client";
import { deleteAccount, getSettings, type GetSettingsOutput, updateSettings } from "@/lib/api.gen";
import { useShopSession } from "@/lib/session";
import { errorText, parseAmount } from "@/lib/shop";

export default function SettingsScreen() {
  const { isAdmin, me, refresh, signOut } = useShopSession();
  const pad = useScreenPadding();
  const toast = useToast();
  const [s, setS] = useState<GetSettingsOutput | null>(null);
  const [taxRate, setTaxRate] = useState("");
  const [hours, setHours] = useState("");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pw, setPw] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [pwError, setPwError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = () => {
    if (!isAdmin) return;
    setLoadError(null);
    getSettings()
      .then((r) => (setS(r), setTaxRate(String(r.taxRate)), setHours(String(r.sessionHours))))
      .catch((e) => setLoadError(errorText(e, "Settings could not be loaded.")));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [isAdmin]);
  const set = <K extends keyof GetSettingsOutput>(key: K, value: GetSettingsOutput[K]) => setS((prev) => (prev ? { ...prev, [key]: value } : prev));

  const save = async () => {
    if (!s) return;
    setError(null);
    if (!s.shopName.trim()) return setError("Enter the shop name.");
    if (!/^[A-Za-z0-9]{1,6}$/.test(s.receiptPrefix.trim())) return setError("The receipt prefix is 1 to 6 letters or numbers.");
    const h = Math.round(parseAmount(hours));
    if (h < 1 || h > 24) return setError("Staff check-in lasts between 1 and 24 hours.");
    setBusy(true);
    try {
      setS(await updateSettings({ ...s, shopName: s.shopName.trim(), receiptPrefix: s.receiptPrefix.trim().toUpperCase(), taxRate: Math.min(parseAmount(taxRate), 100), sessionHours: h }));
      await refresh();
      toast.show({ message: "Settings saved" });
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const changePassword = async () => {
    setPwError(null);
    if (!current) return setPwError("Enter your current password.");
    if (next.length < 8) return setPwError("The new password needs at least 8 characters.");
    setBusy(true);
    try {
      const { error: e } = await supabase.auth.updateUser({ password: next, current_password: current } as never);
      if (e) return setPwError(/current|invalid/i.test(e.message) ? "Your current password is not correct." : /different|same/i.test(e.message) ? "Choose a password you have not used here before." : "Choose a stronger password: longer, and not a common one.");
      setPw(false);
      setCurrent("");
      setNext("");
      toast.show({ message: "Password changed" });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await deleteAccount();
      await signOut();
    } catch (e) {
      setDeleting(false);
      toast.show({ message: errorText(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" contentContainerStyle={pad}>
        {isAdmin ? (
          loadError ? (
            <View className="mb-group">
              <Failed message={loadError} onRetry={load} />
            </View>
          ) : !s ? (
            <View className="mb-group">
              <ListSkeleton rows={5} />
            </View>
          ) : (
            <View className="mb-group px-inset">
              <Text accessibilityRole="header" className="mb-stack px-inline text-[15px] font-semibold text-muted-foreground">
                Shop details (shown on receipts)
              </Text>
              <Field label="Shop name" value={s.shopName} onChangeText={(v) => set("shopName", v)} autoCapitalize="characters" />
              <Field label="Phone number" value={s.phone} onChangeText={(v) => set("phone", v)} keyboardType="phone-pad" placeholder="Shop phone number" />
              <Field label="Email" value={s.email} onChangeText={(v) => set("email", v)} keyboardType="email-address" autoCapitalize="none" placeholder="Optional" />
              <Field label="Address" value={s.address} onChangeText={(v) => set("address", v)} placeholder="Shop address" multiline />
              <Field label="Receipt number prefix" value={s.receiptPrefix} onChangeText={(v) => set("receiptPrefix", v)} autoCapitalize="characters" autoCorrect={false} hint={`Receipts are numbered ${s.receiptPrefix || "MG"}-000001, ${s.receiptPrefix || "MG"}-000002…`} />
              <Field label="Return policy" value={s.returnPolicy} onChangeText={(v) => set("returnPolicy", v)} multiline />
              <Field label="Message at the bottom of receipts" value={s.receiptFooter} onChangeText={(v) => set("receiptFooter", v)} multiline />
              <View className="mb-item rounded-card bg-card px-inset py-stack">
                <Toggle label="Charge tax on sales" value={s.taxEnabled} onChange={(v) => set("taxEnabled", v)} />
                <View className="my-stack h-hairline bg-border" />
                <Toggle label="Allow part payments" detail="A customer can pay some now and owe the rest. The customer must be on the sale." value={s.allowCreditSales} onChange={(v) => set("allowCreditSales", v)} />
              </View>
              {s.taxEnabled ? (
                <View className="flex-row gap-item">
                  <View className="flex-1">
                    <Field label="Tax name" value={s.taxName} onChangeText={(v) => set("taxName", v)} autoCapitalize="characters" />
                  </View>
                  <View className="flex-1">
                    <Field label="Rate (%)" value={taxRate} onChangeText={setTaxRate} keyboardType="decimal-pad" />
                  </View>
                </View>
              ) : null}
              <Field label="Hours a staff check-in lasts" value={hours} onChangeText={setHours} keyboardType="number-pad" hint="After this, staff confirm they are at the shop again." />
              {error ? <Text className="mb-item text-[15px] text-destructive">{error}</Text> : null}
              <Btn label="Save settings" onPress={() => void save()} busy={busy} />
            </View>
          )
        ) : null}

        <Section title="Your account">
          <View className="px-inset py-item">
            <Text className="text-[17px] text-foreground">{me?.fullName}</Text>
            <Text className="text-[15px] text-muted-foreground">{me?.email}</Text>
          </View>
        </Section>
        <View className="gap-stack px-inset">
          <Btn label="Change password" kind="tinted" icon="key" onPress={() => (setPwError(null), setPw(true))} />
          <Btn label="Delete my account" kind="destructive" onPress={() => setDeleting(true)} />
        </View>

        <Sheet visible={pw} title="Change password" onClose={() => setPw(false)} onSubmit={() => void changePassword()} busy={busy} error={pwError}>
          <Field label="Current password" value={current} onChangeText={setCurrent} secureTextEntry autoCapitalize="none" autoComplete="current-password" textContentType="password" />
          <Field label="New password" value={next} onChangeText={setNext} secureTextEntry autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" hint="At least 8 characters." />
        </Sheet>
        <Confirm
          visible={deleting}
          title="Delete your account?"
          message={isAdmin ? "You are the shop owner. Your sign-in is removed and nobody will be able to manage the shop until a new owner is set up. The shop's records are kept." : "Your sign-in and personal details are removed. Sales you recorded stay in the shop's records without your name. This cannot be undone."}
          confirmLabel="Delete account"
          destructive
          busy={busy}
          onConfirm={() => void remove()}
          onCancel={() => setDeleting(false)}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
