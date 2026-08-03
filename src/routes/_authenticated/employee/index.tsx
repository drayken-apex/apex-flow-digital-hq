import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Briefcase, Bell, MessageSquare } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/_authenticated/employee/")({
  head: () => ({
    meta: [
      { title: "Team home — Apex Flow Solutions" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: EmployeeHome,
});

const TILES = [
  {
    to: "/employee/projects",
    icon: Briefcase,
    title: "My projects",
    body: "Every project you're assigned to, with the active milestone and what's next.",
  },
  {
    to: "/employee/messages",
    icon: MessageSquare,
    title: "Messages",
    body: "Talk with the team and the organizations you're working with.",
  },
  {
    to: "/employee/notifications",
    icon: Bell,
    title: "Notifications",
    body: "Assignments, milestone changes, and anything that needs your attention.",
  },
];

function EmployeeHome() {
  const { user } = useAuth();
  const name = (user?.email ?? "").split("@")[0];

  return (
    <div className="space-y-4">
      <div className="rounded-2xl surface-card p-8">
        <h1 className="font-display text-xl font-semibold text-silver-bright">
          Welcome{name ? `, ${name}` : ", team"}.
        </h1>
        <p className="mt-2 max-w-xl text-sm text-silver-dim">
          This is your team workspace. Start with your assigned projects — everything you need for the work is attached
          to them.
        </p>
        <Link
          to="/employee/projects"
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
        >
          View my projects
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {TILES.map((t) => (
          <Link
            key={t.to}
            to={t.to}
            className="group rounded-2xl surface-card p-5 transition-colors hover:border-primary/40"
          >
            <t.icon className="h-5 w-5 text-primary" />
            <h2 className="mt-3 font-display text-sm font-semibold text-silver-bright">{t.title}</h2>
            <p className="mt-1 text-xs text-silver-dim">{t.body}</p>
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-silver-dim group-hover:text-primary">
              Open
              <ArrowRight className="h-3 w-3" />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
