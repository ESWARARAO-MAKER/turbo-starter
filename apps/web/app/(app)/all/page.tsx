import { TaskScreen } from "../../../components/task-screen";

export default function AllPage() {
  return <TaskScreen title="All tasks" filters={{ view: "all" }} />;
}
