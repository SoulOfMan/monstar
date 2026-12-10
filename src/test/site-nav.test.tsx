import { fireEvent, render, screen, cleanup, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ComponentProps } from "react";
import { SiteNav } from "@/components/site/site-nav";

let pathname = "/";
vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, activeProps: _activeProps, ...props }: ComponentProps<"a"> & { to: string; activeProps?: unknown }) => <a href={to} {...props} />,
  useRouterState: ({ select }: { select: (state: { location: { pathname: string } }) => unknown }) => select({ location: { pathname } }),
}));
vi.mock("@/lib/site-query", () => ({ useSite: () => ({ text: () => "" }), useLocked: () => false }));
vi.mock("@/components/site/social-links", () => ({ SocialLinks: () => null }));

afterEach(() => { cleanup(); pathname = "/"; });

describe("Resources navigation", () => {
  it("opens without locking the document and hiding the sticky scrolling stage", async () => {
    render(<SiteNav tone="hero" />);
    fireEvent.keyDown(screen.getByRole("button", { name: "Resources" }), { key: "Enter" });
    await screen.findByRole("menu");
    expect(document.body.hasAttribute("data-scroll-locked")).toBe(false);
    expect(document.body.style.pointerEvents).not.toBe("none");
    expect(screen.getByRole("menuitem", { name: "Downloads" })).toHaveAttribute("href", "/downloads");
  });

  it("marks the current page, and Resources while one of its pages is open", () => {
    pathname = "/tips";
    render(<SiteNav />);
    expect(screen.getByRole("button", { name: "Resources" })).toHaveAttribute("data-active", "true");
    pathname = "/bio";
    cleanup();
    render(<SiteNav />);
    expect(screen.getByRole("link", { name: "Bio" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "Resources" })).not.toHaveAttribute("data-active");
  });

  it("keeps Join one tap away and opens a full menu with every page and the Join button", () => {
    render(<SiteNav />);
    expect(screen.getAllByRole("link", { name: "Join" })).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    const menu = screen.getByRole("dialog", { name: "Menu" });
    for (const name of ["Downloads", "Tutorials", "Tips", "Motivation", "Mix & Master", "Bio", "Fan map", "Join"]) {
      expect(within(menu).getByRole("link", { name })).toBeInTheDocument();
    }
    fireEvent.click(within(menu).getByRole("link", { name: "Bio" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
