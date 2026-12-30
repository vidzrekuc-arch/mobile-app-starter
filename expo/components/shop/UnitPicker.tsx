import { useEffect, useState } from "react";
import { View } from "react-native";

import { listSellableUnits } from "@/lib/api.gen";
import type { CatalogProduct, SellableUnit } from "@/lib/cart";
import { errorText, money } from "@/lib/shop";

import { Scanner } from "./Scanner";
import { Btn, Empty, Failed, ListSkeleton, Row, SearchField, Sheet } from "./ui";

interface Props {
  product: CatalogProduct | null;
  /** Devices already in the cart. */
  taken: string[];
  onClose: () => void;
  onPick: (unit: SellableUnit) => void;
}

/** Every phone is sold as one exact device: the seller picks or scans its IMEI. */
export function UnitPicker({ product, taken, onClose, onPick }: Props) {
  const [units, setUnits] = useState<SellableUnit[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [scanning, setScanning] = useState(false);
  const id = product?.id;

  const load = () => {
    if (!id) return;
    setUnits(null);
    setError(null);
    listSellableUnits({ productId: id })
      .then((r) => setUnits(r.units))
      .catch((e) => setError(errorText(e, "The devices could not be loaded.")));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [id]);
  useEffect(() => setQ(""), [id]);

  const needle = q.trim().toLowerCase();
  const shown = (units ?? []).filter((u) => !taken.includes(u.id) && (!needle || [u.imei1, u.imei2, u.serialNumber].some((v) => v?.toLowerCase().includes(needle))));

  return (
    <Sheet visible={product !== null} title={product?.name ?? ""} onClose={onClose}>
      <View className="-mx-inset">
        <SearchField value={q} onChangeText={setQ} placeholder="Find by IMEI or serial number" onScan={() => setScanning(true)} />
        {error ? (
          <Failed message={error} onRetry={load} />
        ) : units === null ? (
          <ListSkeleton rows={4} />
        ) : shown.length === 0 ? (
          <Empty title={needle ? "No device matches" : "None left to sell"} detail={needle ? "Check the number against the box." : "Every one of these is sold, reserved or already in the cart."} />
        ) : (
          <View className="mx-inset overflow-hidden rounded-card bg-card">
            {shown.map((u, i) => (
              <Row
                key={u.id}
                title={[u.storage, u.colour].filter(Boolean).join(" · ") || "Device"}
                code={[u.imei1 ? `IMEI ${u.imei1}` : null, u.imei2 ? `IMEI2 ${u.imei2}` : null, u.serialNumber ? `S/N ${u.serialNumber}` : null].filter(Boolean).join("\n")}
                right={money(u.sellingPrice)}
                onPress={() => onPick(u)}
                last={i === shown.length - 1}
              />
            ))}
          </View>
        )}
        <View className="mx-inset mt-item">
          <Btn label="Scan the IMEI" kind="tinted" icon="barcode.viewfinder" onPress={() => setScanning(true)} />
        </View>
      </View>
      <Scanner
        visible={scanning}
        title="Scan the IMEI"
        onClose={() => setScanning(false)}
        onCode={(code) => {
          setScanning(false);
          const match = (units ?? []).find((u) => [u.imei1, u.imei2, u.serialNumber].includes(code));
          if (match && !taken.includes(match.id)) onPick(match);
          else setQ(code);
        }}
      />
    </Sheet>
  );
}
