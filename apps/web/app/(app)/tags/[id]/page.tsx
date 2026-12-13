import { TaskScreen } from "../../../../components/task-screen";

export default async function TagPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <TaskScreen title="Tag" titleFrom={{ kind: "tag", id }} filters={{ view: "all", tag: id }} />
  );
}
