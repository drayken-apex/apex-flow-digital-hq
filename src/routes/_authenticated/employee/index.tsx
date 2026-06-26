import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/employee/")({
  component: () => (
    <div className="rounded-2xl surface-card p-8">
      <h1 className="font-display text-xl font-semibold text-silver-bright">Welcome, team.</h1>
      <p className="mt-2 text-sm text-silver-dim">Jump into your assigned work.</p>
      <Link to="/employee/projects" className="mt-4 inline-flex rounded-full bg-primary px-4 py-2 text-sm text-[#08111c]">
        View my projects
      </Link>
    </div>
  ),
});
