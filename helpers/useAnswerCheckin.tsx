import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getDevicePosition } from "./getDevicePosition";
import { postReportLocation } from "../endpoints/location/report_POST.schema";
import { CIRCLE_OVERVIEW_QUERY_KEY } from "./useCircleOverview";

/**
 * Answers a check-in request by sharing a single current location (kind
 * "checkin"). The backend accepts it even when continuous sharing is off and
 * clears the pending request — a consensual pull, not passive tracking.
 */
export const useAnswerCheckin = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const pos = await getDevicePosition();
      return postReportLocation({
        latitude: pos.latitude,
        longitude: pos.longitude,
        accuracyMeters: pos.accuracyMeters,
        batteryPercent: pos.batteryPercent,
        kind: "checkin",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CIRCLE_OVERVIEW_QUERY_KEY });
    },
  });
};
