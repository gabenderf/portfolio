(function () {
  var HOLIDAYS = ["01-01", "04-21", "05-01", "09-07", "10-12", "11-02", "11-15", "11-20", "12-25"];
  var Real = Date, DAY = 864e5, SP = 3 * 36e5; // São Paulo é UTC-3
  function working(ms) {
    var d = new Real(ms - SP), w = d.getUTCDay();
    return w > 0 && w < 6 && HOLIDAYS.indexOf(d.toISOString().slice(5, 10)) < 0;
  }
  var now = Real.now(), hour = new Real(now - SP).getUTCHours();
  if (!(working(now) && hour >= 10 && hour < 17)) {
    var midnight = Math.floor((now - SP) / DAY) * DAY + SP;
    if (hour < 10 || !working(now)) do { midnight -= DAY; } while (!working(midnight));
    var offset = midnight + (14 * 60 + 20) * 6e4 - now;
    function Demo() {
      var a = arguments;
      if (!new.target) return new Real(Real.now() + offset).toString();
      return Reflect.construct(Real, a.length ? a : [Real.now() + offset], new.target);
    }
    Demo.prototype = Real.prototype;
    Object.setPrototypeOf(Demo, Real);
    Demo.now = function () { return Real.now() + offset; };
    Real.prototype.constructor = Demo;
    window.Date = Demo;
  }

  // Quando embutido no portfólio, pausa timers, intervalos e rAFs enquanto a seção estiver fora da tela.
  if (window !== window.top) {
    var paused = false;
    var nativeSetInterval = window.setInterval.bind(window);
    var nativeSetTimeout = window.setTimeout.bind(window);
    var nativeClearTimeout = window.clearTimeout.bind(window);
    var nativeRaf = window.requestAnimationFrame.bind(window);
    var nativeCancelRaf = window.cancelAnimationFrame.bind(window);
    var queuedRafs = new Map();
    var queuedTimeouts = new Map();
    var fakeRafId = 1e6;

    window.setInterval = function (fn, ms) {
      if (typeof fn !== "function") return nativeSetInterval.apply(window, arguments);
      var rest = Array.prototype.slice.call(arguments, 2);
      return nativeSetInterval(function () { if (!paused) fn.apply(window, rest); }, ms);
    };
    window.setTimeout = function (fn, ms) {
      if (typeof fn !== "function") return nativeSetTimeout.apply(window, arguments);
      var rest = Array.prototype.slice.call(arguments, 2);
      var id = nativeSetTimeout(function () {
        if (!paused) { fn.apply(window, rest); }
        else { queuedTimeouts.set(id, function () { fn.apply(window, rest); }); }
      }, ms);
      return id;
    };
    window.clearTimeout = function (id) {
      queuedTimeouts.delete(id);
      nativeClearTimeout(id);
    };
    window.requestAnimationFrame = function (cb) {
      if (!paused) return nativeRaf(cb);
      var id = ++fakeRafId;
      queuedRafs.set(id, cb);
      return id;
    };
    window.cancelAnimationFrame = function (id) {
      if (!queuedRafs.delete(id)) nativeCancelRaf(id);
    };
    try {
      Object.defineProperty(document, "hidden", { configurable: true, get: function () { return paused; } });
      Object.defineProperty(document, "visibilityState", { configurable: true, get: function () { return paused ? "hidden" : "visible"; } });
    } catch (e) {}
    window.__hopeSetPaused = function (next) {
      next = !!next;
      if (next === paused) return;
      paused = next;
      try {
        document.dispatchEvent(new Event("visibilitychange"));
        window.dispatchEvent(new Event(paused ? "blur" : "focus"));
      } catch (e) {}
      if (!paused) {
        if (queuedTimeouts.size) {
          var tBatch = Array.from(queuedTimeouts.values());
          queuedTimeouts.clear();
          for (var j = 0; j < tBatch.length; j++) nativeSetTimeout(tBatch[j], 0);
        }
        if (queuedRafs.size) {
          var batch = Array.from(queuedRafs.values());
          queuedRafs.clear();
          for (var i = 0; i < batch.length; i++) nativeRaf(batch[i]);
        }
      }
    };
  }
})();
