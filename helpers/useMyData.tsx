import { useQuery } from "@tanstack/react-query";
import { getMyData } from "../endpoints/me/data_GET.schema";

export const MY_DATA_QUERY_KEY = ["me", "data"] as const;

export const useMyData = (enabled: boolean = true) => {
  return useQuery({
    queryKey: MY_DATA_QUERY_KEY,
    queryFn: () => getMyData(),
    enabled,
  });
};
