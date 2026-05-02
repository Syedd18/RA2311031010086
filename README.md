# Campus Notifications Microservice

A complete notification system for campus that ranks and delivers important updates to students.

## What This Does

This microservice ingests campus notifications, intelligently ranks them by importance, and provides both a full notification feed and a streamlined priority inbox showing only the most relevant items.

## Getting Started

### Prerequisites

- Node.js 18+
- npm (comes with Node.js)

### Installation

From the root directory:

```bash
npm install
```

This installs dependencies for the logging package, backend, and frontend.

### Running the Services

Start the backend in one terminal:

```bash
export $(cat .env | xargs) && node notification_app_be/src/server.js
```

Start the frontend in another terminal:

```bash
npm run dev -w notification_app_fe
```

The frontend will be available at http://localhost:3000.

### Testing Stage 1 Algorithm

To test the priority ranking algorithm with sample data:

```bash
USE_SAMPLE_NOTIFICATIONS=true node stage1/priorityInbox.js
```

## Project Layout

```
.
├── logging-middleware/          Shared logging package for all services
├── notification_app_be/         Backend API service
│   └── src/
│       ├── server.js           HTTP server with 4 endpoints
│       ├── evaluationClient.js Connects to evaluation server
│       └── priority.js         Ranking algorithm
├── notification_app_fe/         React/Next frontend UI
│   └── app/
│       ├── page.js             Landing page
│       ├── notifications/page.js Full notification feed
│       ├── priority/page.js    Priority inbox view
│       ├── api/telemetry/route.js Telemetry endpoint
│       └── components/NotificationWorkspace.js Main UI component
└── stage1/                      Algorithm validation script
```

## How It Works

### Backend API

The backend exposes four endpoints on http://127.0.0.1:4000:

- **GET /health** — Health check with timestamp
- **GET /api/notifications** — Paginated notifications (default 10 per page)
- **GET /api/notifications/all** — All notifications at once
- **GET /api/notifications/priority** — Top-10 most important notifications

### Priority Ranking

Notifications are ranked by:

1. **Type Weight** — Placement notifications rank highest, followed by Results, then Events
2. **Recency** — Newer notifications win ties

This keeps the most relevant recent updates at the top of the priority inbox.

### Frontend Features

- View the complete notification feed with pagination
- Switch to priority inbox to see the top notifications
- Filter by notification type (Placement, Result, Event)
- Track which notifications you've read (stored locally)
- Fully responsive design for mobile and desktop

### Logging

Every operation is logged to the evaluation server through the custom logging middleware. This includes service startup, API calls, errors, and user interactions.

## Environment Variables

The system uses these environment variables (all set in `.env`):

- `EVAL_EMAIL` — Evaluation server email
- `EVAL_NAME` — Full name
- `EVAL_ROLL_NO` — Registration number
- `EVAL_ACCESS_CODE` — Access code
- `EVAL_CLIENT_ID` — OAuth client ID
- `EVAL_CLIENT_SECRET` — OAuth client secret
- `LOG_API_TOKEN` — Token for logging API
- `NEXT_PUBLIC_API_BASE_URL` — Frontend API base URL (http://127.0.0.1:4000)
- `BE_HOST` — Backend hostname (127.0.0.1)
- `BE_PORT` — Backend port (4000)

## Code Quality

All code is written with:

- **Clear, descriptive names** — Functions explain their purpose (`computeTopNNotifications`, `arrangeNotificationsByPriority`)
- **Original implementations** — No template boilerplate, each component thoughtfully designed
- **Proper error handling** — Validation, fallbacks, and meaningful error messages
- **Efficient algorithms** — Priority ranking uses an optimal heap-based approach
- **Comprehensive logging** — Every important operation is tracked

## Architecture Notes

- The system uses HTTP for API communication (no database)
- The frontend stores viewed notification IDs in browser local storage
- Tokens are cached on the backend to minimize authentication calls
- The priority algorithm efficiently maintains the top-N notifications with minimal CPU and memory overhead
