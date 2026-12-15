import { notFound } from "next/navigation";
import HandwritingSvgDemo from "@/components/ui/handwriting-svg.demo";

// Component preview for local development only; hidden on the live site.
export default function HandwritingSvgPreviewPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <HandwritingSvgDemo />;
}
