import { Link } from "@tanstack/react-router";
import { ChevronDown, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { navLinks } from "@/lib/site-content";

export function HeroNav() {
  return (
    <nav aria-label="Main" className="flex items-center gap-2 md:gap-5">
      {navLinks.filter((link) => link.to === "/downloads").map((link) => (
        <Button key={link.to} asChild variant="ghost" className="hero-nav-link hidden sm:inline-flex">
          <Link to={link.to}>{link.label}</Link>
        </Button>
      ))}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="hero-nav-link" aria-label="Resources">
            <span className="hidden sm:inline">Resources</span>
            <ChevronDown className="hidden sm:block" />
            <Menu className="sm:hidden" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={12} className="w-48 bg-background text-foreground">
          {navLinks.filter((link) => link.to !== "/join").map((link) => (
            <DropdownMenuItem key={link.to} asChild className="py-3">
              <Link to={link.to}>{link.label}</Link>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {navLinks.filter((link) => link.to === "/bio" || link.to === "/join").map((link) => (
        <Button key={link.to} asChild variant="ghost" className={link.to === "/join" ? "hero-nav-link hero-join" : "hero-nav-link hidden sm:inline-flex"}>
          <Link to={link.to}>{link.label}</Link>
        </Button>
      ))}
    </nav>
  );
}