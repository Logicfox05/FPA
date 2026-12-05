import { useMutation, useQueryClient } from "@tanstack/react-query";
import { postPurgeMyData } from "../endpoints/me/purge_POST.schema";
import { MY_DATA_QUERY_KEY } from "./useMyData";
import { CIRCLE_OVERVIEW_QUERY_KEY } from "./useCircleOverview";

export const usePurgeMyData = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postPurgeMyData,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: MY_DATA_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: CIRCLE_OVERVIEW_QUERY_KEY });
    },
  });
};
