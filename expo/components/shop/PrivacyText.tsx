import { View } from "react-native";

import { Text } from "@/components/ui/Text";

const PARTS: [string, string][] = [
  ["Who this app is for", "This app is the private shop system of MAKARIOUS GADGETS. Only the shop owner and the staff the owner adds can sign in."],
  ["What it keeps about staff", "Your name, email address, phone number if you give one, the sales, returns and stock changes you record, and each time you confirm you are at the shop (the time, whether it succeeded, your distance from the shop and your network address)."],
  ["Your location", "Staff are asked for their location once when they start work, so the app can confirm they are at the shop. It is compared with the shop's position and not followed while you work. The owner is never asked."],
  ["The camera", "The camera is used only to read barcodes and IMEI numbers. No photos or video are saved or sent."],
  ["What it keeps about customers", "The name and phone number a customer gives for a receipt, and optionally an email and address, with what they bought, any balance they owe and the warranty on their items."],
  ["Who can see it", "The shop owner sees everything. Staff see the products and prices they need to sell, the customers, and their own sales. Nothing is sold or shared with advertisers."],
  ["Deleting your data", "You can delete your account from Settings. Your sign-in and personal details are removed; the shop's sales records are kept without your name, because the shop must keep its accounts. Customers can ask the shop to remove their details."],
  ["Questions", "Ask the shop owner, who controls the records in this app."],
];

export function PrivacyText() {
  return (
    <>
      {PARTS.map(([title, body]) => (
        <View key={title} className="mb-margin">
          <Text accessibilityRole="header" className="mb-inline text-[17px] font-semibold text-foreground">
            {title}
          </Text>
          <Text className="text-[15px] leading-[21px] text-muted-foreground">{body}</Text>
        </View>
      ))}
    </>
  );
}
