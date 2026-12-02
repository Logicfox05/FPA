import { useMutation, useQueryClient } from "@tanstack/react-query";
import { postJoinCircle } from "../endpoints/circle/join_POST.schema";
import { CIRCLE_OVERVIEW_QUERY_KEY } from "./useCircleOverview";

export const useJoinCircle = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postJoinCircle,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CIRCLE_OVERVIEW_QUERY_KEY });
    },
  });
};
