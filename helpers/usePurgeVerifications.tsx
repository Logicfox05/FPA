import { useMutation, useQueryClient } from "@tanstack/react-query";
import { postPurgeVerifications } from "../endpoints/verification/purge_POST.schema";
import { VERIFICATION_HISTORY_QUERY_KEY } from "./useVerificationHistory";

export const usePurgeVerifications = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postPurgeVerifications,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: VERIFICATION_HISTORY_QUERY_KEY,
      });
    },
  });
};
