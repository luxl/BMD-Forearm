import { useServerEventsR } from "./server-events-hook.ts";
import {
  DoubleEnergyImage,
  DoubleEnergyImageSchema,
} from "@schema/protocol/scan-schema.ts";
import { useEffect, useState } from "react";

export const useRealtimeImage = (): DoubleEnergyImage | undefined => {
  const event$ = useServerEventsR(
    "double-energy-image",
    DoubleEnergyImageSchema
  );
  const [image, setImage] = useState<DoubleEnergyImage>();

  useEffect(() => {
    const s = event$.subscribe({
      next(v) {
        setImage(v);
      },
    });
    return () => s.unsubscribe();
  }, [event$]);

  return image;
};
