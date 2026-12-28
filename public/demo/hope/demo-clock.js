(function () {
  var HOLIDAYS = ["01-01", "04-21", "05-01", "09-07", "10-12", "11-02", "11-15", "11-20", "12-25"];
  var Real = Date, DAY = 864e5, SP = 3 * 36e5; // São Paulo é UTC-3
  function working(ms) {
    var d = new Real(ms - SP), w = d.getUTCDay();
    return w > 0 && w < 6 && HOLIDAYS.indexOf(d.toISOString().slice(5, 10)) < 0;
  }
  var now = Real.now(), hour = new Real(now - SP).getUTCHours();
  if (working(now) && hour >= 10 && hour < 17) return;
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
})();
