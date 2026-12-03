import { createFileRoute } from "@tanstack/react-router";
import CanvasLibraryView from "~/components/canvas/CanvasLibraryView";

export const Route = createFileRoute("/_chat/canvas/")({
  component: CanvasLibraryView,
});
