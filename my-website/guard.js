/* guard.js —— ① 受保护页面检查登录 ② 右上角显示 登录/退出 */
(function () {
  // 需要登录才能看的页面（以后加新功能页：把文件名加进这个数组就行）
  var PROTECTED = ["album.html", "code-lab.html"];

  var page = location.pathname.split("/").pop() || "index.html";
  var token = localStorage.getItem("sb_token");
  var time = Number(localStorage.getItem("sb_time") || 0);
  var loggedIn = !!token && time > 0 && (Date.now() - time < 50 * 60 * 1000);

  if (!loggedIn) {
    localStorage.removeItem("sb_token");
    localStorage.removeItem("sb_email");
    localStorage.removeItem("sb_time");
    if (PROTECTED.indexOf(page) !== -1) {
      location.replace("login.html?next=" + encodeURIComponent(location.pathname + location.search));
      return;
    }
  }

  window.addEventListener("DOMContentLoaded", function () {
    var box = document.createElement("div");
    box.style.cssText = "position:fixed;top:12px;right:16px;z-index:99;font-size:13px;background:#fff;padding:6px 14px;border-radius:999px;box-shadow:0 2px 10px rgba(0,0,0,.08);";

    if (loggedIn) {
      box.textContent = localStorage.getItem("sb_email") + " · 退出";
      box.style.cursor = "pointer";
      box.onclick = function () {
        localStorage.removeItem("sb_token");
        localStorage.removeItem("sb_email");
        localStorage.removeItem("sb_time");
        location.href = "index.html";
      };
    } else {
      var a = document.createElement("a");
      a.href = "login.html";
      a.textContent = "登录 / 注册";
      a.style.cssText = "color:#e07a5f;text-decoration:none;";
      box.appendChild(a);
    }
    document.body.appendChild(box);
  });
    // 从登录 token 里解出当前用户 id
  window.sbUserId = function () {
    var t = localStorage.getItem("sb_token") || "";
    if (!t) return "";
    try {
      var base = t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      return JSON.parse(atob(base)).sub || "";
    } catch (e) { return ""; }
  };
})();
