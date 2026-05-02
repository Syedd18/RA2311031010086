import NotificationWorkspace from "../components/NotificationWorkspace.js";

export default function PriorityPage() {
  return (
    <NotificationWorkspace
      mode="priority"
      title="Priority inbox"
      subtitle="Adjust the top-N limit and type filter to focus on the most important unread notifications first."
    />
  );
}
