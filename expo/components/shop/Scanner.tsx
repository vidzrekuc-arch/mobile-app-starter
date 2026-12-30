import { useState } from "react";
import { Modal, Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";
import { Camera } from "@/lib/native";

import { Btn, Field } from "./ui";

interface ScannerProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  /** Called once with the scanned or typed code. */
  onCode: (code: string) => void;
}

/** Scans a barcode or IMEI with the camera; the code can always be typed instead. */
export function Scanner({ visible, title, onClose, onCode }: ScannerProps) {
  const insets = useSafeAreaInsets();
  const [typed, setTyped] = useState("");
  const submit = (code: string) => {
    const clean = code.trim();
    if (!clean) return;
    setTyped("");
    onCode(clean);
  };
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View className="flex-1 bg-background" style={{ paddingTop: Platform.OS === "ios" ? 0 : insets.top, paddingBottom: insets.bottom }}>
        <View className="min-h-[56px] flex-row items-center px-stack">
          <Pressable accessibilityRole="button" onPress={onClose} className="min-h-[44px] min-w-[72px] justify-center px-stack active:opacity-60">
            <Text className="text-[17px] text-primary">Close</Text>
          </Pressable>
          <Text accessibilityRole="header" className="flex-1 text-center text-[17px] font-semibold text-foreground">
            {title}
          </Text>
          <View className="min-w-[72px]" />
        </View>
        <View className="mx-inset flex-1 overflow-hidden rounded-card bg-muted">{visible ? <Viewfinder onCode={submit} /> : null}</View>
        <View className="p-inset">
          <Field label="Or type the code" value={typed} onChangeText={setTyped} placeholder="Barcode, IMEI or serial number" autoCapitalize="characters" autoCorrect={false} mono returnKeyType="done" onSubmitEditing={() => submit(typed)} />
          <Btn label="Use this code" onPress={() => submit(typed)} disabled={!typed.trim()} />
        </View>
      </View>
    </Modal>
  );
}

function Viewfinder({ onCode }: { onCode: (code: string) => void }) {
  if (!Camera) {
    return (
      <View className="flex-1 items-center justify-center p-margin">
        <Text className="text-center text-[17px] text-foreground">The camera scanner is being added to this phone.</Text>
        <Text className="mt-stack text-center text-[15px] text-muted-foreground">Close and reopen the app in a few minutes. Until then, type the code or use a handheld scanner.</Text>
      </View>
    );
  }
  return <LiveCamera onCode={onCode} />;
}

function LiveCamera({ onCode }: { onCode: (code: string) => void }) {
  const cam = Camera as NonNullable<typeof Camera>;
  const [permission, request] = cam.useCameraPermissions();
  const [done, setDone] = useState(false);
  if (!permission) return <View className="flex-1" />;
  if (!permission.granted) {
    return (
      <View className="flex-1 items-center justify-center gap-item p-margin">
        <Text className="text-center text-[17px] font-semibold text-foreground">Scan with the camera</Text>
        <Text className="text-center text-[15px] text-muted-foreground">
          {permission.canAskAgain ? "The camera reads product barcodes and IMEI numbers so you do not have to type them." : "Camera access is off for this app. Turn it on in the phone's settings, or type the code below."}
        </Text>
        {permission.canAskAgain ? <Btn label="Continue" onPress={() => void request()} /> : null}
      </View>
    );
  }
  return (
    <cam.CameraView
      style={{ flex: 1 }}
      facing="back"
      barcodeScannerSettings={{ barcodeTypes: ["ean13", "ean8", "upc_a", "upc_e", "code128", "code39", "code93", "itf14", "codabar", "qr", "datamatrix"] }}
      onBarcodeScanned={
        done
          ? undefined
          : ({ data }) => {
              setDone(true);
              onCode(data);
            }
      }
    />
  );
}
