import { useQuery } from "@tanstack/react-query";
import { getVerificationHistory } from "../endpoints/verification/history_GET.schema";

export const VERIFICATION_HISTORY_QUERY_KEY = [
  "verification",
  "history",
] as const;

export const useVerificationHistory = (enabled: boolean = true) => {
  return useQuery({
    queryKey: VERIFICATION_HISTORY_QUERY_KEY,
    queryFn: () => getVerificationHistory(),
    enabled,
  });
};
