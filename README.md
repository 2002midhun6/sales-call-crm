# Sales Call Desk

A screen-pop app for sales agents. When a phone call comes in, every open agent screen beeps and shows a popup for that caller:

- **New caller:** an empty form asking who is calling, where they heard about you, and what course they want.
- **Returning caller:** what you already know about them (location, source, course interest, last outcome) and their earlier calls.

The agent writes notes about the conversation, picks an outcome, sets a follow-up date if needed, and saves.

The backend is Django with Django REST Framework, and the frontend is React built with Vite.

---

## Project structure

```
hoja_task/
├── backend/                 Django project
│   ├── config/              settings.py, urls.py (mounts the app at /api/)
│   ├── calls/               the app
│   │   ├── models.py        Caller, Call, normalize_phone()
│   │   ├── serializers.py   API shapes (call + caller + previous calls)
│   │   ├── views.py         webhook, pending calls, CRUD endpoints
│   │   ├── urls.py          API routes
│   │   ├── admin.py         Django admin for callers and calls
│   │   └── tests.py         API flow tests
│   ├── manage.py
│   └── requirements.txt
└── frontend/                React app (Vite)
    ├── vite.config.js       proxies /api to localhost:8000
    └── src/
        ├── App.jsx              layout, popup queue, "Simulate call" form
        ├── api.js               fetch wrapper for every endpoint
        ├── usePendingCalls.js   polls for new calls every 2 seconds, beeps
        ├── format.js            phone and date formatting helpers
        └── components/
            ├── CallPopup.jsx      the screen pop for one call
            ├── CallerFields.jsx   shared caller details form
            ├── CallHistory.jsx    list of earlier calls
            ├── CallsPage.jsx      "Recent calls" tab
            └── CallersPage.jsx    "Callers" tab with search
```

---

## Getting started

You need Python 3.10 or later and Node.js 20 or later.

### 1. Backend (port 8000)

```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser # optional, for /admin
python manage.py runserver
```

### 2. Frontend (port 5173)

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The Vite dev server forwards every `/api` request to Django on port 8000, so you don't need any CORS setup in development.

### 3. Try it

1. Type your name in the **Your name** box at the top right. It is saved in your browser.
2. Enter a phone number next to **Simulate call** and click the button.
3. Within 2 seconds a **New caller** popup appears and beeps. Browsers only play the sound after you have clicked somewhere on the page once.
4. Fill in the details and click **Save call**.
5. Simulate a call from the same number again, written another way (for example `+91 98765 43210`, then `09876543210`). This time the popup says **Returning caller** and shows the earlier call.

---

## How a call flows through the system

```
Phone system or "Simulate call"
        │  POST /api/calls/incoming  {"phone": "..."}
        ▼
Django: normalize the number → get or create the Caller → create a Call (handled = false)
        │
        │  every 2 seconds: GET /api/calls/pending
        ▼
React: beep and show CallPopup (new or returning caller)
        │  Save call:
        │    PATCH /api/callers/:id   caller details
        │    PATCH /api/calls/:id     notes, outcome, follow-up date, handled = true
        ▼
The call is no longer pending, so the popup closes on every agent's screen
```

### What the webhook does

`POST /api/calls/incoming`:

1. **Checks the token.** If `CALL_WEBHOOK_TOKEN` is set, the request must send the same value in an `X-Webhook-Token` header or a `?token=` query parameter. Otherwise it gets `403`.
2. **Reads the input.** It accepts JSON, form data or query parameters.
3. **Finds the caller's number.** It looks for the first of these fields that has a value: `phone`, `From`, `from`, `CallFrom`, `caller`, `caller_id`, `msisdn`. This covers what most providers send (Exotel, Twilio, Knowlarity and others).
4. **Normalizes the number.** It keeps only the digits, then the last 10, so `+91 98765 43210`, `09876543210` and `9876543210` all count as the same caller. A number with fewer than 6 digits gets `400`.
5. **Gets or creates the Caller,** and marks the call as a first call if the caller has no earlier calls.
6. **Creates the Call** with `handled = false`, and moves the caller to the top of the Callers list.
7. **Returns `201`** with the call, the caller, and their previous calls.

### What shows as a popup

`GET /api/calls/pending` returns calls that **have not been saved** (`handled = false`) and arrived in the **last 30 minutes** (`CALL_POPUP_MINUTES`), oldest first.

- If several calls are waiting, the popup shows the oldest one and a "+N more calls waiting" label.
- **Save call** marks the call as handled, so it disappears for every agent.
- **Close for now** hides it on your screen only, until you reload the page. Other agents still see it.
- A call that nobody saves stops popping up after 30 minutes. You can still open it and save it from **Recent calls**.

---

## API reference

All endpoints are under `/api/`. None of them require a login.

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/meta` | Dropdown options: lead sources and call outcomes |
| GET, POST | `/api/calls/incoming` | Webhook for the phone system: report an incoming call |
| GET | `/api/calls/pending` | Unsaved calls from the last 30 minutes (the popups) |
| GET | `/api/calls` | The 100 most recent calls, with their callers |
| GET, PATCH | `/api/calls/<id>` | Read one call, or save its notes, outcome, follow-up date, agent, and `handled` |
| GET | `/api/callers?search=<text>` | Search callers by name, location, email or phone (up to 200 results) |
| GET, PATCH | `/api/callers/<id>` | Read a caller with their full call history, or update their details |

Example: report a call the way a phone system would.

```bash
curl -X POST http://localhost:8000/api/calls/incoming \
  -H "Content-Type: application/json" \
  -d '{"phone": "+91 98765 43210"}'
```

When a token is configured, add `-H "X-Webhook-Token: <your token>"`, or append `?token=<your token>` to the URL.

---

## Data model

**Caller:** one row per phone number.

| Field | Notes |
|---|---|
| `phone` | Normalized digits, unique. Can't be changed through the API. |
| `name`, `email`, `location` | Filled in by the agent |
| `source` | How they heard about you: webinar, Instagram, Facebook, YouTube, Google search, website, referral, walk-in, other |
| `source_detail` | For example, which webinar or who referred them |
| `course_interest`, `notes` | Free text |
| `created_at`, `updated_at` | `updated_at` changes on every call, which keeps recent callers at the top of the list |

**Call:** one row per incoming call.

| Field | Notes |
|---|---|
| `caller` | The Caller this call belongs to |
| `is_first_call` | True if the caller had no earlier calls |
| `received_at` | Set automatically |
| `agent` | The name of the agent who saved the call |
| `conversation` | The agent's notes |
| `outcome` | Interested, needs follow-up, enrolled, not interested, wrong number, other |
| `follow_up_date` | Optional |
| `handled` | Becomes true when an agent saves the call. Until then the call shows as a popup. |

You can also browse and edit both tables in the Django admin at http://localhost:8000/admin.

---

## Configuration

| Setting | Where | Default | Meaning |
|---|---|---|---|
| `CALL_WEBHOOK_TOKEN` | Environment variable | empty, so no check | Shared secret the phone system must send |
| `CALL_POPUP_MINUTES` | `backend/config/settings.py` | `30` | How long an unsaved call keeps popping up |
| `POLL_MS` | `frontend/src/usePendingCalls.js` | `2000` | How often the browser checks for new calls |

```bash
CALL_WEBHOOK_TOKEN=change-me python manage.py runserver
```

---

## Connecting a real phone system

1. Expose the backend at a public URL, for example with a deployment or a tunnel such as ngrok.
2. Set `CALL_WEBHOOK_TOKEN` to a long random value.
3. In your provider's dashboard, set the incoming-call webhook (also called a status callback or passthru URL) to:
   ```
   https://<your-host>/api/calls/incoming?token=<your token>
   ```
   GET and POST both work, so use whichever the provider sends.

---

## Running the tests

```bash
cd backend
python manage.py test calls
```

The tests cover the main flow: a new caller, saving their details, recognizing them when they call again with the number written differently, the webhook taking its input from query parameters, rejecting a bad number and checking the token, and caller search.

---

## Known limitations

- **No login.** Every API endpoint is open, and agents identify themselves only by the name they type. Add authentication before using this outside a trusted network.
- **Not production-ready settings.** `DEBUG = True`, the `SECRET_KEY` is in the code, and `ALLOWED_HOSTS` is empty. Change all three before deploying.
- **Polling, not push.** A popup can take up to 2 seconds to appear. WebSockets or server-sent events would make it instant.
- **No locking.** Two agents can save the same call. The second save overwrites the first one's notes and outcome.
- **Saving makes two requests.** If the caller update succeeds and the call update fails, the call stays pending. The popup shows the error, and you can save again.
- **Numbers are matched on their last 10 digits.** This suits Indian mobile numbers, but two international numbers that end in the same 10 digits would count as the same caller.
