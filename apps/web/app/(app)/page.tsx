import { TaskScreen } from "../../components/task-screen";

export default function TodayPage() {
  return <TaskScreen title="Today" filters={{ view: "today" }} />;
}
