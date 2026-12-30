import { type ReactNode, useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";
import { supabase } from "@/integrations/supabase/client";
import { getSetupStatus, verifyPresence } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { Location } from "@/lib/native";
import { useShopSession } from "@/lib/session";
import { errorText } from "@/lib/shop";
import { signIn } from "@/lib/supabase-auth";
import { space } from "@/lib/theme";

import { PrivacyText } from "./PrivacyText";
import { Btn, Field, Icon, Sheet } from "./ui";

function Frame({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        className="flex-1 bg-background"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...readable, flexGrow: 1, justifyContent: "center", padding: space.margin, paddingTop: insets.top + space.group, paddingBottom: insets.bottom + space.group }}
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Wordmark() {
  return (
    <View className="mb-group">
      <Text className="text-[13px] font-bold tracking-[3px] text-primary">MAKARIOUS</Text>
      <Text className="text-[34px] font-black leading-[40px] tracking-tight text-foreground">GADGETS</Text>
    </View>
  );
}

function Notice({ children, kind = "error" }: { children: string; kind?: "error" | "info" }) {
  return (
    <View className={kind === "error" ? "mb-item rounded-control bg-destructive/10 p-item" : "mb-item rounded-control bg-primary/10 p-item"} accessibilityRole="alert">
      <Text className={kind === "error" ? "text-[15px] text-destructive" : "text-[15px] text-foreground"}>{children}</Text>
    </View>
  );
}

export function SignInGate() {
  const [mode, setMode] = useState<"signin" | "owner" | "forgot">("signin");
  const [hasOwner, setHasOwner] = useState<boolean | null>(null);
  const [siteUrl, setSiteUrl] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [policy, setPolicy] = useState(false);

  useEffect(() => {
    getSetupStatus()
      .then((s) => {
        setHasOwner(s.hasOwner);
        setSiteUrl(s.siteUrl);
        if (!s.hasOwner) setMode("owner");
      })
      .catch(() => setHasOwner(true));
  }, []);

  const run = async () => {
    setError(null);
    setInfo(null);
    const mail = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(mail)) return setError("Enter your email address.");
    if (mode !== "forgot" && password.length < 8) return setError("The password needs at least 8 characters.");
    if (mode === "owner" && !name.trim()) return setError("Enter your name.");
    setBusy(true);
    try {
      if (mode === "signin") {
        await signIn(mail, password);
      } else if (mode === "owner") {
        const { data, error: e } = await supabase.auth.signUp({
          email: mail,
          password,
          options: { data: { full_name: name.trim() }, ...(siteUrl ? { emailRedirectTo: siteUrl } : {}) },
        });
        if (e) throw e;
        if (!data.session) {
          setMode("signin");
          setPassword("");
          setHasOwner(true);
          setInfo("We sent a confirmation link to your email. Open it, then sign in here.");
        }
      } else {
        const { error: e } = await supabase.auth.resetPasswordForEmail(mail, siteUrl ? { redirectTo: `${siteUrl}/reset-password` } : undefined);
        if (e) throw e;
        setMode("signin");
        setInfo("If that email has an account, a link to set a new password is on its way.");
      }
    } catch (e) {
      const said = e instanceof Error ? e.message : "";
      if (/invalid login/i.test(said)) setError("That email and password do not match.");
      else if (/not confirmed/i.test(said)) setError("Confirm your email first: open the link we sent you.");
      else if (/already registered/i.test(said)) setError("That email already has an account. Sign in instead.");
      else if (/password/i.test(said) && mode === "owner") setError("Choose a stronger password: longer, and not a common one.");
      else setError("That did not work. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Frame>
      <Wordmark />
      <Text accessibilityRole="header" className="mb-stack text-[22px] font-bold text-foreground">
        {mode === "signin" ? "Sign in" : mode === "owner" ? "Set up your shop" : "Reset your password"}
      </Text>
      <Text className="mb-margin text-[15px] text-muted-foreground">
        {mode === "signin"
          ? "Use the email and password for your shop account."
          : mode === "owner"
            ? "The first account belongs to the shop owner. You add your staff afterwards."
            : "Enter the owner's email and we will send a link. Staff ask the owner for a new password."}
      </Text>
      {error ? <Notice>{error}</Notice> : null}
      {info ? <Notice kind="info">{info}</Notice> : null}
      {mode === "owner" ? <Field label="Your name" value={name} onChangeText={setName} autoComplete="name" textContentType="name" autoCapitalize="words" /> : null}
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" />
      {mode !== "forgot" ? (
        <Field
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          autoComplete={mode === "owner" ? "new-password" : "current-password"}
          textContentType={mode === "owner" ? "newPassword" : "password"}
          hint={mode === "owner" ? "At least 8 characters." : undefined}
          onSubmitEditing={() => void run()}
        />
      ) : null}
      <Btn label={mode === "signin" ? "Sign in" : mode === "owner" ? "Create owner account" : "Send reset link"} onPress={() => void run()} busy={busy} className="mt-stack" />
      {mode === "signin" ? <Btn label="Forgot password?" kind="plain" onPress={() => (setMode("forgot"), setError(null), setInfo(null))} className="mt-stack" /> : null}
      {mode === "forgot" || (mode === "owner" && hasOwner) ? <Btn label="Back to sign in" kind="plain" onPress={() => (setMode("signin"), setError(null))} className="mt-stack" /> : null}
      {mode === "owner" && hasOwner === false ? <Btn label="I already have an account" kind="plain" onPress={() => (setMode("signin"), setError(null))} className="mt-stack" /> : null}
      <Btn label="Privacy policy" kind="plain" onPress={() => setPolicy(true)} className="mt-stack" />
      <Sheet visible={policy} title="Privacy policy" onClose={() => setPolicy(false)}>
        <PrivacyText />
      </Sheet>
    </Frame>
  );
}

/** Signed in, but the account has no access: switched off, or not a member of this shop. */
export function InactiveGate() {
  const { me, signOut, refresh, error } = useShopSession();
  const [busy, setBusy] = useState(false);
  return (
    <Frame>
      <Wordmark />
      <Text accessibilityRole="header" className="mb-stack text-[22px] font-bold text-foreground">
        {error ? "We could not load your account" : "This account has no access"}
      </Text>
      <Text className="mb-margin text-[15px] text-muted-foreground">
        {error ?? `${me?.email ?? "This account"} is not active at this shop. Ask the shop owner to add you or switch your account back on.`}
      </Text>
      <Btn label="Try again" busy={busy} onPress={() => (setBusy(true), void refresh().finally(() => setBusy(false)))} />
      <Btn label="Sign out" kind="plain" onPress={() => void signOut()} className="mt-stack" />
    </Frame>
  );
}

/** Staff work only at the shop: the phone's location is checked once, and the owner's access code is the way in when GPS is not available. */
export function PresenceGate() {
  const { me, refresh, signOut } = useShopSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [useCode, setUseCode] = useState(false);
  const [code, setCode] = useState("");

  const finish = async (input: Parameters<typeof verifyPresence>[0]) => {
    const res = await verifyPresence(input);
    if (res.ok) await refresh();
    else setError(res.reason ?? "We could not confirm that you are at the shop.");
  };

  const check = async () => {
    setError(null);
    setBusy(true);
    try {
      if (!Location) {
        setUseCode(true);
        setError("Location is being added to this phone. Close and reopen the app in a few minutes, or use the owner's access code.");
        return;
      }
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        setUseCode(true);
        setError("Location access is off for this app. Turn it on in the phone's settings, or use the owner's access code.");
        return;
      }
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      await finish({ latitude: position.coords.latitude, longitude: position.coords.longitude, accuracy: position.coords.accuracy ?? 0 });
    } catch (e) {
      setUseCode(true);
      setError(errorText(e, "Your location could not be read. Try again near a window, or use the owner's access code."));
    } finally {
      setBusy(false);
    }
  };

  const submitCode = async () => {
    setError(null);
    if (code.trim().length < 6) return setError("Enter the 6-digit code from the shop owner.");
    setBusy(true);
    try {
      await finish({ code: code.trim() });
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Frame>
      <View className="mb-margin h-[64px] w-[64px] items-center justify-center rounded-hero bg-primary/15">
        <Icon name="mappin.and.ellipse" size={32} />
      </View>
      <Text accessibilityRole="header" className="mb-stack text-[28px] font-bold leading-[34px] text-foreground">
        Confirm you are at the shop
      </Text>
      <Text className="mb-margin text-[17px] leading-[22px] text-muted-foreground">
        {me?.fullName ? `${me.fullName.split(" ")[0]}, staff` : "Staff"} accounts work only at MAKARIOUS GADGETS. We check your location once when you start, not while you work.
      </Text>
      {error ? <Notice>{error}</Notice> : null}
      {useCode ? (
        <>
          <Field label="Owner's access code" value={code} onChangeText={setCode} keyboardType="number-pad" maxLength={6} mono placeholder="6 digits" onSubmitEditing={() => void submitCode()} />
          <Btn label="Start work" onPress={() => void submitCode()} busy={busy} />
          <Btn label="Check my location instead" kind="plain" onPress={() => (setUseCode(false), setError(null))} className="mt-stack" />
        </>
      ) : (
        <>
          <Btn label="Continue" icon="location" onPress={() => void check()} busy={busy} />
          <Btn label="Use the owner's access code" kind="plain" onPress={() => (setUseCode(true), setError(null))} className="mt-stack" />
        </>
      )}
      <Btn label="Sign out" kind="plain" onPress={() => void signOut()} className="mt-stack" />
    </Frame>
  );
}

/** The frame of the app while it finds out who is signed in. */
export function LoadingGate() {
  return (
    <View className="flex-1 justify-center bg-background p-margin" accessibilityLabel="Loading">
      <Wordmark />
      <View className="gap-item">
        <View className="h-[48px] rounded-control bg-muted" />
        <View className="h-[48px] rounded-control bg-muted" />
        <View className="h-[50px] w-1/2 rounded-control bg-muted" />
      </View>
    </View>
  );
}
