import { useMutation, useQueryClient } from "@tanstack/react-query";
import { postReportLocation } from "../endpoints/location/report_POST.schema";
import { CIRCLE_OVERVIEW_QUERY_KEY } from "./useCircleOverview";

export const useReportLocation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postReportLocation,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CIRCLE_OVERVIEW_QUERY_KEY });
    },
  });
};
