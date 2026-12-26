// Shows the demo data until Home Assistant connects for the first time, then hands over to the
// live client for good. Same interface as HAClient (see ha.js); while the demo data is showing,
// the status is "sample" so the header pill can say so.

export class SampleUntilConnected {
  constructor(live, sample) {
    this.live = live;
    this.sample = sample;
    this.usingSample = true;
    this.listeners = { state: new Set(), status: new Set() };

    live.on("status", (s) => {
      if (s === "connected" && this.usingSample) {
        this.usingSample = false;
        this.sample.stop();
        this._emit("state", null);
      }
      this._emit("status", this.status);
    });
    live.on("state", (ids) => !this.usingSample && this._emit("state", ids));
    sample.on("state", (ids) => this.usingSample && this._emit("state", ids));
  }

  get status() {
    return this.usingSample ? "sample" : this.live.status;
  }

  get src() {
    return this.usingSample ? this.sample : this.live;
  }

  on(evt, cb) {
    this.listeners[evt].add(cb);
    return () => this.listeners[evt].delete(cb);
  }

  connect() {
    this.sample.connect();
    this._emit("status", this.status);
    this.live.connect();
  }

  reconnect() {
    this.live.reconnect();
  }

  getState(id) {
    return this.src.getState(id);
  }

  callService(...args) {
    return this.src.callService(...args);
  }

  fetchHistory(...args) {
    return this.src.fetchHistory(...args);
  }

  fetchStateHistory(...args) {
    return this.src.fetchStateHistory(...args);
  }

  fetchCalendarEvents(...args) {
    return this.src.fetchCalendarEvents(...args);
  }

  fetchHolidays(...args) {
    return this.src.fetchHolidays(...args);
  }

  fetchTodoItems(...args) {
    return this.src.fetchTodoItems(...args);
  }

  fetchForecast(...args) {
    return this.src.fetchForecast(...args);
  }

  imageUrl(id) {
    return this.src.imageUrl(id);
  }

  cameraUrl(id) {
    return this.src.cameraUrl(id);
  }

  _emit(evt, arg) {
    this.listeners[evt].forEach((cb) => cb(arg));
  }
}
