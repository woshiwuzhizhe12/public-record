import type { Metadata } from "next";
import { HighViewsView } from "@/components/high-views-view";

export const metadata: Metadata = {
  title: "High-view posts",
};

export default function HighViewsPage() {
  return <HighViewsView />;
}
