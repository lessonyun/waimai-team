# 外卖组队 · waimai-team

> **京东外卖 / 美团拼好饭 / 淘宝闪购** 三平台 **拼团口令互助池**。  
> 用户粘贴自己用过的拼团口令贡献给池子，就能换额度去使用别人的口令拿额外券。  
> 一句话：**先帮别人，再被帮**。

线上 demo：<https://wdzd.52xnz.cn>

![Nuxt](https://img.shields.io/badge/Nuxt-3.14-00DC82?logo=nuxt.js&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-5.22-2D3748?logo=prisma&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-file--db-003B57?logo=sqlite&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-blue.svg)

---

## ✨ 核心玩法

```
        ┌──────────────────────────────────────┐
        │  1. 用户 A 粘贴自己用过的拼团口令    │   ─→  得到 1 次贡献，换 3 次使用额度
        ├──────────────────────────────────────┤
        │  2. 用户 B 在列表里点「我要用」      │   ─→  消耗 1 次额度，跳到对应 App / 小程序
        ├──────────────────────────────────────┤
        │  3. 口令被使用满 N 次后自动下架      │
        └──────────────────────────────────────┘
```

支持的口令格式（自动识别）：

- 京东 App 口令：`复制打开京东app...￥xxxxxxxxx￥ XXxxxx`
- 京东 / 美团 / 淘宝 微信小程序码：`#小程序://xxx/xxxxxxxxxxxxx`
- 纯字符串口令 / 团号：自定义平台时可启用

---

## 🧩 功能一览

### 用户端 `/kl`
- 多平台 Tab 切换（京东外卖、美团拼好饭、淘宝闪购，可在后台增减）
- 粘贴自动识别口令类型 + 提取核心串
- 口令列表实时刷新（SSE）+ 倒序展示，标签筛选（如 `4-3` / `5-4` / `三人团`）
- "官方大额券" 弹窗 / "干饭方案" 一键复制 / 站内自定义入口按钮
- 匿名 session（cookie 指纹），无需注册即可贡献和使用
- 移动端 H5 适配，纯 SSR + Tailwind

### 后台 `/admin`
- 账号 / 密码登录（scrypt 哈希，cookie session）
- 仪表盘：今日新增 / 使用 / 在用 / 总数
- 活动管理：增删改活动、开关、跳转 URL、文案、配额
- 入口按钮（Entries）：拖拽配置首页"领平台券""官方大额券"等按钮
- 官方券（Promos）：置顶展示在列表上方，可设标签 / 颜色 / 跳转
- 口令管理：搜索、封禁、删除、查看用户指纹 / IP
- 系统设置（KV）：主题色、关于文案、群二维码、首页提示文字……
- 修改密码、操作审计日志（AuditLog）

### 防滥用
- IP + sessionKey 双指纹
- 每小时单 IP 添加上限（可配）
- 口令耗尽自动下架；管理员可手动封禁
- 贡献额度有时间窗口（默认 24h）

---

## 🛠 技术栈

| 层    | 选型                                       |
| ----- | ------------------------------------------ |
| 框架  | [Nuxt 3](https://nuxt.com) (Nitro + Vue 3) |
| ORM   | [Prisma 5](https://www.prisma.io) + SQLite |
| UI    | Tailwind CSS                                |
| 部署  | PM2 + Nginx 反代（也可单进程裸跑）           |
| 推送  | Server-Sent Events (`/api/token-help/stream`) |

---

## 🚀 快速开始

```bash
# 1. 克隆
git clone https://github.com/lessonyun/waimai-team.git
cd waimai-team

# 2. 安装依赖（用 pnpm，npm/yarn 也行）
pnpm install

# 3. 环境变量
cp .env.example .env
# 视情况编辑 DATABASE_URL / ADMIN_PASSWORD

# 4. 初始化数据库（建表 + 种子活动 + 默认管理员）
pnpm db:push
pnpm db:seed

# 5. 起服
pnpm dev
# 用户端：http://localhost:3000/kl
# 后台：  http://localhost:3000/admin   默认 admin / 见 .env.example
```

> ⚠️ **第一件事：登录后台改密码**。`prisma/seed.ts` 默认密码是 `wdzd@2026`，**生产环境务必改掉**。

---

## 📁 目录结构

```
waimai-team/
├── app.vue                 # 根入口
├── pages/
│   ├── index.vue           # / → 跳转 /kl
│   ├── kl.vue              # 用户端主页面
│   └── admin.vue           # 后台单页应用
├── components/             # 弹窗 / TokenRow 等 UI 组件
├── composables/            # useSettings 等
├── server/
│   ├── api/
│   │   ├── token-help/     # 用户端公开 API（添加 / 列表 / 使用 / SSE）
│   │   └── admin/          # 后台 API（登录 / 活动 / 口令 / 设置 / 统计）
│   └── utils/              # prisma / session / admin / token-parser / settings
├── prisma/
│   ├── schema.prisma       # 数据模型
│   ├── seed.ts             # 开发种子（活动 + 管理员 + 默认设置）
│   └── seed-prod.cjs       # 生产种子脚本
├── deploy/
│   └── wdzd.52xnz.cn.nginx.conf  # 部署示例（Nginx 反代）
├── ecosystem.config.cjs    # PM2 配置示例
├── nuxt.config.ts
├── tailwind.config.ts
└── package.json
```

---

## 📡 API 速查

> 所有用户端响应都包一层 `{ code, data, message }`，`code === 0` 为成功。

### 用户端（`/api/token-help/*`，无需鉴权）

| Method | Path                          | 作用                              |
| ------ | ----------------------------- | --------------------------------- |
| GET    | `/activities`                 | 拉取所有启用的活动 Tab            |
| GET    | `/entries`                    | 拉取首页入口按钮                  |
| GET    | `/promos?activityKey=...`     | 拉取活动下的"官方大额券"           |
| GET    | `/list?activityKey=...&label=`| 口令列表（带标签筛选）            |
| GET    | `/me?activityKey=...`         | 当前 session 的剩余额度 / 历史    |
| POST   | `/add`                        | 提交口令 (body: `{activityKey, rawContent, tokenLabel?, useLimit?}`) |
| POST   | `/use`                        | 使用口令 (body: `{tokenId}`)，返回跳转 URL |
| POST   | `/use/revert`                 | 误点撤回（短时窗内）                |
| POST   | `/promo-click`                | 上报"官方券"点击量                |
| GET    | `/share?tokenId=...`          | 生成分享卡片元数据                 |
| GET    | `/settings`                   | 拉取公开 KV 配置（主题、关于、群二维码…） |
| GET    | `/stream?activityKey=...`     | **SSE** 长连接，列表实时刷新     |

### 后台（`/api/admin/*`，需登录 cookie `wmt_admin`）

```
auth/      login | logout | me | changePassword
activities GET / PATCH:id
entries    GET / POST / PATCH:id / DELETE:id
promos     GET / POST / PATCH:id / DELETE:id
tokens     GET / PATCH:id / DELETE:id
settings   GET / batch.POST
stats      GET
```

---

## 🗄 数据模型（核心）

```
Activity ──┬── TokenItem      （用户提交的口令）
           ├── Promo          （官方置顶券）
           └── Contribution   （贡献记录 + 剩余额度）

Entry              首页入口按钮
SystemSetting      KV 配置（主题/关于/群码…）
AdminUser / AdminSession / AuditLog
RateLimit          按 IP+活动+小时桶 限流
```

完整字段见 `prisma/schema.prisma`。

---

## 🚢 生产部署

下面是参考方案。你也可以直接用 Docker / Vercel / Cloudflare Pages（注意 SQLite 在 Serverless 下需换成 Postgres / Turso）。

```bash
# 1. 拉代码 + 安装
git clone https://github.com/lessonyun/waimai-team.git /www/wwwroot/waimai-team
cd /www/wwwroot/waimai-team
pnpm install --prod=false

# 2. 配置 .env（注意 DATABASE_URL 指向持久化目录）
cat > .env <<EOF
DATABASE_URL="file:/www/wwwroot/waimai-team/data/prod.db"
ADMIN_USERNAME=admin
ADMIN_PASSWORD=请换成强密码
EOF

# 3. 初始化 + 构建
mkdir -p data
pnpm db:push
pnpm db:seed
pnpm build

# 4. PM2 起服（参考 ecosystem.config.cjs，端口 3218）
pm2 start ecosystem.config.cjs
pm2 save

# 5. Nginx 反代（参考 deploy/wdzd.52xnz.cn.nginx.conf）
#    把 server_name 改成你自己的域名，建议加 SSL
```

> 💾 **数据库备份**：SQLite 文件就是 `prod.db`，定时 `cp` 或加 `litestream` 即可。

---

## 🎨 二开常见动作

- **改主题色 / 站名**：登录 `/admin` → 系统设置 → `theme.primary` / `site.name`，或直接在 `prisma/seed.ts` 的 `DEFAULT_SETTINGS` 里改默认值。
- **加新平台**：在后台 → 活动 → 新建，填好 `activityKey` / `platform` / 跳转 URL；或在 `prisma/seed.ts` 加一项再 reseed。
- **换识别规则**：`server/utils/token-parser.ts` 是单文件正则解析器，加平台直接补一段即可。
- **改 CPS 链接**：登录 `/admin` → Entries（首页按钮）；或改 `nuxt.config.ts` 里的 `runtimeConfig.public.cpsJumpUrls`。
- **接 Postgres / MySQL**：改 `prisma/schema.prisma` 的 `datasource` 为 `postgresql` / `mysql`，重新 `prisma migrate dev`。
- **关掉某个平台**：后台 → 活动 → enabled 切 off，立刻生效（前端 SSR 重渲染）。

---

## 🤝 贡献 / 二次开发

代码 MIT 协议，**欢迎 fork、魔改、商用**。

- Issue / PR 都欢迎
- 如果你做出了有意思的变体，提个 PR 把链接挂到 README 底部

---

## 📜 License

[MIT](./LICENSE) © 2026 lessonyun

---

## ⚠️ 免责声明

本项目仅作为 **拼团口令互助** 的技术演示，所有平台优惠均来源于平台官方公开活动，本项目不参与、不存储、不代购任何交易。  
口令的合法性、有效性由提交者自行负责；二次部署者需自行处理 ICP 备案、内容审核、用户协议等合规事项。
