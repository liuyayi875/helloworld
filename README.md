# 我的私密日志（Private Diary）

一个只有自己能登录查看的个人日志站，支持 Markdown 长图文和插图，数据与图片都存放在 Supabase 云端。

- **框架**：Next.js 16（App Router）+ TypeScript + Tailwind CSS 4
- **后端**：Supabase（Auth 登录 + Postgres 数据库 + Storage 私有图片存储）
- **部署**：Vercel（免费 Hobby 套餐即可）

## 功能

- 邮箱 + 密码登录，未登录一律跳转到 `/login`
- 日志时间线列表（按日期倒序），支持关键词搜索和标签筛选
- Markdown 编辑器：标题、日期、心情、标签，实时预览
- 图片上传：点击按钮、粘贴或拖拽图片，自动上传到私有存储桶
- 图片通过 `/api/images?path=...` 代理访问：每次请求都会校验登录并生成临时签名链接，因此日志中的图片链接不会过期，也不会被外人访问
- 查看、编辑、删除日志（删除前会二次确认）
- 数据库开启行级安全（RLS），每个用户只能读写自己的数据

## 目录结构

```
supabase/schema.sql              建表、触发器、索引、RLS、存储桶与存储策略
.env.local.example               环境变量示例
src/proxy.ts                     路由保护（Next.js 16 中 middleware 已改名为 proxy）
src/lib/supabase/client.ts       浏览器端 Supabase 客户端
src/lib/supabase/server.ts       服务端 Supabase 客户端
src/lib/supabase/env.ts          环境变量检查
src/lib/diary.ts                 登录校验、日期/摘要等工具函数
src/types/diary.ts               DiaryEntry 类型
src/app/login/page.tsx           登录页
src/app/auth/callback/route.ts   邮箱确认回调
src/app/page.tsx                 首页（时间线 + 搜索/标签筛选）
src/app/entries/new/page.tsx     新建日志
src/app/entries/[id]/page.tsx    查看日志
src/app/entries/[id]/edit/page.tsx 编辑日志
src/app/api/images/route.ts      私有图片签名代理
src/components/MarkdownEditor.tsx
src/components/MarkdownRenderer.tsx
src/components/SignOutButton.tsx
src/components/DeleteEntryButton.tsx
src/components/SetupNotice.tsx   未配置环境变量时的提示
src/components/PageHeader.tsx
```

## 一、创建 Supabase 项目

1. 打开 https://supabase.com ，注册/登录后点击 **New project**。
2. 填写项目名称，设置数据库密码（请妥善保存），地区建议选择离你最近的（如 Singapore / Tokyo）。
3. 等待项目创建完成。

## 二、执行数据库 SQL

1. 进入项目左侧 **SQL Editor** → **New query**。
2. 把 `supabase/schema.sql` 的全部内容粘贴进去，点击 **Run**。
3. 执行后会创建：
   - `public.entries` 日志表（含 `updated_at` 自动更新触发器和索引）
   - RLS 策略：只有 `auth.uid() = user_id` 的用户能查询/新增/修改/删除
   - 私有存储桶 `diary-images`（`public = false`）
   - 存储策略：只能访问 `diary-images/<自己的用户ID>/...` 下的文件

可以在 **Table Editor** 看到 `entries` 表，在 **Storage** 看到 `diary-images` 存储桶。

## 三、创建登录账号（只给自己用）

1. 进入 **Authentication → Users → Add user → Create new user**。
2. 填写你的邮箱和密码，勾选 **Auto Confirm User**。
3. 建议随后在 **Authentication → Sign In / Providers**（或 Settings）中**关闭公开注册（Allow new users to sign up）**，这样别人无法自行注册。

## 四、配置环境变量

在 **Project Settings → API Keys**（或页面顶部 **Connect** 对话框）找到：

- **Project URL** → 填入 `NEXT_PUBLIC_SUPABASE_URL`
- **Publishable key**（新版，形如 `sb_publishable_...`）或 **anon public key**（旧版）→ 填入 `NEXT_PUBLIC_SUPABASE_ANON_KEY` 或 `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`（二选一即可，两个都填时优先使用前者）

> ⚠️ 不要使用 `service_role` / `secret` key，它会绕过 RLS。

本地开发：

```bash
cp .env.local.example .env.local
# 编辑 .env.local，填入上面两个值
```

## 五、本地运行

需要 Node.js 20 或更高版本。

```bash
npm install
npm run dev
```

打开 http://localhost:3000 ，会跳转到登录页，用第三步创建的账号登录即可。

如果没有配置环境变量，页面会显示“尚未配置 Supabase”的提示，而不会报错崩溃。

常用命令：

```bash
npm run build   # 生产构建
npm run start   # 运行生产构建
npm run lint    # 代码检查
npx tsc --noEmit  # 类型检查
```

## 六、部署到 Vercel

1. 把项目推送到 GitHub（`.env.local` 已被 `.gitignore` 忽略，不会上传）。
2. 打开 https://vercel.com ，用 GitHub 登录，点击 **Add New → Project**，导入该仓库。
3. 在 **Environment Variables** 中添加：
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. 点击 **Deploy**。之后每次推送到 GitHub 都会自动重新部署。
5. 如果之后修改了环境变量，需要在 Vercel 中重新部署（Redeploy）才会生效。

也可以不用 GitHub，直接在项目目录运行 `npx vercel` 通过命令行部署。

## 隐私说明

- 所有页面都需要登录才能访问，并由数据库 RLS 与存储策略在服务端再次校验。
- 页面已设置 `robots: noindex`，避免被搜索引擎收录。
- Supabase 免费套餐对个人日志完全够用；注意免费项目长时间不活跃可能会被暂停，偶尔登录使用即可。
