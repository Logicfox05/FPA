import { useQuery } from "@tanstack/react-query";
import { getVerificationConsent } from "../endpoints/verification/consent_GET.schema";

export const VERIFICATION_CONSENT_QUERY_KEY = ["verification", "consent"] as const;

export const useVerificationConsent = () => {
  return useQuery({
    queryKey: VERIFICATION_CONSENT_QUERY_KEY,
    queryFn: () => getVerificationConsent(),
  });
};
