import { Skeleton } from "@/components/ui/skeleton";

/** Shown by the router only when a page takes noticeably long to load; mirrors a page's title block and card grid. */
export function PageSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading" className="mx-auto min-h-screen max-w-6xl px-6 pb-16 pt-32 md:px-12">
      <Skeleton className="h-16 w-2/3 max-w-md md:h-24" />
      <Skeleton className="mt-6 h-5 w-full max-w-xl" />
      <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="aspect-[4/3] rounded-lg" />)}
      </div>
    </div>
  );
}
