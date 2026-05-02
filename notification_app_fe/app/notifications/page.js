import NotificationWorkspace from "../components/NotificationWorkspace.js";

export default function NotificationsPage() {
  return (
    <NotificationWorkspace
      mode="all"
      title="All notifications"
      subtitle="Browse the full notification feed, filter by type, and track which items have already been viewed."
    />
  );
}
