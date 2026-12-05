import { useMutation, useQueryClient } from "@tanstack/react-query";
import { postVerificationConsent } from "../endpoints/verification/consent_POST.schema";
import { VERIFICATION_CONSENT_QUERY_KEY } from "./useVerificationConsent";

export const useSetVerificationConsent = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postVerificationConsent,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: VERIFICATION_CONSENT_QUERY_KEY,
      });
    },
  });
};
