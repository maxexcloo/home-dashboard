// Reminders from Home Assistant's to-do lists.

// A person's reminders: their own list (`reminders` on the person in config), else the shared one.

import { provider } from "../../data/home.js";
import { C } from "../../lib/config.js";
import { $, buzz, esc } from "../../lib/dom.js";
import { DAY, shortTime, startOfDay } from "../../lib/format.js";
import { openModal } from "../../lib/popup.js";
import { redraw } from "../../lib/redraw.js";
import { toast } from "../../lib/toast.js";
import { LINE_ICON } from "./icons.js";

const remEntityOf = (p) => p.reminders ?? C.reminders?.entity;

export function pageReminders(p) {
  const ent = remEntityOf(p);
  if (!ent) return "";
  const open = pendingReminders(ent),
    n = C.reminders?.show ?? 2;
  const more =
    open.length > n && !remindersMissing.has(ent)
      ? `<button class="jd-more" data-more="${esc(ent)}">+${open.length - n}</button>`
      : "";
  const body = remindersMissing.has(ent)
    ? `<span class="todo-empty">Not set up yet</span>`
    : open.length
      ? open
          .slice(0, n)
          .map((it) => reminderLine(it, ent))
          .join("")
      : `<span class="todo-empty hand">All clear</span>`;
  return `<div class="sec2"><span>${LINE_ICON.reminders}${esc(C.reminders?.title ?? "Reminders")}</span>${more}</div><div class="todo">${body}</div>`;
}

const reminderLine = (it, ent) => {
  const due = dueLabel(it.due);
  return `<div class="rem t${due === "Overdue" ? " od" : ""}" data-uid="${esc(it.uid)}" data-ent="${esc(ent)}"><button class="rem-check" data-done="${esc(it.uid)}" aria-label="Mark ${esc(it.summary)} done"></button><span class="hand">${esc(it.summary)}</span>${due ? `<em>${esc(due)}</em>` : ""}</div>`;
};

// Home Assistant to-do lists, the next few open ones on each person's page. Ticking one marks it
// completed in HA; "+N" opens the full list.

const remindersBy = {}; // entity → items

const remindersMissing = new Set();
export const remEntities = () => [...new Set(C.people.map(remEntityOf).filter(Boolean))];

export async function refreshReminders() {
  await Promise.all(
    remEntities().map(async (ent) => {
      try {
        remindersBy[ent] = await provider.fetchTodoItems(ent);
        remindersMissing.delete(ent);
      } catch (err) {
        // A dropped connection says nothing about the list; any other error means HA doesn't have it.
        if (err?.message !== "disconnected") {
          remindersMissing.add(ent);
          delete remindersBy[ent];
        }
      }
    }),
  );
  redraw("people");
  const sheet = $("#modal-body .rem-list");
  if (sheet) sheet.innerHTML = reminderRows(sheet.dataset.ent);
}

function parseDue(due) {
  if (!due) return null;
  return due.length === 10 ? new Date(`${due}T00:00:00`) : new Date(due);
}

function dueLabel(due) {
  const d = parseDue(due);
  if (!d) return "";
  const diff = Math.round((new Date(d).setHours(0, 0, 0, 0) - startOfDay()) / DAY);
  const time = due.length > 10 ? ` ${shortTime(d)}` : "";
  if (diff < 0 || (diff === 0 && time && d < Date.now())) return "Overdue";
  if (diff === 0) return `Today${time}`;
  if (diff === 1) return `Tomorrow${time}`;
  return d.toLocaleDateString("en-AU", { weekday: "short", day: "numeric", month: "short" });
}

// Open reminders, soonest due first; undated ones after.
const pendingReminders = (ent) =>
  (remindersBy[ent] ?? [])
    .filter((i) => i.status === "needs_action")
    .sort((a, b) => (parseDue(a.due) ?? Infinity) - (parseDue(b.due) ?? Infinity));

function reminderChip(it) {
  const due = dueLabel(it.due);
  return `<div class="tile rem ${due === "Overdue" ? "overdue" : ""}" data-uid="${esc(it.uid)}">
    <button class="rem-check" data-done="${esc(it.uid)}" aria-label="Mark ${esc(it.summary)} done"></button>
    <span class="rem-t">${esc(it.summary)}</span>${due ? `<span class="rem-due">${esc(due)}</span>` : ""}
  </div>`;
}

function reminderRows(ent) {
  const open = pendingReminders(ent);
  const done = (remindersBy[ent] ?? []).filter((i) => i.status === "completed").slice(0, 5);
  return (
    (open.map(reminderChip).join("") ||
      `<div class="empty">All clear — nothing to remind you of</div>`) +
    (done.length
      ? `<div class="sub">Done</div>${done.map((i) => `<div class="tile rem done"><span class="rem-check"></span><span class="rem-t">${esc(i.summary)}</span></div>`).join("")}`
      : "")
  );
}

async function completeReminder(uid, chip, ent) {
  chip?.classList.add("done");
  buzz();
  try {
    await provider.callService("todo", "update_item", {
      entity_id: ent,
      item: uid,
      status: "completed",
    });
  } catch {
    chip?.classList.remove("done");
    toast("Couldn't update the reminder", false);
    return;
  }
  toast("Reminder done");
  setTimeout(refreshReminders, 450);
}

// Taps on a page's reminders, or in the list sheet (which knows its list).
export function onReminderTap(e, ent = e.target.closest("[data-ent]")?.dataset.ent) {
  const done = e.target.closest("[data-done]");
  if (done) return completeReminder(done.dataset.done, done.closest(".rem"), ent);
  const more = e.target.closest("[data-more]");
  if (more) return openReminders(more.dataset.more);
  if (e.target.closest(".rem")) openReminders(ent);
}

function openReminders(ent) {
  openModal(
    C.reminders?.title ?? "Reminders",
    `<div class="rem-list" data-ent="${esc(ent)}">${reminderRows(ent)}</div>`,
    {
      size: "md",
      onOpen: (body) => body.addEventListener("click", (e) => onReminderTap(e, ent)),
    },
  );
}
