# Apple Reminders

An iPhone Shortcut sends your open Apple Reminders to Home Assistant, which mirrors them into a
to-do list called **Apple Reminders**. The dashboard shows that list on each person's page.

It's one-way: ticking a reminder on the wall marks it done in Home Assistant, but you still
complete it in Apple Reminders. Syncing only works on the home Wi-Fi (the webhook is local-only).

## 1. Home Assistant: Create the List

1. **Settings → Devices & services → Add integration**, search **Local To-do**.
2. Name it **Apple Reminders** → Submit. This creates `todo.apple_reminders`
   (check the entity ID matches; if not, update the automation), then
   set it as `person-1-reminders` and `person-2-reminders` in `settings.js`.

## 2. Home Assistant: Add the Sync Automation

1. **Settings → Automations & scenes → Create automation → Create new automation**.
2. Top-right **⋮ → Edit in YAML**, delete the starter text, paste all of
   [`apple-reminders-sync.yaml`](apple-reminders-sync.yaml), then **Save**.

## 3. iPhone: Build the Shortcut

Use a **shared** iCloud Reminders list (e.g. "Home") so both phones send the same reminders.

Shortcuts app → **+** → name it **Send Reminders to Home**, then add these actions in order:

1. **Find Reminders**
   - Add filter: **Is Completed** is **not** selected (i.e. false)
   - Add filter: **List** is **Home** (your shared list)
   - Sort by **Due Date**, Order **Oldest First**, Limit **50**
2. **Repeat with Each** (item in _Reminders_). Inside the repeat:
   1. **Format Date** — Date: _Repeat Item → Due Date_; Date Format: **Custom** `yyyy-MM-dd`
   2. **Dictionary** — add two **Text** keys:
      - `summary` → _Repeat Item → Title_
      - `due` → _Formatted Date_
   3. **Add to Variable** — Variable name `Items` (input: _Dictionary_)
3. After the repeat: **Combine Text** — _Items_, separator **Custom** `,`
4. **Text** — exactly: `{"items":[` _Combined Text_ `]}`
5. **Get Contents of URL**
   - URL: `https://YOUR-HOME-ASSISTANT/api/webhook/YOUR-WEBHOOK-ID`
   - Method **POST**
   - Headers: `Content-Type` = `application/json`
   - Request Body: **File** → _Text_

Tap ▶︎ to run it once on home Wi-Fi. Within a few seconds the reminders should appear in
Home Assistant's **To-do lists → Apple Reminders**, and on the dashboard.

## 4. iPhone: Run It Automatically

Shortcuts → **Automation → + → Create Personal Automation**:

- **App** → choose **Reminders** → **Is Closed** → Next → action **Run Shortcut** →
  _Send Reminders to Home_. Set **Run Immediately**, turn off **Notify When Run**.
- Optionally a second one: **Time of Day** 7:00 AM, Daily → same shortcut, so the wall is fresh each morning.

Set the same up on the second iPhone if you like — both send the same shared list, so it's harmless.

## Troubleshooting

- **Nothing appears:** check the phone is on home Wi-Fi, and look at the automation's
  **Traces** in Home Assistant to see what arrived.
- **Wrong list:** the Find Reminders filter decides which list is sent.
- **A reminder renamed on the phone** shows up as removed + added (matching is by title).
