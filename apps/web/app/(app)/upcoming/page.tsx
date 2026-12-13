import { TaskScreen } from "../../../components/task-screen";

export default function UpcomingPage() {
  return <TaskScreen title="Upcoming" filters={{ view: "upcoming" }} />;
}
