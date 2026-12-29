(function () {
  "use strict";
  var s = document.getElementById("splash");
  if (!s) return;
  var KEY = "swamp.splash";
  try {
    if (sessionStorage.getItem(KEY)) { s.parentNode.removeChild(s); return; }
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      s.parentNode.removeChild(s);
      return;
    }
    sessionStorage.setItem(KEY, "1");
  } catch (e) {
    s.parentNode.removeChild(s);
    return;
  }

  var v = s.querySelector("video");
  var done = false;
  function hide() {
    if (done) return;
    done = true;
    s.classList.add("out");
    setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 700);
    try { if (v) v.pause(); } catch (e) {}
  }
  if (v) {
    v.addEventListener("ended", hide);

    if (v.readyState === 0) setTimeout(hide, 1200);
    var pr = v.play();
    if (pr && pr.catch) pr.catch(function () {});
  }
  setTimeout(hide, 3600);
  s.addEventListener("click", hide);
  document.addEventListener("keydown", hide);
})();
