import { useLocalSearchParams } from "expo-router";
import { FlatList, RefreshControl, View } from "react-native";

import { Empty, Failed, ListSkeleton, useScreenPadding } from "@/components/shop/ui";
import { Text } from "@/components/ui/Text";
import { listActivity } from "@/lib/api.gen";
import { dateTime, label } from "@/lib/shop";
import { useLoad } from "@/lib/useLoad";

export default function ActivityScreen() {
  const { userId } = useLocalSearchParams<{ userId?: string }>();
  const pad = useScreenPadding();
  const list = useLoad(() => listActivity({ userId: userId || undefined }), [userId]);
  const rows = list.data?.entries ?? [];
  return (
    <FlatList
      className="flex-1 bg-background"
      data={rows}
      keyExtractor={(e) => e.id}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={pad}
      refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={() => void list.refresh()} />}
      ListHeaderComponent={list.loading ? <ListSkeleton /> : list.error && !list.data ? <Failed message={list.error} onRetry={() => void list.reload()} /> : undefined}
      ListEmptyComponent={list.loading || list.error ? undefined : <Empty title="Nothing recorded yet" detail="Every sale, refund, stock change and edit is written here with who did it." />}
      renderItem={({ item }) => (
        <View className="mx-inset mb-stack rounded-card bg-card p-inset">
          <View className="flex-row items-start justify-between gap-item">
            <Text className="flex-1 text-[17px] font-semibold text-foreground">
              {label(item.action)} · {label(item.entity)}
            </Text>
          </View>
          <Text className="text-[13px] text-muted-foreground">
            {item.userName} · {dateTime(item.createdAt)}
          </Text>
          {item.before ? (
            <View className="mt-stack">
              <Text className="text-[13px] font-semibold text-muted-foreground">Before</Text>
              <Text className="text-[15px] text-foreground">{item.before}</Text>
            </View>
          ) : null}
          {item.after ? (
            <View className="mt-stack">
              <Text className="text-[13px] font-semibold text-muted-foreground">{item.before ? "After" : "Details"}</Text>
              <Text className="text-[15px] text-foreground">{item.after}</Text>
            </View>
          ) : null}
        </View>
      )}
    />
  );
}
