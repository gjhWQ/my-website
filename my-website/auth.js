/* auth.js —— 全站通用登录模块（Supabase Auth：邮箱 + 密码） */
(function () {
  const SB_URL = "https://vzeebsqsvomvjcmbgiwq.supabase.co";
  const SB_KEY = "sb_publishable_SOd2PBNLqWHZ-5RCUd8Lbw_i9Ac2ZYT";

  window.sbToken = function () { return localStorage.getItem("sb_token") || ""; };
  window.sbEmail = function () { return localStorage.getItem("sb_email") || ""; };
  window.sbHeaders = function (extra) {
    const h = { "apikey": SB_KEY };
    if (window.sbToken()) h["Authorization"] = "Bearer " + window.sbToken();
    return Object.assign(h, extra || {});
  };

  async function signIn(email, password) {
    const res = await fetch(SB_URL + "/auth/v1/token?grant_type=password", {
      method: "POST",
      headers: { "apikey": SB_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ email: email, password: password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error_description || data.msg || "登录失败");
    localStorage.setItem("sb_token", data.access_token);
    localStorage.setItem("sb_email", email);
    return data;
  }

  async function signUp(email, password) {
    const res = await fetch(SB_URL + "/auth/v1/signup", {
      method: "POST",
      headers: { "apikey": SB_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ email: email, password: password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.msg || data.error_description || "注册失败");
    if (data.access_token) {
      localStorage.setItem("sb_token", data.access_token);
      localStorage.setItem("sb_email", email);
    }
    return data;
  }

  function signOut() {
    localStorage.removeItem("sb_token");
    localStorage.removeItem("sb_email");
  }

  function inputBox(placeholder, type) {
    const el = document.createElement("input");
    el.type = type;
    el.placeholder = placeholder;
    el.style.cssText = "width:150px;padding:6px 10px;border:1px solid #ddd;border-radius:8px;font-size:14px;";
    return el;
  }

  function renderBar() {
    const bar = document.getElementById("auth-bar");
    if (!bar) return;
    bar.innerHTML = "";

    if (window.sbEmail()) {
      const span = document.createElement("span");
      span.textContent = "已登录：" + window.sbEmail();
      const out = document.createElement("button");
      out.textContent = "退出";
      out.onclick = function () { signOut(); renderBar(); };
      bar.appendChild(span);
      bar.appendChild(out);
      return;
    }

    const email = inputBox("邮箱", "email");
    const pwd = inputBox("密码（6位以上）", "password");
    const btnUp = document.createElement("button");
    btnUp.textContent = "注册";
    const btnIn = document.createElement("button");
    btnIn.textContent = "登录";
    const msg = document.createElement("span");
    msg.style.cssText = "color:#888;font-size:13px;";

    btnIn.onclick = async function () {
      msg.textContent = "登录中…";
      try { await signIn(email.value.trim(), pwd.value); renderBar(); }
      catch (e) { msg.textContent = e.message; }
    };
    btnUp.onclick = async function () {
      msg.textContent = "注册中…";
      try {
        const d = await signUp(email.value.trim(), pwd.value);
        if (d.access_token) { renderBar(); }
        else { msg.textContent = "注册成功！请去邮箱点确认链接，再回来登录"; }
      } catch (e) { msg.textContent = e.message; }
    };

    bar.appendChild(email);
    bar.appendChild(pwd);
    bar.appendChild(btnUp);
    bar.appendChild(btnIn);
    bar.appendChild(msg);
  }

  function makeBar() {
    const nav = document.querySelector("nav");
    if (!nav) return;
    const bar = document.createElement("div");
    bar.id = "auth-bar";
    bar.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:flex-end;margin:0 0 18px;font-size:14px;";
    nav.parentNode.insertBefore(bar, nav.nextSibling);
    renderBar();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", makeBar);
  } else {
    makeBar();
  }
})();
