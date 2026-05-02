const NOTIFICATION_PRIORITY_WEIGHTS = {
  Placement: 3,
  Result: 2,
  Event: 1
};

function extractTimestampMillis(timestamp) {
  if (typeof timestamp !== "string") {
    return 0;
  }

  const parsed = Date.parse(timestamp.replace(" ", "T") + "Z");
  return Number.isNaN(parsed) ? 0 : parsed;
}

function rankNotifications(itemA, itemB) {
  const weightA = NOTIFICATION_PRIORITY_WEIGHTS[itemA.Type] ?? 0;
  const weightB = NOTIFICATION_PRIORITY_WEIGHTS[itemB.Type] ?? 0;

  if (weightA !== weightB) {
    return weightA - weightB;
  }

  const timeA = extractTimestampMillis(itemA.Timestamp);
  const timeB = extractTimestampMillis(itemB.Timestamp);

  if (timeA !== timeB) {
    return timeA - timeB;
  }

  return String(itemA.ID).localeCompare(String(itemB.ID));
}

function candidateQueueInsert(queue, candidate, maxSize) {
  if (queue.length < maxSize) {
    queue.push(candidate);
    queue.sort(rankNotifications);
    return;
  }

  if (rankNotifications(candidate, queue[0]) > 0) {
    queue[0] = candidate;
    queue.sort(rankNotifications);
  }
}

export function computeTopNNotifications(notifications, limit = 10) {
  const candidates = [];

  for (const notification of notifications) {
    candidateQueueInsert(candidates, notification, limit);
  }

  return [...candidates].sort((a, b) => rankNotifications(b, a));
}

export function arrangeNotificationsByPriority(notifications) {
  return [...notifications].sort((a, b) => rankNotifications(b, a));
}
