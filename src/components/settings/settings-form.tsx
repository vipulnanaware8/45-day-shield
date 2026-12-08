"use client";

import { useState } from "react";
import { useStore } from "@/components/store-provider";
import { LoadingState } from "@/components/ui/page-states";

import { SettingsFields } from "./settings-fields";

export function SettingsForm() {
  const { data, ready } = useStore();
  const [message, setMessage] = useState("");
  if (!ready) return <LoadingState label="Loading settings…" />;
  return (
    <>
      {/* Re-mount the fields when stored settings change elsewhere (e.g. sample data loaded). */}
      <SettingsFields
        key={JSON.stringify(data.settings)}
        initial={data.settings}
        onSaved={setMessage}
      />
      <p
        role="status"
        aria-live="polite"
        className="mt-4 text-sm text-emerald-800 dark:text-emerald-400"
      >
        {message}
      </p>
    </>
  );
}
