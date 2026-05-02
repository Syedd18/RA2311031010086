"use client";

import { useEffect, useMemo, useState } from "react";

const DEFAULT_API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:4000";
const NOTIFICATION_FILTERS = ["All", "Placement", "Result", "Event"];
const VIEWED_NOTIFICATION_STORE_KEY = "campus-notification-viewed-ids";
const NOTIFICATION_TYPE_LABELS = {
  Placement: "Placement",
  Result: "Result",
  Event: "Event"
};

function humanReadableTimestamp(timestamp) {
  if (typeof timestamp !== "string") {
    return "Unknown time";
  }

  const parsed = Date.parse(timestamp.replace(" ", "T") + "Z");
  if (Number.isNaN(parsed)) {
    return timestamp;
  }

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(parsed));
}

function loadViewedNotificationIds() {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const stored = window.localStorage.getItem(VIEWED_NOTIFICATION_STORE_KEY);
    const parsed = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistViewedNotificationIds(ids) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(VIEWED_NOTIFICATION_STORE_KEY, JSON.stringify(ids));
}

async function sendTelemetry(message, packageName = "page", level = "info") {
  try {
    await fetch("/api/telemetry", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ message, packageName, level })
    });
  } catch {
    return;
  }
}

function NotificationItemCard({ notification, viewed, onMarkViewed }) {
  return (
    <article className={`notification-card ${viewed ? "viewed" : "new"}`}>
      <div className="notification-topline">
        <span className={`badge badge-${notification.Type?.toLowerCase?.() ?? "event"}`}>
          {NOTIFICATION_TYPE_LABELS[notification.Type] ?? notification.Type ?? "Unknown"}
        </span>
        <span className="timestamp">{humanReadableTimestamp(notification.Timestamp)}</span>
      </div>
      <h3>{notification.Message ?? "No message"}</h3>
      <p className="notification-id">ID: {notification.ID}</p>
      <div className="notification-actions">
        <button type="button" className="button ghost" onClick={() => onMarkViewed(notification.ID)}>
          {viewed ? "Viewed" : "Mark as viewed"}
        </button>
      </div>
    </article>
  );
}

export default function NotificationWorkspace({ mode, title, subtitle }) {
  const [notificationType, setNotificationType] = useState("All");
  const [topNLimit, setTopNLimit] = useState(mode === "priority" ? 10 : 20);
  const [notifications, setNotifications] = useState([]);
  const [isLoadingNotifications, setIsLoadingNotifications] = useState(true);
  const [loadingErrorMessage, setLoadingErrorMessage] = useState("");
  const [viewedNotificationIds, setViewedNotificationIds] = useState([]);

  useEffect(() => {
    const ids = loadViewedNotificationIds();
    setViewedNotificationIds(ids);
    sendTelemetry(`${mode} page opened`, "page", "info");
  }, [mode]);

  useEffect(() => {
    let active = true;

    async function performNotificationLoad() {
      setIsLoadingNotifications(true);
      setLoadingErrorMessage("");

      const params = new URLSearchParams();
      if (notificationType !== "All") {
        params.set("notification_type", notificationType);
      }
      if (mode === "priority") {
        params.set("limit", String(topNLimit));
      }

      const endpoint = mode === "priority"
        ? `/api/notifications/priority?${params.toString()}`
        : `/api/notifications/all?${params.toString()}`;

      try {
        const response = await fetch(`${DEFAULT_API_BASE_URL}${endpoint}`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error ?? data.message ?? "Failed to load notifications");
        }

        if (active) {
          setNotifications(Array.isArray(data.notifications) ? data.notifications : []);
        }
      } catch (err) {
        if (active) {
          setLoadingErrorMessage(err instanceof Error ? err.message : "Failed to load notifications");
          setNotifications([]);
        }
      } finally {
        if (active) {
          setIsLoadingNotifications(false);
        }
      }
    }

    performNotificationLoad();

    return () => {
      active = false;
    };
  }, [mode, notificationType, topNLimit]);

  const viewedIdSet = useMemo(() => new Set(viewedNotificationIds), [viewedNotificationIds]);
  const visibleNotifications = notifications.filter((item) => {
    if (notificationType === "All") {
      return true;
    }

    return item.Type === notificationType;
  });
  const unreadCount = visibleNotifications.filter((item) => !viewedIdSet.has(item.ID)).length;

  function handleMarkViewed(notificationId) {
    setViewedNotificationIds((currentIds) => {
      if (currentIds.includes(notificationId)) {
        return currentIds;
      }

      const nextIds = [...currentIds, notificationId];
      persistViewedNotificationIds(nextIds);
      sendTelemetry(`notification marked viewed: ${notificationId}`, "page", "debug");
      return nextIds;
    });
  }

  return (
    <section className="workspace-shell">
      <div className="workspace-header panel">
        <div>
          <p className="eyebrow">{mode === "priority" ? "Priority view" : "All notifications"}</p>
          <h2>{title}</h2>
          <p className="workspace-copy">{subtitle}</p>
        </div>
        <div className="workspace-summary">
          <div className="summary-chip">
            <span>Visible</span>
            <strong>{visibleNotifications.length}</strong>
          </div>
          <div className="summary-chip">
            <span>Unread</span>
            <strong>{unreadCount}</strong>
          </div>
        </div>
      </div>

      <div className="toolbar panel">
        <div className="filter-group" role="tablist" aria-label="Notification type filter">
          {NOTIFICATION_FILTERS.map((filter) => (
            <button
              key={filter}
              type="button"
              className={`filter-button ${notificationType === filter ? "active" : ""}`}
              onClick={() => setNotificationType(filter)}
            >
              {filter}
            </button>
          ))}
        </div>

        {mode === "priority" ? (
          <div className="control-group">
            <label className="control-field">
              <span>Top N</span>
              <input
                type="number"
                min="1"
                max="50"
                value={topNLimit}
                onChange={(event) => setTopNLimit(Number(event.target.value) || 1)}
              />
            </label>
          </div>
        ) : null}
      </div>

      {isLoadingNotifications ? (
        <div className="panel empty-state">Loading notifications...</div>
      ) : loadingErrorMessage ? (
        <div className="panel empty-state error-state">
          <h3>Unable to load notifications</h3>
          <p>{loadingErrorMessage}</p>
        </div>
      ) : visibleNotifications.length === 0 ? (
        <div className="panel empty-state">
          <h3>No notifications found</h3>
          <p>Try a different filter or a larger priority limit.</p>
        </div>
      ) : (
        <div className="notification-grid">
          {visibleNotifications.map((notification) => (
            <NotificationItemCard
              key={notification.ID}
              notification={notification}
              viewed={viewedIdSet.has(notification.ID)}
              onMarkViewed={handleMarkViewed}
            />
          ))}
        </div>
      )}
    </section>
  );
}
