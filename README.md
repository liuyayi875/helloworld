# 我的私密日志（Private Diary）

一个只有自己能打开的个人日志站，支持 Markdown 长图文和插图。应用发布到 **Grok Build** 后为私密可见：平台负责登录，日志与图片保存在托管 Postgres 中。

- **框架**：Next.js 16（App Router）+ TypeScript + Tailwind CSS 4
- **登录**：Grok Build 应用身份（私密应用自带 Grok Bot / Grok Build 登录）
- **存储**：Grok Build 托管 Postgres（`cursor-app.json` 声明 `"database": "postgres"`）
- **部署**：Grok Build Apps（私密发布）

## 功能

- 打开应用后直接进入日志时间线，无需再单独注册邮箱密码
- 日志时间线列表（按日期倒序），支持关键词搜索和标签筛选
- Markdown 编辑器：标题、日期、心情、标签，实时预览
- 图片上传：点击按钮、粘贴或拖拽图片，写入持久化数据库
- 图片通过 `/api/images?id=...` 读取：每次请求都会校验当前登录主人
- 查看、编辑、删除日志（删除前会二次确认）

## 目录结构

```
cursor-app.json                  声明需要托管 Postgres
cursor/identity.ts               Grok Build 应用身份校验
cursor/identity.dev.ts           仅本地开发使用的模拟访客
migrations/001_diary.sql         日志表与图片表
scripts/migrate.mjs              发布时对 DATABASE_URL 执行迁移
src/lib/owner.ts                 读取当前登录主人
src/lib/db.ts                    托管 Postgres / 本地 PGlite
src/lib/entries.ts               日志查询与写入
src/lib/images.ts                图片读写
src/app/page.tsx                 首页（时间线 + 搜索/标签筛选）
src/app/entries/new/page.tsx     新建日志
src/app/entries/[id]/page.tsx    查看日志
src/app/entries/[id]/edit/page.tsx 编辑日志
src/app/api/entries              日志增删改查接口
src/app/api/images               私有图片上传与读取
src/components/MarkdownEditor.tsx
src/components/MarkdownRenderer.tsx
```

## 本地运行

需要 Node.js 20 或更高版本。

```bash
npm install
npm run dev
```

打开 http://localhost:3000 。本地开发会使用 `cursor/identity.dev.ts` 中的模拟主人，数据写在 `.data/pglite`，重启后仍会保留。

常用命令：

```bash
npm run build   # 生产构建；若存在 DATABASE_URL 则执行迁移
npm run start   # 运行生产构建
npm run lint    # 代码检查
npx tsc --noEmit  # 类型检查
```

## 发布到 Grok Build

1. 以**私密**可见性发布本应用，这样只有主人登录 Grok Build 后才能打开。
2. 平台会根据 `cursor-app.json` 自动开通 Postgres，并注入 `DATABASE_URL`。
3. 发布流程会执行 `migrations/*.sql`，无需再手工跑 SQL 或单独创建 Auth 账号。
4. 发布后打开应用地址，使用主人账号登录即可直接看到时间线。

## 隐私说明

- 私密发布后，未登录访客无法打开应用。
- 每条日志和每张图片都按当前登录身份的 `sub` 隔离。
- 页面已设置 `robots: noindex`，避免被搜索引擎收录。
