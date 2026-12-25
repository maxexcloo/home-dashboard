// The home's live state: Home Assistant, or demo data until it answers.
// Everything else reads it with st(entityId) and num(entityId).

import { C, params } from "../lib/config.js";
import { HAClient } from "./ha.js";
import { MockProvider } from "./mock.js";
import { SampleUntilConnected } from "./sample.js";

export function collectEntityIds(obj, out = new Set()) {
  if (typeof obj === "string") {
    // notify.* are services, not entities.
    if (/^[a-z_]+\.[a-z0-9_]+$/.test(obj) && !obj.startsWith("notify.")) out.add(obj);
  } else if (obj && typeof obj === "object") {
    Object.values(obj).forEach((v) => collectEntityIds(v, out));
  }
  return out;
}

export const useMock = params.has("mock") ? params.get("mock") !== "0" : C.mock || !C.ha.token;

// Transport NSW trip sensors come in families; subscribe to each trip's delay, line, arrival and feed status too.
export const transportSibling = (id, suffix) => id.replace(/_departure_from_origin$/, suffix);

export function withSiblings(ids) {
  for (const id of [...ids]) {
    if (id.endsWith("_departure_from_origin")) {
      ids.add(transportSibling(id, "_delay"));
      ids.add(transportSibling(id, "_first_leg_line_name_short"));
      ids.add(transportSibling(id, "_arrival_at_destination"));
      ids.add(transportSibling(id, "_poll_status"));
    }
  }
  return ids;
}

const liveEntityIds = () => [...withSiblings(collectEntityIds(C))];

// Without ?mock, the demo data fills the tiles until Home Assistant first connects (sampleUntilConnected).
export const provider = useMock
  ? new MockProvider(C)
  : C.sampleUntilConnected
    ? new SampleUntilConnected(new HAClient(C, liveEntityIds()), new MockProvider(C))
    : new HAClient(C, liveEntityIds());

export const st = (id) => (id ? provider.getState(id) : null);

export const num = (id) => {
  const n = parseFloat(st(id)?.state);
  return Number.isFinite(n) ? n : null;
};
