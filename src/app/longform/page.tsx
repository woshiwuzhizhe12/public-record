import type { Metadata } from "next";
import { LongformView } from "@/components/longform-view";

export const metadata: Metadata = {
  title: "Long essays",
};

export default function LongformPage() {
  return <LongformView />;
}
