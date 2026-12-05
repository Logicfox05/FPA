import { useMutation, useQueryClient } from "@tanstack/react-query";
import { postCheckinRequest } from "../endpoints/checkin/request_POST.schema";
import { CIRCLE_OVERVIEW_QUERY_KEY } from "./useCircleOverview";

export const useCheckinRequest = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postCheckinRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CIRCLE_OVERVIEW_QUERY_KEY });
    },
  });
};
