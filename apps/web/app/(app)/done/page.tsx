import { TaskScreen } from "../../../components/task-screen";

export default function DonePage() {
  return <TaskScreen title="Done" filters={{ view: "done" }} />;
}
