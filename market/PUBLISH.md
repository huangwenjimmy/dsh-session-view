# 发布到 DSH 插件市场（dsh-market）

市场不是「上传」而是**收录**：插件代码放在公开 GitHub 仓库，市场目录里加一行 YAML。列表地址是 `https://awesome-dsh-plugin.com/plugins.json`，收录入口是 `github.com/awesome-dsh-plugin/awesome-dsh-plugin` 的 PR（官方 `contributing.md`）。

本目录已准备好的东西：`data-plugins-entry.yml`（要提交的那个文件）、`PR.md`（PR 标题/正文/自查清单）。

> ⚠️ 发布前确认一件事：**把源码推送到公开仓库等于对外公开**。若本插件源自内部项目，请先取得相应授权，再执行下面的推送与 PR。

## 0. 当前状态

| 项 | 状态 |
|---|---|
| 包可发布元数据 | ✅ 已去掉 `private`，补 `keywords`、`files`（含 `assets`） |
| `dsh.bundle.patch` / `dsh.client` | ✅ 已声明，本地实测可安装并激活 |
| `engines.dsh` | ✅ `^0.3.0-rc.2`（与实测运行版本一致） |
| 市场卡片图标 | ✅ `assets/icon-180.png`（180×180 PNG，GitHub 托管用） |
| 目录条目 YAML | ✅ `market/data-plugins-entry.yml`（待填 owner/repo） |
| PR 文案 | ✅ `market/PR.md` |
| 公开 GitHub 仓库 | ✅ `huangwenjimmy/dsh-session-view`（公开，单提交 `5170e19e`，本地与远端同一个对象） |
| GitHub 凭据 | ✅ 经 Git Credential Manager 浏览器登录；本机 `github.com:443` 不稳定，发布走 REST API |
| 目录 PR | ✅ [awesome-dsh-plugin#23363](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/23363)（open，1 个文件 +7 行；CI `check` 仍在排队） |
| npm 账号 | ❌ `npm whoami` → `ENEEDAUTH`（可选路径，非必需） |

网络实测：`registry.npmjs.org`、`github.com`、`api.github.com`、`awesome-dsh-plugin.com` 均 200；`raw.githubusercontent.com` 被重置（只影响本机读图，不影响市场页面）。

## 1. 只发布「源码安装」版本（推荐，最小步骤）

市场条目里 `install` 字段对源码仓库会生成 `dsh plugin --profile web add github:<owner>/<repo>`，所以**不需要发 npm**。

```sh
# ① 建空仓库 <owner>/dsh-session-view（公开），然后在插件目录初始化并推送
cd dsh-session-view
git init -b main
git add .
git commit -m "feat: session view plugin (search, management, conversation-following titles)"
git remote add origin https://github.com/<owner>/dsh-session-view.git
git push -u origin main
```

推送前建议先 `git status` 确认没有把 `node_modules/`、`test/` 之外的临时产物带进去（本目录没有 `node_modules`）。

```sh
# ② 生成投稿文件（不要手改模板，四个字段必须与文件名同源）
node market/prepare-submission.mjs <owner> dsh-session-view
#   → market/out/<owner>__dsh-session-view.yml   要提交的条目（字段已校验）
#   → market/out/PR.md                           PR 标题与正文
#
# ③ fork github.com/awesome-dsh-plugin/awesome-dsh-plugin →
#    把 market/out/<owner>__dsh-session-view.yml 放到 data/plugins/ → 开 PR
#    （文件名必须等于 url 推导的 slug，否则 CI 直接红叉）
```

本地自查（等价于 CI 的条目校验，可选）：

```sh
git clone https://github.com/awesome-dsh-plugin/awesome-dsh-plugin.git
cd awesome-dsh-plugin
# 放入你的 data/plugins/<owner>__<repo>.yml
npm ci && node scripts/generate-readme.mjs   # 非零退出即说明文件名/url/分类有问题
```

## 2. 同时发 npm（可选）

`dsh plugin add` 也能直接吃 npm 包，且市场会显示下载量。`package.json` 里的名字就是将来 npm 上的名字，需要先确认可用：

- `dsh-session-view` 在 npm 上**已被占用**（registry 返回 200）；
- `dsh-session-viewer`、`dsh-market-session-view` 可用（返回 404）；
- 更规范的做法是用带 scope 的名字：`@<owner>/dsh-session-view`（与 GitHub owner 对齐）。

改名的连带影响：本机 profile 里该 bundle 的行名会变，需要重装一次：

```
plugin_manager remove_bundle  target=dsh-session-view
plugin_manager install_bundle target=<本目录绝对路径>
```

然后：

```sh
npm login                       # 需要 npm 账号 / token
npm publish --access public     # scope 包首次发布必须带 --access public
```

发布到 npm 后，条目里的 `install` 会自动变成 npm spec，无需改 YAML（市场会用 `npm` 字段识别）。

## 3. 收录之后

1. 市场 → Discover 搜索 `dsh-session-view`，确认分类 `session`、中英描述、图标正常。
2. 一键安装后再开一次会话，确认侧边栏出现「会话视图」入口（安装与收录是两件事，收录不等于本机生效）。
3. `awesome-dsh-plugin` 的维护者会自动补 `capabilities`、`stars`、`downloads` 等字段，无需自己填。

## 4. 如果只想「内部分发」

市场目录是公网的，内网场景可改用市场自带的**自定义索引**能力（`dshmarket` 支持 `policy.json` 配置 `catalogs`、以及本地目录源 `plugins.json`）：

```json
// %ProgramData%\dsh-market\policy.json 或 <DSH_HOME>\dsh-market\policy.json
{ "catalogs": [{ "id": "corp", "url": "http://<内部静态服务>/plugins.json" }] }
```

这样内网同事的市场里会多一个「corp」来源，插件不必公开。需要的话我可以按公网 `plugins.json` 的字段结构生成一份内网目录。
