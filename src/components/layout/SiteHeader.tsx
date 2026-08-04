import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Menu, X, ArrowUpRight, LogOut, LayoutDashboard, ChevronDown, Bell, Settings, User as UserIcon, Crown, KeyRound } from "lucide-react";
import { Logo } from "@/components/site/Logo";
import { useAuth } from "@/hooks/use-auth";
import { useRoles, getLastWorkspacePath } from "@/hooks/use-role";
import { supabase } from "@/integrations/supabase/client";

const primary = [
  { to: "/capabilities", label: "Capabilities" },
  { to: "/platform", label: "Platform" },
  { to: "/how-it-works", label: "How It Works" },
  { to: "/pricing", label: "Pricing" },
  { to: "/knowledge", label: "Knowledge" },
  { to: "/about", label: "Company" },
] as const;

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { isAuthenticated, user } = useAuth();
  const { label, isPlatformOwner, workspaceHome } = useRoles();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();

  const signOut = async () => {
    await supabase.auth.signOut();
    setMenuOpen(false);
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

  useEffect(() => {
    setMenuOpen(false);
  }, [path]);

  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [menuOpen]);

  const remembered = getLastWorkspacePath(workspaceHome);
  // Never point an owner/admin at a remembered customer-portal path.
  const workspaceTarget = remembered.startsWith(workspaceHome) ? remembered : workspaceHome;
  const isConsole = workspaceHome === "/admin";
  const workspaceLabel = isPlatformOwner ? "Owner Console" : isConsole ? "Operations Console" : "Open Workspace";
  const notificationsTo = isConsole ? "/admin/notifications" : "/portal/notifications";
  const firstName = (user?.user_metadata?.full_name as string | undefined)?.split(" ")[0]
    || user?.email?.split("@")[0]
    || "there";
  const initial = firstName.charAt(0).toUpperCase();


  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-500 ${
        scrolled
          ? "border-b border-white/[0.07] bg-background/70 backdrop-blur-2xl shadow-[0_18px_40px_-30px_oklch(0_0_0_/_0.95)]"
          : "border-b border-transparent"
      }`}
    >
      {scrolled && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-px"
          style={{
            background:
              "linear-gradient(90deg, transparent, oklch(0.62 0.215 252 / 0.5) 30%, oklch(0.96 0.004 250 / 0.5) 50%, oklch(0.62 0.215 252 / 0.5) 70%, transparent)",
          }}
        />
      )}
      <div className="container-page flex h-16 items-center justify-between md:h-20">
        <Logo />

        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Primary">
          {primary.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="nav-rule rounded-md px-3 py-2 text-[0.8125rem] font-medium tracking-[0.02em] text-silver/75 transition-colors hover:text-silver-bright"
              activeProps={{ className: "text-silver-bright" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>


        <div className="hidden items-center gap-2 lg:flex">
          {isAuthenticated ? (
            <>
              <a
                href={workspaceTarget}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-4 py-2 text-sm font-medium text-silver-bright transition-colors hover:bg-white/[0.04]"
              >
                {isPlatformOwner ? <Crown className="h-4 w-4 text-primary" /> : <LayoutDashboard className="h-4 w-4" />} {workspaceLabel}
              </a>

              <div ref={menuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((v) => !v)}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  className="inline-flex items-center gap-2 rounded-full border border-white/10 px-2 py-1.5 text-sm text-silver-bright transition-colors hover:bg-white/[0.04]"
                >
                  <span className={`grid h-7 w-7 place-items-center rounded-full text-xs font-semibold ${isPlatformOwner ? "bg-primary/30 text-primary" : "bg-white/10 text-silver-bright"}`}>
                    {isPlatformOwner ? <Crown className="h-3.5 w-3.5" /> : initial}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-silver-dim" />
                </button>
                {menuOpen && (
                  <div role="menu" className="absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-xl border border-white/10 bg-[color:var(--surface-1)] shadow-2xl backdrop-blur-xl">
                    <div className="border-b border-white/[0.06] px-4 py-3">
                      <div className="text-sm font-semibold text-silver-bright">Welcome back, {firstName}</div>
                      <div className="mt-0.5 flex items-center gap-1 text-xs text-silver-dim">
                        {isPlatformOwner && <Crown className="h-3 w-3 text-primary" />}
                        {label ?? "Signed in"}
                      </div>
                    </div>
                    <a href={workspaceTarget} className="flex items-center gap-2 px-4 py-2.5 text-sm text-silver-bright hover:bg-white/[0.04]">
                      {isPlatformOwner ? <Crown className="h-4 w-4 text-primary" /> : <LayoutDashboard className="h-4 w-4" />} {workspaceLabel}
                    </a>
                    <Link to={notificationsTo} className="flex items-center gap-2 px-4 py-2.5 text-sm text-silver-bright hover:bg-white/[0.04]">
                      <Bell className="h-4 w-4" /> Notifications
                    </Link>
                    {isPlatformOwner ? (
                      <>
                        <Link to="/admin/permissions" className="flex items-center gap-2 px-4 py-2.5 text-sm text-silver-bright hover:bg-white/[0.04]">
                          <KeyRound className="h-4 w-4" /> Permissions
                        </Link>
                        <Link to="/admin/platform-settings" className="flex items-center gap-2 px-4 py-2.5 text-sm text-silver-bright hover:bg-white/[0.04]">
                          <Settings className="h-4 w-4" /> Platform Settings
                        </Link>
                      </>
                    ) : isConsole ? (
                      <Link to="/admin/workforce" className="flex items-center gap-2 px-4 py-2.5 text-sm text-silver-bright hover:bg-white/[0.04]">
                        <UserIcon className="h-4 w-4" /> Workforce
                      </Link>
                    ) : (
                      <>
                        <Link to="/portal" className="flex items-center gap-2 px-4 py-2.5 text-sm text-silver-bright hover:bg-white/[0.04]">
                          <UserIcon className="h-4 w-4" /> Profile
                        </Link>
                        <Link to="/portal" className="flex items-center gap-2 px-4 py-2.5 text-sm text-silver-bright hover:bg-white/[0.04]">
                          <Settings className="h-4 w-4" /> Settings
                        </Link>
                      </>
                    )}

                    <button
                      onClick={signOut}
                      className="flex w-full items-center gap-2 border-t border-white/[0.06] px-4 py-2.5 text-left text-sm text-silver-dim hover:bg-white/[0.04] hover:text-silver-bright"
                    >
                      <LogOut className="h-4 w-4" /> Sign out
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <Link
              to="/auth"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-4 py-2 text-sm font-medium text-silver-bright transition-colors hover:bg-white/[0.04]"
            >
              <LayoutDashboard className="h-4 w-4" /> Portal Login
            </Link>
          )}
          <Link
            to={isConsole ? (isPlatformOwner ? "/admin/permissions" : "/admin/leads") : "/contact"}
            className="group relative isolate inline-flex items-center gap-2 overflow-hidden rounded-full px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-[0_0_30px_-8px_oklch(0.62_0.215_252_/_0.7),inset_0_1px_0_0_oklch(1_0_0_/_0.25)] transition-all duration-300 [background:linear-gradient(135deg,oklch(0.72_0.20_244),oklch(0.56_0.215_256))] hover:shadow-[0_0_46px_-6px_oklch(0.62_0.215_252_/_0.95),inset_0_1px_0_0_oklch(1_0_0_/_0.3)] hover:-translate-y-0.5"
          >
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 -translate-x-full transition-transform duration-700 ease-out group-hover:translate-x-full"
              style={{ background: "linear-gradient(100deg, transparent, oklch(1 0 0 / 0.4) 50%, transparent)" }}
            />
            <span className="relative z-10 inline-flex items-center gap-2">
              {isConsole ? (isPlatformOwner ? "Owner Controls" : "Work the Pipeline") : "Build Your Platform"}
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </span>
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
                  <div className="px-3 pb-2 text-xs uppercase tracking-wider text-silver-dim">
                    {label ?? "Signed in"}
                  </div>
                  <a
                    href={workspaceTarget}
                    onClick={() => setOpen(false)}
                    className="rounded-md px-3 py-3 text-base font-medium text-silver hover:bg-white/[0.04]"
                  >
                    {workspaceLabel}
                  </a>
                  {isPlatformOwner && (
                    <Link
                      to="/admin/platform-settings"
                      onClick={() => setOpen(false)}
                      className="rounded-md px-3 py-3 text-base font-medium text-silver hover:bg-white/[0.04]"
                    >
                      Platform Settings
                    </Link>
                  )}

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
                <Link
                  to="/auth"
                  onClick={() => setOpen(false)}
                  className="rounded-md px-3 py-3 text-base font-medium text-silver hover:bg-white/[0.04]"
                >
                  Portal Login
                </Link>
              )}
              {isConsole ? (
                <Link
                  to={isPlatformOwner ? "/admin/permissions" : "/admin/leads"}
                  onClick={() => setOpen(false)}
                  className="mt-2 inline-flex items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-base font-semibold text-primary-foreground"
                >
                  {isPlatformOwner ? "Owner Controls" : "Work the Pipeline"}
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              ) : (
                <Link
                  to="/contact"
                  onClick={() => setOpen(false)}
                  className="mt-2 inline-flex items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-base font-semibold text-primary-foreground"
                >
                  Build Your Platform
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              )}

            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
