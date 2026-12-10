import { fireEvent, render, screen, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ComponentProps } from "react";
import { SiteNav } from "@/components/site/site-nav";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, activeProps: _activeProps, ...props }: ComponentProps<"a"> & { to: string; activeProps?: unknown }) => <a href={to} {...props} />,
}));
vi.mock("@/lib/site-query", () => ({ useSite: () => ({ text: () => "" }), useLocked: () => false }));
vi.mock("@/components/site/social-links", () => ({ SocialLinks: () => null }));

afterEach(cleanup);

describe("Resources navigation", () => {
  it("opens without locking the document and hiding the sticky scrolling stage", async () => {
    render(<SiteNav tone="hero" />);
    fireEvent.keyDown(screen.getByRole("button", { name: "Resources" }), { key: "Enter" });
    await screen.findByRole("menu");
    expect(document.body.hasAttribute("data-scroll-locked")).toBe(false);
    expect(document.body.style.pointerEvents).not.toBe("none");
    expect(screen.getByRole("menuitem", { name: "Downloads" })).toHaveAttribute("href", "/downloads");
  });
});