/* A random id for this phone. The server counts wrong codes per device. */
(function () {
  window.pantryDeviceId = function () {
    var key = "pantryDeviceId";
    try {
      var id = localStorage.getItem(key);
      if (!id || id.length < 8) {
        id = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
        localStorage.setItem(key, id);
      }
      return id;
    } catch (err) {
      return "none0000";
    }
  };
})();
