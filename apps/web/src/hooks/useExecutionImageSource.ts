import type { SyntheticEvent } from "react";

function isCurrentImageEvent(
  event: SyntheticEvent<HTMLImageElement>,
  source: string | undefined,
): boolean {
  return (
    typeof source === "string" &&
    source.length > 0 &&
    event.currentTarget.getAttribute("src") === source
  );
}

/** Image sources load directly from the local server; the hook only guards stale load events. */
export function useExecutionImageSource(source: string | undefined) {
  return {
    ref: undefined,
    src: source,
    error: false,
    intrinsicProps: {},
    onLoad: (event: SyntheticEvent<HTMLImageElement>) => isCurrentImageEvent(event, source),
    onError: (event: SyntheticEvent<HTMLImageElement>) => isCurrentImageEvent(event, source),
  };
}
