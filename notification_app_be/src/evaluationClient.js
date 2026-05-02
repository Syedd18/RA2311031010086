import { Log } from "campus-logging-middleware";

const BASE_URL = process.env.EVAL_SERVICE_BASE_URL ?? "http://20.207.122.201/evaluation-service";
const AUTH_URL = process.env.EVAL_AUTH_URL ?? `${BASE_URL}/auth`;
const NOTIFICATIONS_URL = process.env.EVAL_NOTIFICATIONS_URL ?? `${BASE_URL}/notifications`;

let cachedTokenRecord = null;

function readEnv(name) {
  const value = process.env[name];
  return typeof value === "string" && value.trim().length > 0 ? value : null;
}

function buildCredentials() {
  return {
    email: readEnv("EVAL_EMAIL"),
    name: readEnv("EVAL_NAME"),
    rollNo: readEnv("EVAL_ROLL_NO"),
    accessCode: readEnv("EVAL_ACCESS_CODE"),
    clientID: readEnv("EVAL_CLIENT_ID"),
    clientSecret: readEnv("EVAL_CLIENT_SECRET")
  };
}

function missingCredentialNames(credentials) {
  return Object.entries(credentials)
    .filter(([, value]) => value === null)
    .map(([key]) => key);
}

async function fetchJson(url, options) {
  const response = await fetch(url, options);

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Request failed with status ${response.status}: ${body}`);
  }

  return response.json();
}

async function resolveEvaluationToken() {
  if (cachedTokenRecord && cachedTokenRecord.expiresAt > Date.now() + 5000) {
    return cachedTokenRecord.token;
  }

  const credentials = buildCredentials();
  const missingNames = missingCredentialNames(credentials);

  if (missingNames.length > 0) {
    throw new Error(`Missing evaluation credentials: ${missingNames.join(", ")}`);
  }

  const authData = await fetchJson(AUTH_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(credentials)
  });

  const token = authData.access_token;
  if (typeof token !== "string" || token.trim().length === 0) {
    throw new Error("Evaluation auth response did not include an access token");
  }

  cachedTokenRecord = {
    token,
    expiresAt: typeof authData.expires_in === "number"
      ? authData.expires_in * 1000
      : Date.now() + 55 * 60 * 1000
  };

  return cachedTokenRecord.token;
}

export async function fetchNotificationPage({ page = 1, limit = 20, notificationType = null } = {}) {
  const token = await resolveEvaluationToken();
  const url = new URL(NOTIFICATIONS_URL);

  url.searchParams.set("page", String(page));
  url.searchParams.set("limit", String(limit));

  if (notificationType) {
    url.searchParams.set("notification_type", notificationType);
  }

  return fetchJson(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
}

export async function fetchAllNotifications(notificationType = null) {
  const collected = [];
  const pageSize = 50;
  let pageNumber = 1;

  while (true) {
    const payload = await fetchNotificationPage({
      page: pageNumber,
      limit: pageSize,
      notificationType
    });

    const notifications = Array.isArray(payload.notifications) ? payload.notifications : [];
    collected.push(...notifications);

    if (notifications.length < pageSize) {
      break;
    }

    pageNumber += 1;
  }

  return collected;
}

export async function withEvaluationTelemetry(stack, level, packageName, message) {
  return Log(stack, level, packageName, message);
}
