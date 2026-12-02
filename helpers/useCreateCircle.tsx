import { useMutation, useQueryClient } from "@tanstack/react-query";
import { postCreateCircle } from "../endpoints/circle/create_POST.schema";
import { CIRCLE_OVERVIEW_QUERY_KEY } from "./useCircleOverview";

export const useCreateCircle = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postCreateCircle,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CIRCLE_OVERVIEW_QUERY_KEY });
    },
  });
};
