import { useEffect, useRef, useState, type ImgHTMLAttributes, type ReactNode } from "react";

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & { src?: string | null; fallback: ReactNode };

/**
 * A lazy picture with a loading skeleton and a fallback.
 * - While the file downloads the image shows a shimmering placeholder (`.img-skeleton`), so the space never
 *   looks empty or jumps; it stops once the file has decoded.
 * - If the file fails, `fallback` replaces the browser's broken-image icon.
 * Server-rendered images can load or fail before the page is interactive, so both states are also read from the
 * element on mount, not only from its events. Images are lazy unless the caller asks for `loading="eager"`.
 */
export function FallbackImage({ fallback, src, className = "", loading = "lazy", decoding = "async", ...props }: Props) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const element = image.current;
    setFailed(Boolean(element && element.complete && element.naturalWidth === 0 && element.currentSrc !== ""));
    setLoaded(Boolean(element && element.complete && element.naturalWidth > 0));
  }, [src]);
  if (failed || !src) return <>{fallback}</>;
  return (
    <img
      ref={image}
      src={src}
      loading={loading}
      decoding={decoding}
      {...props}
      className={`img-skeleton ${className}`}
      data-loaded={loaded}
      onLoad={(event) => {
        setLoaded(true);
        props.onLoad?.(event);
      }}
      onError={(event) => {
        setFailed(true);
        props.onError?.(event);
      }}
    />
  );
}
