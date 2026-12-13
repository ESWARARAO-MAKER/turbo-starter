import { TaskScreen } from "../../../../components/task-screen";

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <TaskScreen
      title="Project"
      titleFrom={{ kind: "project", id }}
      filters={{ view: "all", project: id }}
    />
  );
}
