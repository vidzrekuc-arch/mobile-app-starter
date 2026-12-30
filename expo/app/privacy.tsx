import { ScrollView, View } from "react-native";

import { PrivacyText } from "@/components/shop/PrivacyText";
import { useScreenPadding } from "@/components/shop/ui";

export default function PrivacyScreen() {
  const pad = useScreenPadding();
  return (
    <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={pad}>
      <View className="px-margin">
        <PrivacyText />
      </View>
    </ScrollView>
  );
}
