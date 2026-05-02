const VALID_STACKS = new Set(["backend", "frontend"]);
const VALID_LEVELS = new Set(["debug", "info", "warn", "error", "fatal"]);
const VALID_PACKAGES = new Set([
  "cache",
  "controller",
  "cron_job",
  "db",
  "domain",
  "handler",
  "repository",
  "route",
  "service",
  "api",
  "component",
  "hook",
  "page",
  "state",
  "style",
  "auth",
  "config",
  "middleware",
  "utils"
]);

const BASE_URL = process.env.EVAL_SERVICE_BASE_URL ?? "http://20.207.122.201/evaluation-service";
const LOG_ENDPOINT = process.env.LOG_API_URL ?? `${BASE_URL}/logs`;
const AUTH_ENDPOINT = process.env.LOG_AUTH_URL ?? `${BASE_URL}/auth`;

let cachedTokenRecord = null;
let inflightTokenRequest = null;

function hasText(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function isOneOf(value, allowedValues) {
  return typeof value === "string" && allowedValues.has(value);
}

function asMessage(message) {
  if (Array.isArray(message)) {
    return message.filter(Boolean).join(" | ");
  }

  if (message && typeof message === "object") {
    return JSON.stringify(message);
  }

  return hasText(message) ? message : "";
}

async function requestTokenFromAuthServer() {
  const credentials = {
    email: process.env.EVAL_EMAIL,
    name: process.env.EVAL_NAME,
    rollNo: process.env.EVAL_ROLL_NO,
    accessCode: process.env.EVAL_ACCESS_CODE,
    clientID: process.env.EVAL_CLIENT_ID,
    clientSecret: process.env.EVAL_CLIENT_SECRET
  };

  const missingKeys = Object.entries(credentials)
    .filter(([, value]) => !hasText(value))
    .map(([key]) => key);

  if (missingKeys.length > 0) {
    throw new Error(`Logging auth is missing: ${missingKeys.join(", ")}`);
  }

  const response = await fetch(AUTH_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(credentials)
  });

  if (!response.ok) {
    const bodyText = await response.text();
    throw new Error(`Logging auth failed (${response.status}): ${bodyText}`);
  }

  const data = await response.json();
  const accessToken = data.access_token;
  const expiresAt = typeof data.expires_in === "number"
    ? data.expires_in * 1000
    : Date.now() + 55 * 60 * 1000;

  if (!hasText(accessToken)) {
    throw new Error("Logging auth response did not include a usable token");
  }

  cachedTokenRecord = { token: accessToken, expiresAt };
  return cachedTokenRecord.token;
}

async function resolveAccessToken() {
  if (hasText(process.env.LOG_API_TOKEN)) {
    return process.env.LOG_API_TOKEN;
  }

  if (cachedTokenRecord && cachedTokenRecord.expiresAt > Date.now() + 5000) {
    return cachedTokenRecord.token;
  }

  if (!inflightTokenRequest) {
    inflightTokenRequest = requestTokenFromAuthServer().finally(() => {
      inflightTokenRequest = null;
    });
  }

  return inflightTokenRequest;
}

export async function Log(stack, level, packageName, message) {
  if (!isOneOf(stack, VALID_STACKS)) {
    return { ok: false, error: `Invalid stack value: ${stack}` };
  }

  if (!isOneOf(level, VALID_LEVELS)) {
    return { ok: false, error: `Invalid level value: ${level}` };
  }

  if (!isOneOf(packageName, VALID_PACKAGES)) {
    return { ok: false, error: `Invalid package value: ${packageName}` };
  }

  const messageText = asMessage(message);
  if (!hasText(messageText)) {
    return { ok: false, error: "Message must be a non-empty string or object" };
  }

  try {
    const token = await resolveAccessToken();
    const response = await fetch(LOG_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        stack,
        level,
        package: packageName,
        message: messageText
      })
    });

    const responseBody = await response.json().catch(() => ({}));

    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        error: responseBody?.message ?? "Logging request failed"
      };
    }

    return {
      ok: true,
      status: response.status,
      data: responseBody
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Unknown logging error"
    };
  }
}

export function buildLogMessage(parts) {
  return parts.filter(hasText).join(" | ");
}
