import { useState } from "react";
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, View } from "react-native";

import { Toggle } from "@/components/native";
import { Btn, Failed, Field, Line, ListSkeleton, Section, useScreenPadding } from "@/components/shop/ui";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { getShopLocation, updateShopLocation, type UpdateShopLocationInput } from "@/lib/api.gen";
import { Location } from "@/lib/native";
import { dateTime, errorText, parseAmount } from "@/lib/shop";
import { useLoad } from "@/lib/useLoad";

export default function LocationScreen() {
  const pad = useScreenPadding();
  const toast = useToast();
  const data = useLoad(() => getShopLocation(), []);
  const [radius, setRadius] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const loc = data.data;

  const apply = async (key: string, input: UpdateShopLocationInput, done: string) => {
    setBusy(key);
    try {
      data.set(await updateShopLocation(input));
      toast.show({ message: done });
    } catch (e) {
      toast.show({ message: errorText(e) });
    } finally {
      setBusy(null);
    }
  };

  const setHere = async () => {
    if (!Location) return toast.show({ message: "Location is being added to this phone. Reopen the app in a few minutes." });
    setBusy("here");
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) return toast.show({ message: "Location access is off for this app. Turn it on in the phone's settings." });
      const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      data.set(await updateShopLocation({ latitude: p.coords.latitude, longitude: p.coords.longitude }));
      toast.show({ message: "Shop location saved" });
    } catch (e) {
      toast.show({ message: errorText(e, "Your location could not be read. Try again near a window.") });
    } finally {
      setBusy(null);
    }
  };

  if (data.loading) return <View className="flex-1 bg-background pt-item">{<ListSkeleton rows={4} />}</View>;
  if (!loc) return <View className="flex-1 justify-center bg-background">{<Failed message={data.error ?? "The shop location could not be loaded."} onRetry={() => void data.reload()} />}</View>;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" contentContainerStyle={pad} refreshControl={<RefreshControl refreshing={data.refreshing} onRefresh={() => void data.refresh()} />}>
        <View className="mb-group px-margin">
          <Text className="text-[15px] text-muted-foreground">Staff can only use the app after it confirms they are at the shop. You, the owner, can work from anywhere.</Text>
        </View>

        <Section title="Where the shop is">
          <View className="px-inset py-stack">
            <Line label="Position" value={loc.latitude === null ? "Not set yet" : `${loc.latitude.toFixed(5)}, ${loc.longitude?.toFixed(5)}`} strong tone={loc.latitude === null ? "warning" : "default"} />
            <Line label="Staff must be within" value={`${loc.radiusM} m`} />
          </View>
        </Section>
        <View className="mb-group px-inset">
          <Btn label="Set to where I am standing now" icon="location" busy={busy === "here"} onPress={() => void setHere()} className="mb-item" />
          <Field label="Allowed distance from the shop (metres)" value={radius} onChangeText={setRadius} keyboardType="number-pad" placeholder={String(loc.radiusM)} hint="Between 20 and 2000. 100 suits most shops." />
          <Btn label="Save distance" kind="tinted" busy={busy === "radius"} disabled={parseAmount(radius) < 20 || parseAmount(radius) > 2000} onPress={() => void apply("radius", { radiusM: Math.round(parseAmount(radius)) }, "Distance saved").then(() => setRadius(""))} />
        </View>

        <Section title="Shop Wi-Fi (extra check)">
          <View className="px-inset py-stack">
            <Text className="mb-stack text-[15px] text-muted-foreground">A phone's location can be faked. Requiring the shop's Wi-Fi as well makes that much harder: staff must be near the shop and on its network.</Text>
            <Line label="Shop network" value={loc.networkSet ? (loc.onShopNetwork ? "Saved · you are on it now" : "Saved") : "Not saved"} />
            <Toggle label="Staff must be on the shop Wi-Fi" value={loc.enforceNetwork} disabled={!loc.networkSet} onChange={(enforceNetwork) => void apply("net", { enforceNetwork }, enforceNetwork ? "Shop Wi-Fi is now required" : "Shop Wi-Fi is no longer required")} />
          </View>
        </Section>
        <View className="mb-group gap-stack px-inset">
          <Btn label="Save the network I am on as the shop Wi-Fi" kind="tinted" icon="wifi" busy={busy === "use"} onPress={() => void apply("use", { useThisNetwork: true }, "Shop network saved")} />
          {loc.networkSet ? <Btn label="Forget the shop network" kind="plain" busy={busy === "forget"} onPress={() => void apply("forget", { forgetNetwork: true }, "Shop network forgotten")} /> : null}
        </View>

        <Section title="Access code (when location does not work)">
          <View className="px-inset py-item">
            {loc.accessCode ? (
              <>
                <Text className="text-center text-[40px] font-black tracking-[8px] text-foreground" style={{ fontFamily: Platform.select({ ios: "Menlo", default: "monospace" }) }} selectable>
                  {loc.accessCode}
                </Text>
                <Text className="text-center text-[13px] text-muted-foreground">Works until {loc.accessCodeExpiresAt ? dateTime(loc.accessCodeExpiresAt) : ""}. Give it only to staff who are in the shop.</Text>
              </>
            ) : (
              <Text className="text-[15px] text-muted-foreground">No code is active. Make one when a staff phone cannot get a location fix; it lets them start work without it.</Text>
            )}
          </View>
        </Section>
        <View className="gap-stack px-inset">
          <Btn label={loc.accessCode ? "Make a new code (4 hours)" : "Make a code (4 hours)"} kind="tinted" icon="key" busy={busy === "code"} onPress={() => void apply("code", { accessCodeHours: 4 }, "New access code ready")} />
          {loc.accessCode ? <Btn label="Cancel the code" kind="destructive" busy={busy === "nocode"} onPress={() => void apply("nocode", { accessCodeHours: 0 }, "Access code cancelled")} /> : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
