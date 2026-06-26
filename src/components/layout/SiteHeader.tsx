import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Menu, X, ArrowUpRight, LogOut, LayoutDashboard } from "lucide-react";
import { Logo } from "@/components/site/Logo";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

const primary = [
  { to: "/services", label: "Services" },
  { to: "/why-apex", label: "Why Apex" },
  { to: "/build", label: "Build Solution" },
  { to: "/pricing", label: "Pricing" },
  { to: "/resources", label: "Knowledge" },
] as const;

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/" });
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled
          ? "border-b border-white/[0.06] bg-background/80 backdrop-blur-xl"
          : "border-b border-transparent"
      }`}
    >
      <div className="container-page flex h-16 items-center justify-between md:h-20">
        <Logo />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {primary.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="rounded-md px-3 py-2 text-sm font-medium text-silver/80 transition-colors hover:text-silver-bright"
              activeProps={{ className: "text-silver-bright" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {isAuthenticated ? (
            <>
              <Link
                to="/portal"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-4 py-2 text-sm font-medium text-silver-bright transition-colors hover:bg-white/[0.04]"
              >
                <LayoutDashboard className="h-4 w-4" /> Portal
              </Link>
              <button
                type="button"
                onClick={signOut}
                aria-label="Sign out"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-silver-dim transition-colors hover:bg-white/[0.04] hover:text-silver-bright"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/auth"
                className="px-3 text-sm font-medium text-silver/70 transition-colors hover:text-silver-bright"
              >
                Sign in
              </Link>
              <Link
                to="/auth"
                className="rounded-full border border-white/10 px-4 py-2 text-sm font-semibold text-silver-bright transition-all hover:bg-white/[0.04]"
              >
                Register
              </Link>
            </>
          )}
          <Link
            to="/demo"
            className="group inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-[0_0_30px_-8px_oklch(0.62_0.215_252_/_0.7)] transition-all duration-300 hover:shadow-[0_0_40px_-6px_oklch(0.62_0.215_252_/_0.9)] hover:-translate-y-0.5"
          >
            Book a demo
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>

        <button
          type="button"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-white/10 bg-surface/60 text-silver-bright lg:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="lg:hidden">
          <div className="container-page border-t border-white/[0.06] py-6">
            <nav className="flex flex-col gap-1" aria-label="Mobile">
              {primary.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setOpen(false)}
                  className="rounded-md px-3 py-3 text-base font-medium text-silver hover:bg-white/[0.04] hover:text-silver-bright"
                >
                  {item.label}
                </Link>
              ))}
              <div className="my-3 hairline" />
              {isAuthenticated ? (
                <>
                  <Link
                    to="/portal"
                    onClick={() => setOpen(false)}
                    className="rounded-md px-3 py-3 text-base font-medium text-silver hover:bg-white/[0.04]"
                  >
                    Client portal
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      void signOut();
                    }}
                    className="rounded-md px-3 py-3 text-left text-base font-medium text-silver hover:bg-white/[0.04]"
                  >
                    Sign out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/auth"
                    onClick={() => setOpen(false)}
                    className="rounded-md px-3 py-3 text-base font-medium text-silver hover:bg-white/[0.04]"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/auth"
                    onClick={() => setOpen(false)}
                    className="rounded-md px-3 py-3 text-base font-medium text-silver hover:bg-white/[0.04]"
                  >
                    Register
                  </Link>
                </>
              )}
              <Link
                to="/demo"
                onClick={() => setOpen(false)}
                className="mt-2 inline-flex items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-base font-semibold text-primary-foreground"
              >
                Book a demo
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
