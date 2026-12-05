import { useMutation, useQueryClient } from "@tanstack/react-query";
import { postCheckinRespond } from "../endpoints/checkin/respond_POST.schema";
import { CIRCLE_OVERVIEW_QUERY_KEY } from "./useCircleOverview";

export const useCheckinRespond = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postCheckinRespond,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CIRCLE_OVERVIEW_QUERY_KEY });
    },
  });
};
