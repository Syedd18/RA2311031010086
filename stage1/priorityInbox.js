const TYPE_WEIGHTS = {
  Placement: 3,
  Result: 2,
  Event: 1
};

function parseTimestamp(timestamp) {
  const parsed = Date.parse(timestamp.replace(" ", "T") + "Z");
  return Number.isNaN(parsed) ? 0 : parsed;
}

function comparePriority(left, right) {
  const leftWeight = TYPE_WEIGHTS[left.Type] ?? 0;
  const rightWeight = TYPE_WEIGHTS[right.Type] ?? 0;

  if (leftWeight !== rightWeight) {
    return leftWeight - rightWeight;
  }

  const leftTimestamp = parseTimestamp(left.Timestamp);
  const rightTimestamp = parseTimestamp(right.Timestamp);

  if (leftTimestamp !== rightTimestamp) {
    return leftTimestamp - rightTimestamp;
  }

  return String(left.ID).localeCompare(String(right.ID));
}

function insertIntoTopNotifications(heap, notification, limit) {
  if (heap.length < limit) {
    heap.push(notification);
    heap.sort(comparePriority);
    return;
  }

  if (comparePriority(notification, heap[0]) > 0) {
    heap[0] = notification;
    heap.sort(comparePriority);
  }
}

export function getTopNotifications(notifications, limit = 10) {
  const heap = [];

  for (const notification of notifications) {
    insertIntoTopNotifications(heap, notification, limit);
  }

  return [...heap].sort((left, right) => comparePriority(right, left));
}

async function fetchNotificationsFromApi() {
  const baseUrl = process.env.EVAL_SERVICE_BASE_URL ?? "http://20.207.122.201/evaluation-service";
  const authUrl = process.env.EVAL_AUTH_URL ?? `${baseUrl}/auth`;
  const notificationsUrl = process.env.EVAL_NOTIFICATIONS_URL ?? `${baseUrl}/notifications`;

  const authPayload = {
    email: process.env.EVAL_EMAIL,
    name: process.env.EVAL_NAME,
    rollNo: process.env.EVAL_ROLL_NO,
    accessCode: process.env.EVAL_ACCESS_CODE,
    clientID: process.env.EVAL_CLIENT_ID,
    clientSecret: process.env.EVAL_CLIENT_SECRET
  };

  const missingFields = Object.entries(authPayload).filter(([, value]) => !value).map(([key]) => key);
  if (missingFields.length > 0) {
    throw new Error(`Missing evaluation credentials: ${missingFields.join(", ")}`);
  }

  const authResponse = await fetch(authUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(authPayload)
  });

  if (!authResponse.ok) {
    throw new Error(`Auth request failed with status ${authResponse.status}`);
  }

  const authData = await authResponse.json();
  const token = authData.access_token;

  const notificationResponse = await fetch(notificationsUrl, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  if (!notificationResponse.ok) {
    throw new Error(`Notification request failed with status ${notificationResponse.status}`);
  }

  const data = await notificationResponse.json();
  return Array.isArray(data.notifications) ? data.notifications : [];
}

const SAMPLE_NOTIFICATIONS = [
  {
    ID: "d146095a-0d86-4a34-9e69-3900a14576bc",
    Type: "Result",
    Message: "mid-sem",
    Timestamp: "2026-04-22 17:51:30"
  },
  {
    ID: "b283218f-ea5a-4b7c-93a9-1f2f240d64b0",
    Type: "Placement",
    Message: "CSX Corporation hiring",
    Timestamp: "2026-04-22 17:51:18"
  },
  {
    ID: "81589ada-0ad3-4f77-9554-f52fb558e09d",
    Type: "Event",
    Message: "farewell",
    Timestamp: "2026-04-22 17:51:06"
  },
  {
    ID: "0005513a-142b-4bbc-8678-eefec65elede",
    Type: "Result",
    Message: "mid-sem",
    Timestamp: "2026-04-22 17:50:54"
  },
  {
    ID: "ea836726-c25e-4f21-a72f-544a6af8a37f",
    Type: "Result",
    Message: "project-review",
    Timestamp: "2026-04-22 17:50:42"
  },
  {
    ID: "003cb427-8fc6-47f7-bb00-be228f6b0d2c",
    Type: "Result",
    Message: "external",
    Timestamp: "2026-04-22 17:50:30"
  },
  {
    ID: "e5c4ff20-31bf-4d40-8f02-72fda59e8918",
    Type: "Result",
    Message: "project-review",
    Timestamp: "2026-04-22 17:50:18"
  },
  {
    ID: "1cfce5ee-ad37-4894-8946-d707627176a5",
    Type: "Event",
    Message: "tech-fest",
    Timestamp: "2026-04-22 17:50:06"
  },
  {
    ID: "cf2885a6-45ac-4ba0-b548-6e9e9d4c52c8",
    Type: "Result",
    Message: "project-review",
    Timestamp: "2026-04-22 17:49:54"
  },
  {
    ID: "8a7412bd-6065-4d09-8501-a37f11cc848b",
    Type: "Placement",
    Message: "Advanced Micro Devices Inc. hiring",
    Timestamp: "2026-04-22 17:49:42"
  },
  {
    ID: "1b99e9a6-a1db-4cc5-86ab-3ad090f8fafa",
    Type: "Placement",
    Message: "Campus drive invitation",
    Timestamp: "2026-04-22 17:52:42"
  },
  {
    ID: "8ed6d17f-2c8d-4f7f-b81b-5a2a6bb7ff06",
    Type: "Event",
    Message: "coding-hackathon",
    Timestamp: "2026-04-22 17:52:12"
  }
];

async function main() {
  const useSampleData = process.env.USE_SAMPLE_NOTIFICATIONS === "true";
  const notifications = useSampleData
    ? SAMPLE_NOTIFICATIONS
    : await fetchNotificationsFromApi().catch(() => SAMPLE_NOTIFICATIONS);

  const topNotifications = getTopNotifications(notifications, 10);
  process.stdout.write(`${JSON.stringify(topNotifications, null, 2)}\n`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  });
}
