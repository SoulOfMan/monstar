import { useEffect, useRef, useState, type ImgHTMLAttributes, type ReactNode } from "react";

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & { src?: string | null; fallback: ReactNode };

/**
 * An image that shows `fallback` instead of the browser's broken-image icon when the file fails to load.
 * Server-rendered images can fail before the page is interactive, so a failure that already happened is
 * checked on mount as well as listened for.
 */
export function FallbackImage({ fallback, src, ...props }: Props) {
  const [failed, setFailed] = useState(false);
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const element = image.current;
    setFailed(Boolean(element && element.complete && element.naturalWidth === 0));
  }, [src]);
  if (failed || !src) return <>{fallback}</>;
  return <img ref={image} src={src} {...props} onError={() => setFailed(true)} />;
}
