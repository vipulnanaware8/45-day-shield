"use client";

import { FlaskConical } from "lucide-react";
import { useRouter } from "next/navigation";
import { useStore } from "@/components/store-provider";
import { PRIMARY_BUTTON } from "./styles";

/** Loads the demo dataset and opens the dashboard — first value in one click. */
export function TrySampleButton({ label = "Try with sample data" }: { label?: string }) {
  const { loadSample, ready } = useStore();
  const router = useRouter();
  return (
    <button
      type="button"
      className={PRIMARY_BUTTON}
      disabled={!ready}
      onClick={() => {
        loadSample();
        router.push("/dashboard");
      }}
    >
      <FlaskConical aria-hidden="true" className="h-4 w-4" />
      {label}
    </button>
  );
}
