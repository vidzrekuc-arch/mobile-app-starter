import { SymbolView } from "expo-symbols";
import type { ReactNode } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  type TextInputProps,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

/** Material names for the symbols `lib/symbols` does not map yet, so they draw on Android and in a browser too. */
const ANDROID: Record<string, string> = {
  "barcode.viewfinder": "barcode_scanner",
  barcode: "barcode",
  "arrow.uturn.left": "undo",
  "chart.bar.doc.horizontal": "analytics",
  "person.badge.key": "badge",
  "location.circle": "my_location",
  "list.clipboard": "assignment",
  "tray.and.arrow.down": "move_to_inbox",
  "doc.badge.plus": "note_add",
  "clock.arrow.circlepath": "history",
  "exclamationmark.circle": "error",
  "checkmark.seal": "verified",
  "hand.raised": "privacy_tip",
  number: "tag",
  "shippingbox.and.arrow.backward": "assignment_return",
};

export function Icon({ name, size = 22, color }: { name: string; size?: number; color?: string }) {
  const c = useThemeColors();
  const android = ANDROID[name];
  return <SymbolView {...symbolProps(name as never, android ? { android: android as never } : undefined)} size={size} tintColor={color ?? c.foreground} />;
}

/** Padding for the scroll content of a tab's first screen: the status bar above, the tab bar below. */
export function useTabPadding(extraBottom = 0) {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  return {
    ...readable,
    paddingTop: (Platform.OS === "ios" ? 0 : insets.top) + space.item,
    paddingBottom: clearance + space.group + extraBottom,
  };
}

/** Padding for a pushed screen under the native header. */
export function useScreenPadding(extraBottom = 0) {
  const insets = useSafeAreaInsets();
  return { ...readable, paddingTop: space.item, paddingBottom: insets.bottom + space.group + extraBottom };
}

export function Title({ children, detail }: { children: string; detail?: string }) {
  return (
    <View className="px-margin pb-item">
      <Text accessibilityRole="header" className="text-[34px] font-bold leading-[41px] tracking-tight text-foreground">
        {children}
      </Text>
      {detail ? <Text className="text-[15px] text-muted-foreground">{detail}</Text> : null}
    </View>
  );
}

export function Section({ title, action, children, className }: { title?: string; action?: { label: string; onPress: () => void }; children: ReactNode; className?: string }) {
  return (
    <View className={cn("mb-group px-inset", className)}>
      {title ? (
        <View className="mb-stack min-h-[28px] flex-row items-end justify-between px-inline">
          <Text accessibilityRole="header" className="flex-1 text-[15px] font-semibold text-muted-foreground">
            {title}
          </Text>
          {action ? (
            <Pressable accessibilityRole="button" onPress={action.onPress} hitSlop={12} className="active:opacity-60">
              <Text className="text-[15px] font-semibold text-primary">{action.label}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      <View className="overflow-hidden rounded-card bg-card">{children}</View>
    </View>
  );
}

interface RowProps {
  title: string;
  subtitle?: string | null;
  /** Small machine-printed line: an IMEI or a receipt number. */
  code?: string | null;
  right?: string;
  rightDetail?: string;
  rightTone?: "default" | "success" | "warning" | "destructive" | "muted";
  icon?: string;
  leading?: ReactNode;
  onPress?: () => void;
  chevron?: boolean;
  last?: boolean;
  destructive?: boolean;
  disabled?: boolean;
  accessory?: ReactNode;
}

const tone = { default: "text-foreground", success: "text-success", warning: "text-warning", destructive: "text-destructive", muted: "text-muted-foreground" };

export function Row({ title, subtitle, code, right, rightDetail, rightTone = "default", icon, leading, onPress, chevron, last, destructive, disabled, accessory }: RowProps) {
  const c = useThemeColors();
  const body = (
    <View className={cn("min-h-[52px] flex-row items-center gap-item px-inset py-item", disabled && "opacity-45")}>
      {leading}
      {icon ? <Icon name={icon} size={22} color={destructive ? c.destructive : c.primary} /> : null}
      <View className="flex-1">
        <Text className={cn("text-[17px] leading-[22px]", destructive ? "text-destructive" : "text-foreground")} numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? (
          <Text className="text-[15px] leading-[20px] text-muted-foreground" numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
        {code ? (
          <Text className="text-[13px] text-muted-foreground" style={{ fontFamily: Platform.select({ ios: "Menlo", default: "monospace" }) }}>
            {code}
          </Text>
        ) : null}
      </View>
      {right || rightDetail ? (
        <View className="items-end">
          {right ? (
            <Text className={cn("text-[17px] font-semibold", tone[rightTone])} style={{ fontVariant: ["tabular-nums"] }}>
              {right}
            </Text>
          ) : null}
          {rightDetail ? <Text className="text-[13px] text-muted-foreground">{rightDetail}</Text> : null}
        </View>
      ) : null}
      {accessory}
      {chevron ? <Icon name="chevron.right" size={16} color={c.mutedForeground} /> : null}
    </View>
  );
  return (
    <View>
      {onPress ? (
        <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled} className="active:bg-secondary">
          {body}
        </Pressable>
      ) : (
        body
      )}
      {last ? null : <View className="ml-inset h-hairline bg-border" />}
    </View>
  );
}

export function Pill({ children, kind = "muted" }: { children: string; kind?: "muted" | "success" | "warning" | "destructive" | "primary" }) {
  const styles = {
    muted: ["bg-secondary", "text-muted-foreground"],
    success: ["bg-success/15", "text-success"],
    warning: ["bg-warning/15", "text-warning"],
    destructive: ["bg-destructive/10", "text-destructive"],
    primary: ["bg-primary/15", "text-primary"],
  }[kind];
  return (
    <View className={cn("self-start rounded-full px-stack py-[3px]", styles[0])}>
      <Text className={cn("text-[13px] font-semibold", styles[1])}>{children}</Text>
    </View>
  );
}

export function statusKind(status: string): "muted" | "success" | "warning" | "destructive" | "primary" {
  if (["completed", "in_stock", "approved"].includes(status)) return "success";
  if (["pending", "reserved", "partially_refunded", "returned", "under_repair"].includes(status)) return "warning";
  if (["cancelled", "defective", "rejected", "refunded"].includes(status)) return "destructive";
  return "muted";
}

interface FieldProps extends TextInputProps {
  label: string;
  hint?: string;
  error?: string | null;
  mono?: boolean;
}

export function Field({ label, hint, error, mono, className, ...props }: FieldProps) {
  const c = useThemeColors();
  return (
    <View className="mb-item">
      <Text className="mb-inline px-inline text-[15px] font-medium text-foreground">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={c.mutedForeground}
        className={cn("min-h-[48px] rounded-control bg-input px-inset py-item text-[17px] text-foreground", className)}
        style={mono ? { fontFamily: Platform.select({ ios: "Menlo", default: "monospace" }) } : undefined}
        {...props}
      />
      {error ? <Text className="mt-inline px-inline text-[13px] text-destructive">{error}</Text> : hint ? <Text className="mt-inline px-inline text-[13px] text-muted-foreground">{hint}</Text> : null}
    </View>
  );
}

export function SearchField({ value, onChangeText, placeholder, onSubmit, onScan }: { value: string; onChangeText: (t: string) => void; placeholder: string; onSubmit?: () => void; onScan?: () => void }) {
  const c = useThemeColors();
  return (
    <View className="mx-inset mb-item min-h-[48px] flex-row items-center gap-stack rounded-control bg-input pl-item">
      <Icon name="magnifyingglass" size={20} color={c.mutedForeground} />
      <TextInput
        accessibilityLabel={placeholder}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={c.mutedForeground}
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
        onSubmitEditing={onSubmit}
        className="min-h-[48px] flex-1 py-stack text-[17px] text-foreground"
      />
      {value ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => onChangeText("")} className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-60">
          <Icon name="xmark.circle" size={20} color={c.mutedForeground} />
        </Pressable>
      ) : null}
      {onScan ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Scan a barcode" onPress={onScan} className="min-h-[48px] min-w-[48px] items-center justify-center rounded-control active:bg-secondary">
          <Icon name="barcode.viewfinder" size={24} color={c.primary} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function Chips<T extends string>({ options, value, onChange, wrap }: { options: readonly { label: string; value: T }[]; value: T; onChange: (value: T) => void; wrap?: boolean }) {
  const items = options.map((o) => {
    const on = o.value === value;
    return (
      <Pressable
        key={o.value}
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        onPress={() => onChange(o.value)}
        className={cn("min-h-[44px] justify-center rounded-full px-inset active:opacity-70", on ? "bg-primary" : "bg-card")}
      >
        <Text className={cn("text-[15px] font-semibold", on ? "text-primary-foreground" : "text-foreground")}>{o.label}</Text>
      </Pressable>
    );
  });
  if (wrap) return <View className="mb-item flex-row flex-wrap gap-stack">{items}</View>;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" className="mb-item grow-0" contentContainerStyle={{ gap: space.stack, paddingHorizontal: space.inset }}>
      {items}
    </ScrollView>
  );
}

export function ListSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <View className="mx-inset overflow-hidden rounded-card bg-card" accessibilityLabel="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} className="min-h-[64px] flex-row items-center gap-item px-inset">
          <View className="h-[40px] w-[40px] rounded-control bg-muted" />
          <View className="flex-1 gap-stack">
            <View className="h-[14px] w-3/5 rounded-full bg-muted" />
            <View className="h-[12px] w-2/5 rounded-full bg-muted" />
          </View>
          <View className="h-[14px] w-[64px] rounded-full bg-muted" />
        </View>
      ))}
    </View>
  );
}

export function Failed({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View className="mx-inset items-center gap-item rounded-card bg-card p-margin">
      <Text className="text-center text-[17px] text-foreground">{message}</Text>
      <Btn label="Try again" kind="tinted" onPress={onRetry} />
    </View>
  );
}

export function Empty({ title, detail, action }: { title: string; detail?: string; action?: { label: string; onPress: () => void } }) {
  return (
    <View className="mx-inset items-center gap-stack rounded-card bg-card px-margin py-group">
      <Text className="text-center text-[17px] font-semibold text-foreground">{title}</Text>
      {detail ? <Text className="text-center text-[15px] text-muted-foreground">{detail}</Text> : null}
      {action ? <Btn label={action.label} onPress={action.onPress} className="mt-stack" /> : null}
    </View>
  );
}

interface BtnProps {
  label: string;
  onPress: () => void;
  kind?: "primary" | "tinted" | "plain" | "destructive";
  busy?: boolean;
  disabled?: boolean;
  icon?: string;
  className?: string;
}

export function Btn({ label, onPress, kind = "primary", busy, disabled, icon, className }: BtnProps) {
  const c = useThemeColors();
  const bg = { primary: "bg-primary active:bg-primary/85", tinted: "bg-primary/15 active:bg-primary/25", plain: "active:bg-secondary", destructive: "bg-destructive/10 active:bg-destructive/20" }[kind];
  const fg = { primary: "text-primary-foreground", tinted: "text-primary", plain: "text-primary", destructive: "text-destructive" }[kind];
  const iconColor = { primary: c.primaryForeground, tinted: c.primary, plain: c.primary, destructive: c.destructive }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy}
      onPress={onPress}
      className={cn("min-h-[50px] flex-row items-center justify-center gap-stack rounded-control px-margin", bg, (disabled || busy) && "opacity-50", className)}
    >
      {busy ? <ActivityIndicator color={iconColor} /> : icon ? <Icon name={icon} size={20} color={iconColor} /> : null}
      <Text className={cn("text-[17px] font-semibold", fg)}>{label}</Text>
    </Pressable>
  );
}

interface SheetProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  onSubmit?: () => void;
  submitLabel?: string;
  busy?: boolean;
  error?: string | null;
  children: ReactNode;
}

/** A task in a sheet: Cancel on the left, the title, the one action on the right, and the form scrolling under them. */
export function Sheet({ visible, title, onClose, onSubmit, submitLabel = "Save", busy, error, children }: SheetProps) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <View className="flex-1 bg-background" style={{ paddingTop: Platform.OS === "ios" ? 0 : insets.top }}>
          <View className="min-h-[56px] flex-row items-center px-stack">
            <Pressable accessibilityRole="button" onPress={onClose} className="min-h-[44px] min-w-[72px] justify-center px-stack active:opacity-60">
              <Text className="text-[17px] text-primary">{onSubmit ? "Cancel" : "Close"}</Text>
            </Pressable>
            <Text accessibilityRole="header" className="flex-1 text-center text-[17px] font-semibold text-foreground" numberOfLines={1}>
              {title}
            </Text>
            <View className="min-w-[72px] items-end">
              {onSubmit ? (
                <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy }} disabled={busy} onPress={onSubmit} className="min-h-[44px] justify-center px-stack active:opacity-60">
                  {busy ? <ActivityIndicator /> : <Text className="text-[17px] font-semibold text-primary">{submitLabel}</Text>}
                </Pressable>
              ) : null}
            </View>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ ...readable, padding: space.inset, paddingBottom: insets.bottom + space.pause }}>
            {error ? (
              <View className="mb-item rounded-control bg-destructive/10 p-item" accessibilityRole="alert">
                <Text className="text-[15px] text-destructive">{error}</Text>
              </View>
            ) : null}
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** A rare action that cannot be undone asks once, in the middle of the screen. */
export function Confirm({ visible, title, message, confirmLabel, destructive, busy, onConfirm, onCancel }: { visible: boolean; title: string; message?: string; confirmLabel: string; destructive?: boolean; busy?: boolean; onConfirm: () => void; onCancel: () => void }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View className="flex-1 items-center justify-center bg-black/40 p-group">
        <View className="w-full max-w-[360px] gap-item rounded-card bg-card p-margin" accessibilityRole="alert">
          <Text className="text-center text-[17px] font-semibold text-foreground">{title}</Text>
          {message ? <Text className="text-center text-[15px] text-muted-foreground">{message}</Text> : null}
          <View className="mt-stack gap-stack">
            <Btn label={confirmLabel} kind={destructive ? "destructive" : "primary"} busy={busy} onPress={onConfirm} />
            <Btn label="Cancel" kind="plain" onPress={onCancel} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

/** A ranked list with a proportional bar under each line: the shop's breakdowns by product, staff, method. */
export function BarList({ items, format, empty }: { items: { label: string; value: number; detail?: string }[]; format: (n: number) => string; empty: string }) {
  const max = Math.max(1, ...items.map((i) => Math.abs(i.value)));
  if (items.length === 0) return <Text className="p-inset text-[15px] text-muted-foreground">{empty}</Text>;
  return (
    <View className="gap-item p-inset">
      {items.map((item) => (
        <View key={item.label} accessible accessibilityLabel={`${item.label}, ${format(item.value)}`}>
          <View className="flex-row items-baseline justify-between gap-item">
            <Text className="flex-1 text-[15px] text-foreground" numberOfLines={1}>
              {item.label}
            </Text>
            <Text className={cn("text-[15px] font-semibold", item.value < 0 ? "text-destructive" : "text-foreground")} style={{ fontVariant: ["tabular-nums"] }}>
              {format(item.value)}
            </Text>
          </View>
          <View className="mt-inline h-[6px] overflow-hidden rounded-full bg-muted">
            <View className={cn("h-[6px] rounded-full", item.value < 0 ? "bg-destructive" : "bg-primary")} style={{ width: `${Math.max(2, (Math.abs(item.value) / max) * 100)}%` }} />
          </View>
          {item.detail ? <Text className="mt-inline text-[13px] text-muted-foreground">{item.detail}</Text> : null}
        </View>
      ))}
    </View>
  );
}

/** Label on the left, figure on the right: a line of a receipt or a profit and loss statement. */
export function Line({ label, value, strong, tone: t = "default" }: { label: string; value: string; strong?: boolean; tone?: keyof typeof tone }) {
  return (
    <View className="min-h-[32px] flex-row items-baseline justify-between gap-item">
      <Text className={cn("flex-1 text-[15px]", strong ? "font-semibold text-foreground" : "text-muted-foreground")}>{label}</Text>
      <Text className={cn(strong ? "text-[17px] font-bold" : "text-[15px] font-medium", tone[t])} style={{ fontVariant: ["tabular-nums"] }}>
        {value}
      </Text>
    </View>
  );
}
