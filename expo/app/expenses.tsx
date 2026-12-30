import { useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";

import { DateField } from "@/components/native";
import { Btn, Chips, Empty, Failed, Field, ListSkeleton, Row, Section, Sheet, useScreenPadding } from "@/components/shop/ui";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { createExpense, deleteExpense, listExpenses } from "@/lib/api.gen";
import { dateOnly, errorText, EXPENSE_CATEGORIES, isoDay, label, money, parseAmount, PAYMENT_METHODS, type PaymentMethod, type RangeKey, rangeDates, RANGES } from "@/lib/shop";
import { useLoad } from "@/lib/useLoad";

export default function ExpensesScreen() {
  const pad = useScreenPadding();
  const toast = useToast();
  const [range, setRange] = useState<RangeKey>("month");
  const list = useLoad(() => listExpenses(rangeDates(range)), [range]);
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<(typeof EXPENSE_CATEGORIES)[number]["value"]>("rent");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(() => new Date());
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rows = list.data?.expenses ?? [];

  const save = async () => {
    setError(null);
    if (!title.trim()) return setError("Say what the expense was for.");
    if (parseAmount(amount) <= 0) return setError("Enter the amount.");
    setBusy(true);
    try {
      await createExpense({ title: title.trim(), category, amount: parseAmount(amount), expenseDate: isoDay(date), description: description.trim(), paymentMethod: method });
      setAdding(false);
      setTitle("");
      setAmount("");
      setDescription("");
      void list.reload();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    const before = list.data;
    if (before) list.set({ ...before, expenses: before.expenses.filter((e) => e.id !== id) });
    try {
      await deleteExpense({ id });
      toast.show({ message: "Expense removed" });
      void list.reload();
    } catch (e) {
      if (before) list.set(before);
      toast.show({ message: errorText(e) });
    }
  };

  return (
    <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={pad} refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={() => void list.refresh()} />}>
      <View className="mb-item px-margin">
        <Text className="text-[15px] text-muted-foreground">Spent in this period</Text>
        <Text className="text-[34px] font-bold leading-[41px] text-foreground" style={{ fontVariant: ["tabular-nums"] }}>
          {money(list.data?.total ?? 0)}
        </Text>
      </View>
      <Chips options={RANGES} value={range} onChange={setRange} />
      <View className="mb-item px-inset">
        <Btn label="Record an expense" icon="plus" onPress={() => (setError(null), setAdding(true))} />
      </View>
      {list.loading ? (
        <ListSkeleton />
      ) : !list.data ? (
        <Failed message={list.error ?? "Expenses could not be loaded."} onRetry={() => void list.reload()} />
      ) : rows.length === 0 ? (
        <Empty title="No expenses in this period" detail="Rent, electricity, transport and salaries are taken off your profit in the reports." />
      ) : (
        <Section>
          {rows.map((e, i) => (
            <Row
              key={e.id}
              title={e.title}
              subtitle={`${label(e.category)} · ${dateOnly(e.expenseDate)} · ${label(e.paymentMethod)}`}
              code={e.description || (e.recordedBy ? `Recorded by ${e.recordedBy}` : undefined)}
              right={money(e.amount)}
              accessory={<Btn label="Remove" kind="plain" onPress={() => void remove(e.id)} className="min-h-[44px] px-stack" />}
              last={i === rows.length - 1}
            />
          ))}
        </Section>
      )}
      <Sheet visible={adding} title="New expense" onClose={() => setAdding(false)} onSubmit={() => void save()} busy={busy} error={error}>
        <Field label="What was it for" value={title} onChangeText={setTitle} placeholder="March rent" />
        <Chips options={EXPENSE_CATEGORIES} value={category} onChange={setCategory} wrap />
        <Field label="Amount (GH₵)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" />
        <View className="mb-item rounded-card bg-card px-inset py-stack">
          <DateField label="Date" value={date} onChange={setDate} />
        </View>
        <Text className="mb-stack px-inline text-[15px] font-medium text-foreground">Paid by</Text>
        <Chips options={PAYMENT_METHODS} value={method} onChange={setMethod} wrap />
        <Field label="Notes" value={description} onChangeText={setDescription} placeholder="Optional" multiline />
      </Sheet>
    </ScrollView>
  );
}
