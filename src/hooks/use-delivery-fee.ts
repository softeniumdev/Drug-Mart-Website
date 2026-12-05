"use client";

import { useEffect, useMemo, useState } from "react";
import type { CartItem } from "@/types";
import {
  computeDeliveryFee,
  fetchDeliveryConfig,
  type DeliveryConfig,
} from "@/services/api/orders";

/** Delivery fee for the current cart, using the same rule the order API charges. */
export function useDeliveryFee(items: CartItem[], subtotal: number) {
  const pharmacyId = useMemo(() => {
    const ids = Array.from(
      new Set(items.map((i) => i.pharmacyId).filter(Boolean))
    ) as string[];
    return ids.length === 1 ? ids[0] : null;
  }, [items]);

  // Remember which pharmacy the loaded config belongs to; loading is derived from that.
  const requestKey = pharmacyId ?? "__default__";
  const [loaded, setLoaded] = useState<{
    key: string;
    config: DeliveryConfig | null;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchDeliveryConfig(pharmacyId).then((result) => {
      if (!cancelled) setLoaded({ key: requestKey, config: result });
    });
    return () => {
      cancelled = true;
    };
  }, [pharmacyId, requestKey]);

  const isLoading = loaded?.key !== requestKey;
  const config = isLoading ? null : loaded?.config ?? null;

  const deliveryFee = computeDeliveryFee(config, subtotal);
  const amountForFreeDelivery =
    config &&
    !config.isFreeDeliveryAll &&
    config.enableFreeDeliveryThreshold &&
    config.minOrderForFreeDelivery > subtotal
      ? config.minOrderForFreeDelivery - subtotal
      : 0;

  return { config, deliveryFee, amountForFreeDelivery, isLoading, pharmacyId };
}
