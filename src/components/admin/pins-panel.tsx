import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { deleteFanPins } from "@/lib/admin.functions";
import { placeName } from "@/lib/fan-location";
import { ConfirmDelete, type AdminData } from "./shared";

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
  return (
    <div>
      <p className="text-muted-foreground">
        {total === 0 ? "No pins yet. A pin appears when someone joins and leaves the fan map box ticked." : `${total} ${total === 1 ? "fan" : "fans"} across ${pins.length} ${pins.length === 1 ? "place" : "places"}. Pins hold a city and country only.`}
      </p>
      {pins.length > 0 && (
        <ul className="mt-10 border-t border-border">
          {pins.map((pin) => (
            <li key={`${pin.latitude},${pin.longitude}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-border py-4">
              <div className="min-w-0">
                <p className="truncate text-lg text-foreground">{placeName(pin)}</p>
                <p className="text-sm text-muted-foreground">{pin.count} {pin.count === 1 ? "fan" : "fans"}</p>
              </div>
              <ConfirmDelete name={placeName(pin)} onConfirm={() => void onDelete(pin)} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
