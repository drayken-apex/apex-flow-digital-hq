import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/portal")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Apex Workspace — Apex Flow Solutions" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => <Outlet />,
});
