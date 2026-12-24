# 高涛的个人网站（xiaofeige）

两天从零搭建的个人网站：纯前端 + GitHub Pages 托管 + Supabase（数据库 / 登录 / 文件存储）。
**0 元**，没有服务器，没有买域名。

## 网址

- 网站：https://gjhwq.github.io/my-website/
- 管理后台：https://gjhwq.github.io/my-website/admin.html
- 登录/注册：https://gjhwq.github.io/my-website/login.html
- 代码仓库：https://github.com/gjhWQ/my-website
- Supabase 项目：https://supabase.com/dashboard/project/vzeebsqsvomvjcmbgiwq

> 旧的 `xiaofeige.netlify.app` 已停用（Netlify 免费积分用完），不要再使用。

## 技术栈

| 层 | 用什么 |
|---|---|
| 页面 | HTML + CSS + 原生 JavaScript（无框架） |
| 托管 | GitHub Pages（由 GitHub Actions 部署 `my-website/` 目录） |
| 数据库 | Supabase（PostgreSQL + REST API + RLS） |
| 登录 | Supabase Auth（邮箱 + 密码） |
| 文件存储 | Supabase Storage（公开桶 `media`） |

## 目录结构

```
my-website/                      ← 网站根目录（GitHub Pages 发布目录）
├─ style.css                     公共样式：4 个 CSS 变量 + 5 套主题 + 4 种字体
├─ guard.js                      门卫（未登录跳转）+ 右上角账号 + ⚙️设置面板
├─ login.html                    登录 / 注册
├─ admin.html                    管理员后台（下架 / 恢复 / 删除）
├─ index.html                    首页
├─ doing.html                    我在做的事
├─ skills.html                   我的技能
├─ album.html                    社区（上传 + 家园发言 + 相册 + 评论/点赞/搜索/下载）
├─ message.html                  给我留言（搜索 / 点赞 / 评论 / 删除 / 复制）
├─ code.html                     我的代码包
├─ code-lab.html                 在线代码本（编写 / 发布 / 运行 / 点赞 / 搜索）
└─ avatar.jpg、photo1.jpg、photo2.jpg
.github/workflows/pages.yml      GitHub Actions：把 my-website 发布到 Pages
```

## 数据库表（Supabase · public schema）

| 表 | 用途 | 关键字段 |
|---|---|---|
| `messages` | 留言 | name, content, user_id, hidden |
| `replies` | 留言下的评论 | message_id, author, content, user_id, hidden |
| `snippets` | 代码本 | author, lang, code, user_id, hidden |
| `media` | 相册记录 | author, kind(image/video), path, user_id, hidden |
| `media_replies` | 相册评论 | media_id, author, content, user_id, hidden |
| `posts` | 家园发言 | author, content, user_id, hidden |
| `reacts` | 点赞 + 收藏 | kind, ref_id, type('like'/'save'), user_id（唯一约束防重复） |
| `admins` | 管理员名单 | user_id |

- 存储桶：`media`（Public）
- 函数：`is_admin()`（我是不是管理员）、`my_violations()`（我被下架了几条 → ≥3 封禁）

### RLS 策略骨架

```sql
-- 读：隐藏的只有管理员能看到
create policy "read visible xx" on xx for select using (hidden = false or is_admin());
-- 写：只能写自己的
create policy "insert own xx"   on xx for insert to authenticated with check (user_id = auth.uid());
-- 删：本人或管理员
create policy "delete own or admin xx" on xx for delete to authenticated using (is_admin() or user_id = auth.uid());
-- 改（下架）：仅管理员
create policy "admin update xx" on xx for update to authenticated using (is_admin()) with check (is_admin());
```

## 核心代码套路

```js
// 1) 读
const res = await fetch(URL + "/rest/v1/messages?select=*&order=created_at.desc", { headers });

// 2) 写（带登录凭证）
const headers = {
  "apikey": KEY,
  "Content-Type": "application/json",
  "Authorization": "Bearer " + localStorage.getItem("sb_token")
};
await fetch(URL + "/rest/v1/messages", {
  method: "POST", headers,
  body: JSON.stringify({ name, content })
});

// 3) 删除（RLS 兜底，只能删自己的）
fetch(URL + "/rest/v1/messages?id=eq." + id, { method: "DELETE", headers });

// 4) 登录（Supabase Auth）
// POST /auth/v1/token?grant_type=password → 拿 access_token 存 localStorage

// 5) 沙箱运行代码
const f = document.createElement("iframe");
f.setAttribute("sandbox", "allow-scripts");
f.srcdoc = "<script>…<" + "/script>";   // 子页面 console.log → postMessage

// 6) 主题切换（CSS 变量）
document.body.setAttribute("data-theme", "dark");
localStorage.setItem("theme", "dark");
```

## 踩过的坑

1. 浏览器翻译会把代码翻坏 → 在 GitHub / Supabase 改代码前先关翻译；
2. 拖文件夹多一层 → 发布目录要设成 `my-website`；
3. Netlify 新账号是积分制（约 20 次部署用完）→ 迁到 GitHub Pages；
4. 全局 `button{color:#fff}` 会把白底按钮变白底白字 → 补 `color:#333`；
5. 主题切换没反应 → CSS 里必须有 `body[data-theme=…]` 规则；
6. Supabase 闲置 7 天暂停项目（进后台点 Restore）；登录 token 约 1 小时过期；
7. `publishable` key 可以公开，`secret / service_role` key 绝不能写进前端；
8. SQL 里有一条报错 → 整段回滚，要分段执行看 Success。

## 待办

- [ ] 📦 收藏（☆）+「我的仓库」页（`reacts` 表 `type='save'` 已就绪）
- [ ] 👤 个人主页（`me.html`，按 `user_id` 查询）
- [ ] 留言页加「📋 复制」
- [ ] 寒假：系统学 JavaScript
