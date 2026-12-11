import { render, screen, cleanup } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({ Link: ({ to, children, ...rest }: { to: string; children: React.ReactNode }) => <a href={to} {...rest}>{children}</a> }));
import { Donation } from "@/components/site/donation";

vi.mock("@/lib/site-query", () => ({
  useSite: () => ({ text: (key: string) => ({
    donate_url: "https://paystack.shop/pay/monstar",
    donate_button: "Donate",
    donate_heading: "Support the music",
    donate_text: "Support MonStar",
  } as Record<string, string>)[key] ?? "" }),
}));
afterEach(cleanup);

it.each([false, true])("sends people to the Donate page with compact=%s", (compact) => {
  render(<Donation compact={compact} />);
  expect(screen.getByRole("link")).toHaveAttribute("href", "/donate");
});