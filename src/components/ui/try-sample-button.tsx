"use client";

import { FlaskConical } from "lucide-react";
import { useRouter } from "next/navigation";
import { useStore } from "@/components/store-provider";
import { ConfirmButton } from "./confirm-button";
import { PRIMARY_BUTTON } from "./styles";

/**
 * Loads the demo dataset and opens the dashboard — first value in one click. If the user
 * already has invoices, it asks first, because the sample replaces them.
 */
export function TrySampleButton({ label = "Try with sample data" }: { label?: string }) {
  const { data, loadSample, ready } = useStore();
  const router = useRouter();
  const count = data.invoices.length;
  return (
    <ConfirmButton
      className={PRIMARY_BUTTON}
      disabled={!ready}
      requireConfirmation={count > 0}
      question={`Replace your ${count} invoice${count === 1 ? "" : "s"} with the sample data?`}
      confirmLabel="Replace with sample"
      onConfirm={() => {
        loadSample();
        router.push("/dashboard");
      }}
    >
      <FlaskConical aria-hidden="true" className="h-4 w-4" />
      {label}
    </ConfirmButton>
  );
}
