import { useMutation, useQueryClient } from "@tanstack/react-query";
import { postToggleSharing } from "../endpoints/sharing/toggle_POST.schema";
import { CIRCLE_OVERVIEW_QUERY_KEY } from "./useCircleOverview";

export const useToggleSharing = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postToggleSharing,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CIRCLE_OVERVIEW_QUERY_KEY });
    },
  });
};
