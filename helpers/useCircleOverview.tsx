import { useQuery } from "@tanstack/react-query";
import { getCircleOverview } from "../endpoints/circle/overview_GET.schema";

export const CIRCLE_OVERVIEW_QUERY_KEY = ["circle", "overview"] as const;

/**
 * @param live while true (the viewer is actively sharing and watching the map)
 * the circle refreshes on a short timer so family movement shows up live. When
 * the viewer is not sharing, it only refetches on window focus and after their
 * own actions, so an idle tab never keeps the database awake.
 */
export const useCircleOverview = (live: boolean = false) => {
  return useQuery({
    queryKey: CIRCLE_OVERVIEW_QUERY_KEY,
    queryFn: () => getCircleOverview(),
    refetchInterval: live ? 20 * 1000 : false,
    refetchOnWindowFocus: true,
  });
};
