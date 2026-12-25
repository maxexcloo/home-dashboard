// Demo data provider with the same interface as HAClient (see ha.js).

const MIN = 60000;

// Stable per-entity number so each fake history curve looks different.
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7);

export class MockProvider {
  constructor(config) {
    this.config = config;
    this.states = new Map();
    this.listeners = { state: new Set(), status: new Set() };
    this.status = "mock";
  }

  on(evt, cb) {
    this.listeners[evt].add(cb);
    return () => this.listeners[evt].delete(cb);
  }

  getState(id) {
    return this.states.get(id) ?? null;
  }

  connect() {
    this._seed();
    this.listeners.status.forEach((cb) => cb(this.status));
    this._emit();
    setInterval(() => this._tick(), 3000);
  }

  reconnect() {}

  _emit(ids = null) {
    this.listeners.state.forEach((cb) => cb(ids));
  }

  _set(id, state, attributes = {}, ageMin = 0) {
    if (!id) return;
    const ts = new Date(Date.now() - ageMin * MIN).toISOString();
    const prev = this.states.get(id);
    this.states.set(id, {
      entity_id: id,
      state: String(state),
      attributes: { ...(prev?.attributes || {}), ...attributes },
      last_changed: prev && prev.state === String(state) ? prev.last_changed : ts,
      last_updated: ts,
    });
  }

  _seed() {
    const c = this.config;
    this._set(c.home.zone, "0", {
      latitude: -33.879,
      longitude: 151.22,
      radius: 100,
      friendly_name: "Home",
    });

    const weather = [
      {
        state: "sunny",
        temperature: 24,
        humidity: 58,
        wind_speed: 12,
        wind_bearing: 45,
        uv_index: 7,
      },
      {
        state: "partlycloudy",
        temperature: 14,
        humidity: 64,
        wind_speed: 8,
        wind_bearing: 315,
        uv_index: 3,
      },
    ];
    c.cities.forEach((city, i) => {
      const { state, ...attrs } = weather[i % weather.length];
      this._set(city.weather, state, { ...attrs, wind_speed_unit: "km/h", temperature_unit: "°C" });
    });

    const people = [
      {
        battery: 72,
        ago: 12,
        place: "Town Hall",
        area: "Sydney CBD",
        lat: -33.8732,
        lon: 151.2061,
      },
      {
        battery: 45,
        ago: 3,
        place: "Central Station",
        area: "Sydney CBD",
        lat: -33.8832,
        lon: 151.2063,
      },
    ];
    const friends = [
      { ago: 6, place: "Bondi Beach", area: "Bondi", lat: -33.8915, lon: 151.2767 },
      { ago: 25, place: "Manly Wharf", area: "Manly", lat: -33.8002, lon: 151.2843 },
      { ago: 2, place: "King Street", area: "Newtown", lat: -33.896, lon: 151.18 },
    ];
    const place = (entity, location, m) => {
      this._set(entity, "not_home", { latitude: m.lat, longitude: m.lon, gps_accuracy: 12 }, m.ago);
      this._set(
        location,
        `${m.place}, ${m.area} NSW, Australia`,
        { Name: m.place, Locality: m.area },
        m.ago,
      );
    };
    c.people.forEach((p, i) => {
      const m = people[i % people.length];
      place(p.person, p.location, m);
      this._set(p.battery, m.battery, { unit_of_measurement: "%" }, m.ago);
    });
    c.friends.forEach((f, i) => place(f.entity, f.location, friends[i % friends.length]));

    const air = [
      { pm25: 8, co2: 620, voc: 120, temperature: 23.4, humidity: 52 },
      { pm25: 14, co2: 1050, voc: 210, temperature: 22.1, humidity: 57 },
    ];
    const units = { pm25: "µg/m³", co2: "ppm", voc: "ppb", temperature: "°C", humidity: "%" };
    c.airQuality.forEach((room, i) => {
      for (const [k, unit] of Object.entries(units))
        this._set(room[k], air[i % air.length][k], { unit_of_measurement: unit });
    });

    c.cameras.forEach((cam) => this._set(cam.entity, "recording", { friendly_name: cam.name }));

    const v = c.vacuum;
    this._set(v.entity, "cleaning", { battery_level: 76, friendly_name: v.name });
    this._set(v.status, "segment_cleaning");
    this._set(v.progress, 45, { unit_of_measurement: "%" });
    this._set(v.battery, 76, { unit_of_measurement: "%" });
    this._set(v.room, v.defaultRoom);
    this._set(v.mopMode, "moderate", { options: ["off", "mild", "moderate", "intense"] });
    this._set(v.cleanArea, 18.5, { unit_of_measurement: "m²" });
    this._set(v.cleanTime, 24, { unit_of_measurement: "min" });
    this._set(v.dockError, "water_empty");
    this._set(v.waterShortage, "on");
    this._set(v.dirtyWaterBox, "off");
    Object.entries({
      filter: 129,
      mainBrush: 270,
      sideBrush: -73,
      sensors: -139,
      strainer: 40,
    }).forEach(([k, h]) => this._set(v.parts?.[k], h, { unit_of_measurement: "h" }));

    // Departures rounded to 5 minutes around now; the first ferry has already left.
    const round5 = (d) => new Date(Math.round(d / (5 * MIN)) * 5 * MIN);
    const offsets = [
      [-15, 30, 120],
      [-5, 25, 55],
    ];
    const dest = ["Circular Quay", "Central"];
    c.transport.forEach((group, gi) => {
      group.entities.forEach((id, i) => {
        const t = round5(Date.now() + (offsets[gi % 2][i] ?? 60 * i) * MIN);
        this._set(id, "scheduled", {
          departure_time: t.toISOString(),
          delay: gi === 1 && i === 2 ? 4 : 0,
          destination: group.to ?? dest[gi % 2],
        });
      });
    });
  }

  _tick() {
    const v = this.config.vacuum;
    const num = (id) => parseFloat(this.getState(id)?.state) || 0;
    const status = this.getState(v.status)?.state;

    if (status === "segment_cleaning") {
      const p = Math.min(100, num(v.progress) + 0.5);
      this._set(v.progress, p);
      this._set(v.cleanArea, (num(v.cleanArea) + 0.2).toFixed(1));
      this._set(v.cleanTime, (num(v.cleanTime) + 0.05).toFixed(1));
      this._set(v.battery, Math.max(5, num(v.battery) - 0.05).toFixed(1));
      if (p >= 100) this._setVacuum("returning", "returning_home");
    } else if (status === "returning_home") {
      this._setVacuum("docked", "charging");
    } else if (status === "charging") {
      const b = Math.min(100, num(v.battery) + 0.5);
      this._set(v.battery, b.toFixed(1));
      if (b >= 100) this._set(v.status, "charging_complete");
    }

    for (const room of this.config.airQuality) {
      if (room.co2) this._set(room.co2, Math.round(num(room.co2) + (Math.random() - 0.5) * 12));
      if (room.pm25)
        this._set(room.pm25, Math.max(1, num(room.pm25) + (Math.random() - 0.5) * 0.6).toFixed(1));
    }
    this._emit();
  }

  _setVacuum(state, status) {
    this._set(this.config.vacuum.entity, state);
    this._set(this.config.vacuum.status, status);
  }

  // Each person's list gets their own reminders; any other list gets all of them.
  async fetchTodoItems(entity = "") {
    const mine = [
      ["r2", "r3", "r6"],
      ["r1", "r4", "r5"],
    ][this.config.people.findIndex((p) => p.reminders === entity)];
    return (await this.allTodo()).filter((i) => !mine || mine.includes(i.uid));
  }

  async allTodo() {
    if (!this.todo) {
      const day = (n) => {
        const d = new Date();
        d.setDate(d.getDate() + n);
        return d.toISOString().slice(0, 10);
      };
      this.todo = [
        { uid: "r1", summary: "Pay strata levy", status: "needs_action", due: day(-1) },
        { uid: "r2", summary: "Buy dog food", status: "needs_action", due: day(0) },
        { uid: "r3", summary: "Book Seoul flights", status: "needs_action", due: day(2) },
        { uid: "r4", summary: "Call mum", status: "needs_action" },
        { uid: "r5", summary: "Return library books", status: "needs_action" },
        { uid: "r6", summary: "Water the balcony plants", status: "completed" },
      ];
    }
    return this.todo.map((i) => ({ ...i }));
  }

  async callService(domain, service, data = {}) {
    if (domain === "todo" && service === "update_item") {
      const item = this.todo?.find((i) => i.uid === data.item || i.summary === data.item);
      if (item) item.status = data.status ?? item.status;
      return;
    }
    if (domain !== "vacuum") return;
    const v = this.config.vacuum;
    if (service === "start") {
      if (this.getState(v.status)?.state !== "paused") {
        this._set(v.progress, 0);
        this._set(v.cleanArea, 0);
        this._set(v.cleanTime, 0);
      }
      this._setVacuum("cleaning", "segment_cleaning");
    } else if (service === "pause") this._setVacuum("paused", "paused");
    else if (service === "return_to_base") this._setVacuum("returning", "returning_home");
    this._emit();
  }

  // No state history in the demo (Bingo's map then shows the run without its finished rooms).
  async fetchStateHistory() {
    return {};
  }

  // Wobbles around the sensor's current value; CO₂ also climbs overnight in the bedroom.
  async fetchHistory(entityId, start) {
    const base = parseFloat(this.getState(entityId)?.state) || 10;
    const seed = hash(entityId);
    const out = [];
    for (let t = +start; t <= Date.now(); t += 10 * MIN) {
      const h = new Date(t).getHours() + new Date(t).getMinutes() / 60;
      const night = entityId.includes("co2") ? Math.exp(-((h - 5) ** 2) / 8) * 0.5 : 0;
      out.push({
        t,
        v:
          base *
          (1 + 0.15 * Math.sin(t / 5e6 + seed) + 0.06 * Math.sin(t / 1.3e6 + seed * 3) + night),
      });
    }
    out.push({ t: Date.now(), v: base });
    return out;
  }

  async fetchForecast(entityId) {
    const cur = this.getState(entityId);
    const t = parseFloat(cur?.attributes?.temperature) || 20;
    const conditions = [
      cur?.state ?? "sunny",
      "partlycloudy",
      "rainy",
      "cloudy",
      "sunny",
      "sunny",
      "partlycloudy",
    ];
    return conditions.map((condition, i) => {
      const d = new Date();
      d.setDate(d.getDate() + i);
      d.setHours(12, 0, 0, 0);
      const swing = Math.sin(i + hash(entityId)) * 3;
      return {
        datetime: d.toISOString(),
        condition,
        temperature: Math.round(t + 2 + swing),
        templow: Math.round(t - 6 + swing),
        precipitation_probability: condition === "rainy" ? 70 : condition === "cloudy" ? 30 : 5,
      };
    });
  }

  async fetchCalendarEvents() {
    // The first or second person's calendar, or the shared one.
    const [first, second] = this.config.people.map((p) => p.name);
    const cal = (who) =>
      this.config.calendars.find((c) => (who ? c.person === who : Array.isArray(c.person)))?.entity;
    const at = (h, m) => new Date(new Date().setHours(h, m, 0, 0));
    return [
      ["Team Standup", second, 9, 0, 30, "Zoom"],
      ["Design Review", second, 10, 30, 60, "Level 4, Room Harbour"],
      ["Lunch together", null, 12, 0, 60, "Café"],
      ["Strategy Review", first, 13, 30, 120, "Level 12, Boardroom"],
      ["1:1 with Manager", second, 14, 0, 60, "Zoom", "Quarterly goals and the dashboard project."],
      ["Coffee", second, 16, 0, 60, "Café"],
      ["Pilates", first, 17, 30, 60, "Studio", "Bring a mat."],
      ["Walk the dog", first, 19, 0, 30, "Park"],
      // Tomorrow (+24 hours).
      ["Haircut", first, 24 + 10, 0, 60, "Salon"],
      ["Gym", second, 24 + 7, 0, 60, "Gym"],
      ["Team planning", second, 24 + 10, 0, 90, "Level 4"],
      ["Dinner with friends", null, 24 + 19, 0, 120, "Restaurant"],
    ]
      .map(([summary, key, h, m, dur, location, description]) => ({
        summary,
        start: at(h, m),
        end: new Date(+at(h, m) + dur * MIN),
        allDay: false,
        location,
        description,
        calendar: cal(key),
      }))
      .concat(
        // An all-day plan together tomorrow.
        {
          summary: "Diwali with friends",
          start: at(24, 0),
          end: at(48, 0),
          allDay: true,
          calendar: cal(null),
        },
      );
  }

  cameraUrl() {
    return null;
  }

  imageUrl() {
    return null;
  }
}
