import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getDevicePosition } from "./getDevicePosition";
import { postReportLocation } from "../endpoints/location/report_POST.schema";
import { CIRCLE_OVERVIEW_QUERY_KEY } from "./useCircleOverview";

/**
 * One-tap SOS: reads the device's location and posts it as an `sos` location,
 * which the backend accepts even when continuous sharing is off (the tap itself
 * is the consent). The whole circle then sees the alert.
 */
export const useSendSos = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const pos = await getDevicePosition();
      return postReportLocation({
        latitude: pos.latitude,
        longitude: pos.longitude,
        accuracyMeters: pos.accuracyMeters,
        batteryPercent: pos.batteryPercent,
        kind: "sos",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CIRCLE_OVERVIEW_QUERY_KEY });
    },
  });
};
