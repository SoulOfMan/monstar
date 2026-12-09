import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { getAdminData } from "@/lib/admin.functions";

export const Route = createFileRoute("/admin-qa-tmp")({
  ssr: false,
  component: () => {
    const load = useServerFn(getAdminData);
    const [out, setOut] = useState("idle");
    return (
      <div>
        <button onClick={() => { load().then((r) => setOut("OK " + JSON.stringify(r).slice(0, 200))).catch((e: unknown) => setOut("ERR " + String(e))); }}>call</button>
        <pre data-testid="out">{out}</pre>
      </div>
    );
  },
});
