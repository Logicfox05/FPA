import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getDevicePosition } from "./getDevicePosition";
import { postVerifyLocation } from "../endpoints/verification/verify_POST.schema";
import { VERIFICATION_HISTORY_QUERY_KEY } from "./useVerificationHistory";

type VerifyVars = {
  declared?: { latitude: number; longitude: number } | null;
};

/**
 * Reads the device GPS (via the browser permission prompt) and sends it for
 * verification, optionally with a user-declared location to compare against.
 */
export const useVerifyLocation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (vars: VerifyVars) => {
      const pos = await getDevicePosition();
      return postVerifyLocation({
        gps: {
          latitude: pos.latitude,
          longitude: pos.longitude,
          accuracyMeters: pos.accuracyMeters,
        },
        declared: vars.declared ?? null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: VERIFICATION_HISTORY_QUERY_KEY,
      });
    },
  });
};
