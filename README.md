# 有迹 · Daytrace (v2)

一个轻松、明快、Markdown 优先的个人知识与生活博客，围绕 **技术实践 · 生活经验 · 随想认知** 三类内容，兼顾公开分享与个人私密阅读。

- **视觉风格**：Sunny Pop（轻盈贴纸）× 01+02 融合排版
- **技术栈**：Next.js (App Router) · TypeScript · Tailwind CSS · shadcn/ui (Radix) · Unified Markdown
- **三端适配**：一套代码精细编排 Desktop (1280px) / iPad (820px) / iPhone (390px)

## 核心文档

- [产品需求 PRD](docs/PRD.md)
- [视觉与 shadcn 组件规范 DESIGN](docs/DESIGN.md)
- [M1–M4 排期 PLAN](docs/PLAN.md)
- [内容写作与协议 CONTENT-GUIDE](docs/CONTENT-GUIDE.md)
- [协作入口 AGENTS.md](AGENTS.md)

> 历史 v1 代码与旧文档完整归档于 Git 分支 `archive/v1-legacy`。

## 主人私密空间

在本地 `.env.local` 或生产环境中配置 `OWNER_PASSPHRASE_HASH` 与 `SESSION_SECRET`。口令哈希格式为 `scrypt:<16 字节十六进制盐>:<64 字节十六进制派生值>`，派生使用 Node.js `scryptSync` 的默认参数。会话密钥应从至少 32 个随机字节生成。生产环境通过 HTTPS 使用 `/owner`。

### 生成口令哈希与会话密钥

在 Bash 中运行以下命令。口令通过标准输入交给 Node.js，不会出现在命令历史或进程参数中。把两行输出分别设为 `OWNER_PASSPHRASE_HASH` 和 `SESSION_SECRET`。

```bash
read -r -s -p '主人口令: ' daytrace_passphrase
printf '\n'
printf '%s' "$daytrace_passphrase" | node -e 'const { randomBytes, scryptSync } = require("node:crypto"); const passphrase = require("node:fs").readFileSync(0, "utf8"); if (!passphrase) process.exit(1); const salt = randomBytes(16); console.log(["scrypt", salt.toString("hex"), scryptSync(passphrase, salt, 64).toString("hex")].join(":"));'
unset daytrace_passphrase
node -e 'console.log(require("node:crypto").randomBytes(32).toString("hex"))'
```

## 本地运行与内容校验

仓库的 `.nvmrc` 和 Docker 镜像固定 Node.js 24.18.0，包管理器使用 pnpm 11.23.0。

```bash
nvm use
pnpm install --frozen-lockfile
pnpm content:validate
pnpm dev
```

打开 [localhost:3000](http://localhost:3000)。默认读取 `content/fixtures`。要校验自己的内容，把 `CONTENT_ROOT` 指向包含文章目录的根目录，例如 `CONTENT_ROOT=./content pnpm content:validate`。命令在发现非法元数据、重复 ID 或图片路径问题时以非零状态退出。

## 部署

### Docker 单容器

构建阶段在排除本地凭据和真实内容的上下文中启用 Next.js standalone。镜像只带合成样本，应用以非 root 用户运行。

```bash
docker build -t daytrace:local .
docker run --rm -p 127.0.0.1:3000:3000 daytrace:local
```

Docker Hub 不可达时，可改用 Docker Official Images 的 ECR Public 镜像源。

```bash
docker build --build-arg NODE_IMAGE=public.ecr.aws/docker/library/node:24.18.0-bookworm-slim -t daytrace:local .
```

生产环境准备一个宿主机目录，内含 `public/` 和 `private/`，容器用户须有读取权限。只读挂载整个目录会覆盖镜像里的演示样本。将正式域名和主人凭据写入权限受限的运行时环境文件，示例中的两个路径变量需指向实际绝对路径。

```bash
docker run -d --name daytrace --restart unless-stopped \
  -p 127.0.0.1:3000:3000 \
  --env-file "$DAYTRACE_ENV_FILE" \
  --env CONTENT_ROOT=/app/content \
  --mount "type=bind,src=$DAYTRACE_CONTENT_DIR,dst=/app/content,readonly" \
  daytrace:local
```

`DAYTRACE_ENV_FILE` 应包含 `NEXT_PUBLIC_SITE_URL=https://你的正式域名` 及私密空间所需的两个凭据。通过 HTTPS 反向代理访问容器，保留外部 `Host` 与 `X-Forwarded-Proto`，使登录的同源校验和 Secure Cookie 正常工作。[Docker 只读绑定挂载](https://docs.docker.com/engine/storage/bind-mounts/)

### Vercel 公开站点

1. 导入仓库，使用 Next.js 预设和 Node.js 24.x。设置 `ENABLE_EXPERIMENTAL_COREPACK=1`，由 `packageManager` 固定 pnpm 版本。[Node.js 版本](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions) · [Corepack 配置](https://vercel.com/docs/builds/configure-a-build#corepack)
2. 设置 `NEXT_PUBLIC_SITE_URL`。演示环境可沿用 `./content/fixtures`，正式公开站点将 `CONTENT_ROOT` 设为 `./content/public`，并只提交审核通过的公开文章及其附件。文件追踪会随服务端函数打包这些内容。
3. Vercel 的函数文件系统是只读的。需要在运行期挂载私密内容时用上面的 Docker 方案，Vercel 公开站点可留空主人凭据。[Vercel 函数文件系统](https://vercel.com/docs/functions/runtimes) · [Next.js 文件追踪](https://vercel.com/kb/guide/how-can-i-use-files-in-serverless-functions)

### 三端冒烟

在待测站点启动后运行。脚本覆盖 390、820、1280 px 及断点附近的 Chromium 视口，并检查分类筛选、键盘搜索、手机菜单、分享端点和匿名私密检索。

```bash
pnpm exec playwright install chromium
SMOKE_BASE_URL=http://localhost:3000 pnpm smoke:responsive
```

本机已有 Chrome 时可设置 `SMOKE_CHROME_CHANNEL=chrome`。真实 iPhone Safari 仍需按上线流程实测。

## 备份和恢复演练

备份时保留内容根目录的完整结构，包括同目录的 Markdown 与附件。归档包含私密文章，应保存在受限位置，异地副本应加密。会话密钥与其他部署凭据单独保存在密钥管理系统。

```bash
umask 077
mkdir -p "$DAYTRACE_BACKUP_DIR"
daytrace_archive="$DAYTRACE_BACKUP_DIR/daytrace-content-$(date -u +%Y%m%dT%H%M%SZ).tar.gz"
tar -C "$DAYTRACE_CONTENT_DIR" -czf "$daytrace_archive" .

daytrace_restore_dir=$(mktemp -d "${TMPDIR:-/tmp}/daytrace-restore.XXXXXXXX")
tar -xzf "$daytrace_archive" -C "$daytrace_restore_dir"
CONTENT_ROOT="$daytrace_restore_dir" pnpm content:validate
```

用独立端口和恢复目录启动容器，核对公开文章、附件和主人私密阅读，再将生产容器切换到已验证的只读挂载。保留旧目录直到确认恢复成功。
