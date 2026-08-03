import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowLeft, Crown } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { usePermissions } from "@/hooks/use-permissions";
import { filterNavGroups, type NavGroup } from "@/lib/workspace-nav";

type Props = {
  groups: NavGroup[];
  eyebrow: string;
  title: string;
};

/**
 * Role-aware workspace navigation. Owner-only destinations are hidden from
 * everyone else, and permission-gated sections only appear for roles the
 * Platform Owner has granted them to.
 */
export function WorkspaceSidebar({ groups, eyebrow, title }: Props) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { can, isPlatformOwner } = usePermissions();
  const { state } = useSidebar();
  const collapsed = state === "collapsed";

  const visible = filterNavGroups(groups, { isOwner: isPlatformOwner, can });

  const isActive = (to: string, exact?: boolean) => (exact ? path === to : path.startsWith(to));

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-2 px-2 py-1.5">
          {isPlatformOwner ? <Crown className="h-4 w-4 shrink-0 text-primary" /> : null}
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-[10px] uppercase tracking-[0.18em] text-muted-foreground">{eyebrow}</p>
              <p className="truncate font-display text-sm font-semibold">{title}</p>
            </div>
          )}
        </div>
      </SidebarHeader>
      <SidebarContent>
        {visible.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => (
                  <SidebarMenuItem key={item.to}>
                    <SidebarMenuButton asChild isActive={isActive(item.to, item.exact)} tooltip={item.label}>
                      <Link to={item.to} className="flex items-center gap-2">
                        <item.icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Return to website">
              <Link to="/" className="flex items-center gap-2">
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <span className="truncate">Return to website</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
