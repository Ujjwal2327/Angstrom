"use client";
import { useEffect } from "react";
import StatusPage from "@/components/StatusPage";
import { Button } from "@/components/ui/button";

export default function Error({ error, reset }) {
  useEffect(() => console.error("[App Error]", error), [error]);
  return (
    <StatusPage title="Something went wrong" text="Try again, or head back home.">
      <Button onClick={reset}>Try again</Button>
    </StatusPage>
  );
}
