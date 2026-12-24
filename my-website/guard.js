/* guard.js —— 登录门卫 + ⚙️设置面板 + 管理员判断 + 违规封禁 */
(function () {
  var SB_URL = "https://vzeebsqsvomvjcmbgiwq.supabase.co";
  var SB_KEY = "sb_publishable_SOd2PBNLqWHZ-5RCUd8Lbw_i9Ac2ZYT";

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

  window.sbUserId = function () {
    var t = localStorage.getItem("sb_token") || "";
    if (!t) return "";
    try {
      var base = t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      return JSON.parse(atob(base)).sub || "";
    } catch (e) { return ""; }
  };

  var __adminCache = null;
  window.sbIsAdmin = async function () {
    if (__adminCache !== null) return __adminCache;
    var me = window.sbUserId();
    if (!me) { __adminCache = false; return false; }
    try {
      var r = await fetch(SB_URL + "/rest/v1/admins?select=user_id&user_id=eq." + me, { headers: { "apikey": SB_KEY } });
      var d = await r.json();
      __adminCache = Array.isArray(d) && d.length > 0;
    } catch (e) { __adminCache = false; }
    return __adminCache;
  };

  async function isBanned() {
    var t = localStorage.getItem("sb_token");
    if (!t) return false;
    try {
      var res = await fetch(SB_URL + "/rest/v1/rpc/my_violations", {
        method: "POST",
        headers: { "apikey": SB_KEY, "Authorization": "Bearer " + t, "Content-Type": "application/json" },
        body: "{}"
      });
      var n = await res.json();
      return (typeof n === "number" && n >= 3);
    } catch (e) { return false; }
  }

  var THEMES = { cream: "🎨 奶油白", light: "☀️ 浅色", dark: "🌙 深色", forest: "🌲 森林绿", sky: "🌤 天空蓝" };
  var FONTS = { modern: "现代（默认）", kai: "楷书", song: "宋体", cao: "行书 / 草书" };
  var SIZES = { small: "小", normal: "标准（默认）", large: "大" };
  var ZOOMS = { small: "0.9", normal: "1", large: "1.12" };

  function applyTheme(n) { if (!THEMES[n]) n = "cream"; document.body.setAttribute("data-theme", n); }
  function applyFont(n) { if (!FONTS[n]) n = "modern"; document.body.setAttribute("data-font", n); }
  function applyAccent(c) { if (c) document.body.style.setProperty("--accent", c); }
  function applySize(n) { if (!ZOOMS[n]) n = "normal"; document.body.style.zoom = ZOOMS[n]; }

  window.addEventListener("DOMContentLoaded", function () {
    applyTheme(localStorage.getItem("theme") || "cream");
    applyFont(localStorage.getItem("font") || "modern");
    applyAccent(localStorage.getItem("custom_accent"));
    applySize(localStorage.getItem("size") || "normal");

    if (loggedIn) {
      isBanned().then(function (b) {
        if (b) {
          localStorage.removeItem("sb_token");
          localStorage.removeItem("sb_email");
          localStorage.removeItem("sb_time");
          document.body.innerHTML =
            '<div style="max-width:440px;margin:80px auto;text-align:center;font-family:sans-serif;">' +
            '<h1>🚫 账号已被封禁</h1>' +
            '<p>你发布的内容被下架 3 次，已不允许访问本站。</p>' +
            '</div>';
        }
      });
    }

    var nick = localStorage.getItem("nickname") || "";
    if (nick) {
      ["msg-name", "author", "post-author"].forEach(function (id) {
        var el = document.getElementById(id);
        if (el && !el.value) el.value = nick;
      });
    }

    var bar = document.createElement("div");
    bar.style.cssText = "position:fixed;top:12px;right:16px;z-index:99;display:flex;gap:6px;align-items:center;font-size:13px;";
    document.body.appendChild(bar);

    var gear = document.createElement("button");
    gear.textContent = "⚙️";
    gear.title = "设置";
    gear.style.cssText = "padding:4px 10px;border-radius:999px;font-size:15px;background:#fff;border:1px solid #eee;box-shadow:0 2px 10px rgba(0,0,0,.08);cursor:pointer;";
    bar.appendChild(gear);

    var acc = document.createElement("button");
    acc.style.cssText = "padding:6px 14px;border-radius:999px;font-size:13px;background:#fff;color:#333;border:1px solid #eee;box-shadow:0 2px 10px rgba(0,0,0,.08);cursor:pointer;";
    if (loggedIn) {
      acc.textContent = localStorage.getItem("sb_email") + " · 退出";
      acc.onclick = function () {
        localStorage.removeItem("sb_token");
        localStorage.removeItem("sb_email");
        localStorage.removeItem("sb_time");
        location.href = "index.html";
      };
    } else {
      acc.textContent = "登录 / 注册";
      acc.onclick = function () { location.href = "login.html"; };
    }
    bar.appendChild(acc);

    var panel = document.createElement("div");
    panel.style.cssText = "position:fixed;top:56px;right:16px;z-index:99;width:280px;background:#fff;color:#333;border-radius:16px;box-shadow:0 8px 30px rgba(0,0,0,.15);padding:16px 18px;font-size:14px;display:none;";

    panel.innerHTML =
      "<h3 style='margin:0 0 10px;font-size:15px;'>⚙️ 设置</h3>" +
      "<p style='margin:8px 0 4px;color:#888;font-size:12px;'>主题</p>" +
      "<select id='set-theme' style='width:100%;padding:6px 10px;border-radius:10px;border:1px solid #ddd;'></select>" +
      "<p style='margin:12px 0 4px;color:#888;font-size:12px;'>字体</p>" +
      "<select id='set-font' style='width:100%;padding:6px 10px;border-radius:10px;border:1px solid #ddd;'></select>" +
      "<p style='margin:12px 0 4px;color:#888;font-size:12px;'>字号</p>" +
      "<select id='set-size' style='width:100%;padding:6px 10px;border-radius:10px;border:1px solid #ddd;'></select>" +
      "<p style='margin:12px 0 4px;color:#888;font-size:12px;'>默认昵称</p>" +
      "<input id='set-nick' type='text' placeholder='留言/发代码时自动填' maxlength='20' style='width:100%;padding:6px 10px;border-radius:10px;border:1px solid #ddd;'>" +
      "<p style='margin:12px 0 4px;color:#888;font-size:12px;'>强调色（自定义）</p>" +
      "<input id='set-accent' type='color' style='width:50px;height:32px;padding:0;border:none;background:none;'>" +
      "<hr style='border:none;border-top:1px solid #eee;margin:14px 0;'>" +
      "<button id='set-repo' style='width:100%;margin-bottom:8px;'>📦 我的仓库（即将上线）</button>" +
      "<button id='set-me' style='width:100%;margin-bottom:8px;'>👤 个人主页（即将上线）</button>" +
      "<button id='set-admin' style='width:100%;margin-bottom:8px;display:none;'>🛡️ 管理员后台</button>" +
      "<button id='set-admin' style='width:100%;margin-bottom:8px;display:none;'>🛡️ 管理员后台</button>" +
      "<button id='set-reset' style='width:100%;'>🧹 恢复默认设置</button>";
    

    document.body.appendChild(panel);
        window.sbIsAdmin().then(function (ok) {
      if (!ok) return;
      var b = panel.querySelector("#set-admin");
      if (b) {
        b.style.display = "block";
        b.onclick = function () { location.href = "admin.html"; };
      }
    });

    var selT = panel.querySelector("#set-theme");
    Object.keys(THEMES).forEach(function (k) { var o = document.createElement("option"); o.value = k; o.textContent = THEMES[k]; selT.appendChild(o); });
    selT.value = localStorage.getItem("theme") || "cream";
    selT.onchange = function () { localStorage.setItem("theme", selT.value); applyTheme(selT.value); };

    var selF = panel.querySelector("#set-font");
    Object.keys(FONTS).forEach(function (k) { var o = document.createElement("option"); o.value = k; o.textContent = FONTS[k]; selF.appendChild(o); });
    selF.value = localStorage.getItem("font") || "modern";
    selF.onchange = function () { localStorage.setItem("font", selF.value); applyFont(selF.value); };

    var selS = panel.querySelector("#set-size");
    Object.keys(SIZES).forEach(function (k) { var o = document.createElement("option"); o.value = k; o.textContent = SIZES[k]; selS.appendChild(o); });
    selS.value = localStorage.getItem("size") || "normal";
    selS.onchange = function () { localStorage.setItem("size", selS.value); applySize(selS.value); };

    var nickInput = panel.querySelector("#set-nick");
    nickInput.value = localStorage.getItem("nickname") || "";
    nickInput.oninput = function () { localStorage.setItem("nickname", nickInput.value.trim()); };

    var accPicker = panel.querySelector("#set-accent");
    accPicker.value = localStorage.getItem("custom_accent") || "#e07a5f";
    accPicker.oninput = function () { localStorage.setItem("custom_accent", accPicker.value); applyAccent(accPicker.value); };

    panel.querySelector("#set-repo").onclick = function () { alert("📦「我的仓库」还在开发中，敬请期待～"); };
    panel.querySelector("#set-me").onclick = function () { alert("👤「个人主页」还在开发中，敬请期待～"); };

    panel.querySelector("#set-reset").onclick = function () {
      ["theme", "font", "size", "custom_accent", "nickname"].forEach(function (k) { localStorage.removeItem(k); });
      location.reload();
    };

        window.sbIsAdmin().then(function (ok) {
      if (!ok) return;
      var b = panel.querySelector("#set-admin");
      if (b) {
        b.style.display = "block";
        b.onclick = function () { location.href = "admin.html"; };
      }
    });
    gear.onclick = function () { panel.style.display = (panel.style.display === "none") ? "block" : "none"; };

    document.addEventListener("click", function (e) {
      if (panel.style.display === "block" && !panel.contains(e.target) && e.target !== gear) panel.style.display = "none";
    });
  });
})();
