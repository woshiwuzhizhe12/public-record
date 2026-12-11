import type { Metadata } from "next";
import { ClassicsView } from "@/components/classics-view";

export const metadata: Metadata = {
  title: "Classics",
};

export default function ClassicsPage() {
  return <ClassicsView />;
}
