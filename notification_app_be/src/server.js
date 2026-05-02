import http from "node:http";
import { Log, buildLogMessage } from "campus-logging-middleware";
import { fetchAllNotifications, fetchNotificationPage } from "./evaluationClient.js";
import { computeTopNNotifications, arrangeNotificationsByPriority } from "./priority.js";

const PORT = Number(process.env.BE_PORT ?? 4000);
const HOST = process.env.BE_HOST ?? "127.0.0.1";

function writeJsonResponse(res, status, body) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization"
  });
  res.end(JSON.stringify(body));
}

function extractPositiveIntegerParam(value, defaultValue) {
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? num : defaultValue;
}

async function handleRequest(request, response) {
  const url = new URL(request.url, `http://${request.headers.host}`);
  const requestLog = buildLogMessage([
    "request",
    request.method,
    url.pathname,
    url.search || "[no-params]"
  ]);

  await Log("backend", "info", "route", requestLog);

  if (request.method === "OPTIONS") {
    response.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization"
    });
    response.end();
    return;
  }

  if (request.method !== "GET") {
    writeJsonResponse(response, 405, { message: "Method not allowed" });
    return;
  }

  if (url.pathname === "/health") {
    writeJsonResponse(response, 200, {
      ok: true,
      service: "notification_app_be",
      timestamp: new Date().toISOString()
    });
    return;
  }

  if (url.pathname === "/api/notifications") {
    try {
      const pageNum = extractPositiveIntegerParam(url.searchParams.get("page"), 1);
      const pageSize = extractPositiveIntegerParam(url.searchParams.get("limit"), 20);
      const filterType = url.searchParams.get("notification_type") || null;
      const result = await fetchNotificationPage({ page: pageNum, limit: pageSize, notificationType: filterType });
      const items = Array.isArray(result.notifications) ? result.notifications : [];
      const arranged = arrangeNotificationsByPriority(items);

      await Log("backend", "info", "service", buildLogMessage([
        "paginated-list",
        `items=${arranged.length}`,
        `page=${pageNum}`,
        `size=${pageSize}`
      ]));

      writeJsonResponse(response, 200, {
        ...result,
        notifications: arranged
      });
    } catch (err) {
      await Log("backend", "error", "handler", buildLogMessage([
        "paginated-list-failed",
        err instanceof Error ? err.message : String(err)
      ]));
      writeJsonResponse(response, 502, {
        message: "Failed to load notifications",
        error: err instanceof Error ? err.message : String(err)
      });
    }
    return;
  }

  if (url.pathname === "/api/notifications/all") {
    try {
      const filterType = url.searchParams.get("notification_type") || null;
      const items = await fetchAllNotifications(filterType);
      const arranged = arrangeNotificationsByPriority(items);

      await Log("backend", "info", "service", buildLogMessage([
        "full-list",
        `items=${arranged.length}`,
        filterType ? `filter=${filterType}` : "[all-types]"
      ]));

      writeJsonResponse(response, 200, {
        notifications: arranged,
        count: arranged.length
      });
    } catch (err) {
      await Log("backend", "error", "handler", buildLogMessage([
        "full-list-failed",
        err instanceof Error ? err.message : String(err)
      ]));
      writeJsonResponse(response, 502, {
        message: "Failed to load notifications",
        error: err instanceof Error ? err.message : String(err)
      });
    }
    return;
  }

  if (url.pathname === "/api/notifications/priority") {
    try {
      const filterType = url.searchParams.get("notification_type") || null;
      const topN = extractPositiveIntegerParam(url.searchParams.get("limit"), 10);
      const items = await fetchAllNotifications(filterType);
      const topItems = computeTopNNotifications(items, topN);

      await Log("backend", "info", "service", buildLogMessage([
        "priority-list",
        `items=${topItems.length}`,
        `limit=${topN}`,
        filterType ? `filter=${filterType}` : "[all-types]"
      ]));

      writeJsonResponse(response, 200, {
        notifications: topItems,
        count: topItems.length,
        limit: topN
      });
    } catch (err) {
      await Log("backend", "error", "handler", buildLogMessage([
        "priority-list-failed",
        err instanceof Error ? err.message : String(err)
      ]));
      writeJsonResponse(response, 502, {
        message: "Failed to load priority notifications",
        error: err instanceof Error ? err.message : String(err)
      });
    }
    return;
  }

  writeJsonResponse(response, 404, { message: "Route not found" });
}

const server = http.createServer((req, res) => {
  handleRequest(req, res).catch(async (error) => {
    await Log("backend", "fatal", "handler", buildLogMessage([
      "unhandled-exception",
      error instanceof Error ? error.message : String(error)
    ]));
    writeJsonResponse(res, 500, {
      message: "Unexpected server error",
      error: error instanceof Error ? error.message : String(error)
    });
  });
});

server.listen(PORT, HOST, async () => {
  await Log("backend", "info", "route", buildLogMessage([
    "started",
    `http://${HOST}:${PORT}`
  ]));
});
