import { StatusCard } from "../../components/status-card";

export default function HomePage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">APP_NAME_PLACEHOLDER</h1>
      <p className="text-muted">
        Your project is running. Edit <code>apps/web/app/(app)/page.tsx</code> to change this page.
      </p>
      <StatusCard />
    </div>
  );
}
