import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { deleteFanPins } from "@/lib/admin.functions";
import { placeName } from "@/lib/fan-location";
import { useState } from "react";
import { ConfirmDelete, EmptyState, NoMatches, SearchBox, plural, type AdminData } from "./shared";

export function PinsPanel({ pins }: { pins: AdminData["pins"] }) {
  const queryClient = useQueryClient();
  const remove = useServerFn(deleteFanPins);
  const total = pins.reduce((sum, pin) => sum + pin.count, 0);
  const onDelete = async (pin: AdminData["pins"][number]) => {
    try {
      const result = await remove({ data: { latitude: pin.latitude, longitude: pin.longitude } });
      if (!result.ok) toast.error(result.message); else toast.success("Pin removed");
    } catch { toast.error("Could not remove this pin."); }
    await Promise.all([queryClient.invalidateQueries({ queryKey: ["admin"] }), queryClient.invalidateQueries({ queryKey: ["fan-pins"] })]);
  };
  const [query, setQuery] = useState("");
  const shown = pins.filter((pin) => placeName(pin).toLowerCase().includes(query.trim().toLowerCase()));
  if (total === 0) return <EmptyState>No pins yet. A pin appears when someone joins and leaves the fan map box ticked.</EmptyState>;
  return (
    <div>
      <p className="max-w-2xl text-muted-foreground">{plural(total, "fan")} across {plural(pins.length, "place")}. Pins hold a city and country only.</p>
      <div className="mt-5 max-w-sm"><SearchBox value={query} onChange={setQuery} placeholder="Search by city or country" /></div>
      <div className="mt-6">
        {shown.length === 0 && <NoMatches onClear={() => setQuery("")} />}
        <ul className="grid gap-2 md:grid-cols-2">
          {shown.map((pin) => (
            <li key={`${pin.latitude},${pin.longitude}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-lg border border-border bg-card px-4 py-3">
              <div className="min-w-0">
                <p className="truncate font-medium text-foreground">{placeName(pin)}</p>
                <p className="text-sm text-muted-foreground">{plural(pin.count, "fan")}</p>
              </div>
              <ConfirmDelete name={placeName(pin)} onConfirm={() => void onDelete(pin)} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
