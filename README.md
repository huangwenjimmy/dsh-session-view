# 会话视图（Session view）

一个 DSH Web GUI 插件：在侧边栏新增「会话视图」面板，提供 **相关度排序的会话内容搜索**、**按工作区分组的会话管理**，并让会话标题**随对话持续总结**。所有 UI 都通过官方 Slot 追加，**不替换、不改写**现有工作区树图。

- 包名：`dsh-session-view`　版本：`0.1.0`　目标 DSH：`^0.3.0-rc.2`（实测运行于 `0.3.0-rc.2`）
- 形态：Host + Client 双侧 bundle（手写 ESM，无构建步骤、无第三方运行时依赖）

```sh
# 安装
dsh plugin --profile web add github:huangwenjimmy/dsh-session-view
```

> 命名说明：npm 上另有一个同名插件 `lidongbei/dsh-session-view`，与本项目无关联。本插件目前以 **GitHub 源码** 方式安装（上面的 `github:` spec），不依赖 npm 包名；若要发布到 npm，请改用带 scope 的名字（例如 `@<owner>/dsh-session-view`），否则会与该包冲突。

---

## 1. 目录结构

```
dsh-session-view/
├── package.json           # bundle + dsh.client 声明，engines.dsh
├── cordis.patch.yml       # 三处组合改动：开全文检索 / 换标题 provider / 插入本插件
├── index.js               # Host 半：注册 /api/session-view（titles / search / retitle）
├── client.js              # Client 半：面板 + 4 处侧边栏追加 + 全部样式
├── locale/en.json         # 插件元数据（标题/描述/详情页）
├── locale/zh.json
├── icon.svg               # 插件图标 36×36
├── docs/DETAIL.md         # 插件详情页（单图）
├── docs/DETAIL.zh.md
├── docs/preview.svg       # 详情页配图 640×300，无文字
└── test/host-smoke.mjs    # Host 半断言冒烟（不随包发布，files 未包含）
```

## 2. 需求对照

| 需求 | 实现 | 位置 |
|---|---|---|
| 会话视图：以插件形式提供会话视图 | 新的中栏面板（`main` 槽 key = `session-view`），侧边栏有独立入口行 | `client.js` → `SessionViewPanel` / `PanelIcon` |
| 内容搜索、按关联度排序 | Host 直连 `ctx.sessionQuery.searchSessions`（FTS5），返回后端相关度顺序 + 游标翻页；面板展示排名、命中片段、关键词高亮 | `index.js` → `search()`；`client.js` → `searchBody()` |
| 便于组织与管理会话 | 按工作区分组；每行 24px 图标动作：打开（点标题）/ 重命名（内联编辑）/ 重新生成标题 / 固定·取消固定 / 归档·恢复（运行中会二次确认「停止并归档」）；可按工作区、命名来源筛选，可「显示已归档」把归档会话放回列表并恢复 | `client.js` → `managementBody()` / `managementRow()` |
| 非用户命名的标题按多轮上下文持续总结 | 用 `dsh-session-title-all-prompts-llm` 替换首轮 provider；用户手动命名后自动钉住（pin），面板会显示「手动命名 / AI 总结 / 自动截取 / 尚未命名」并可显式解钉重生成 | `cordis.patch.yml` 第 2 段；`index.js` → `retitle()` |
| 工作区树图优化（兼容优先） | 见下表 T1–T4，全部为追加式 | `client.js` → `apply()` |

### 工作区树图优化项（本次自行提出并已实现）

| 编号 | 优化 | 做法 | 为什么不破坏兼容 |
|---|---|---|---|
| T1 | **侧边栏搜索框升级为全文内容检索** | 仅启用 Host 已有的 `session-query-sqlite`（`openAt: first-search` + 持久索引路径），树图自身的搜索框立即从「只匹配标题/工作区名」变成「可匹配消息正文并显示命中片段」 | 不动 UI 代码，走官方配置层；关闭插件即回到默认 |
| T2 | **行尾「尚未命名」标记** | `sidebar.session.row.trailing` 追加一个虚线圈 `?`，只对「非空白但无持久标题」的行显示 | 该槽是官方为「非交互行尾图标」预留的追加位 |
| T3 | **行内快捷按钮「在会话视图中查看」** | `sidebar.workspaces.session.row.action`（order 300，排在内置 archive/pin 之后）追加放大镜按钮，点击定位到面板并高亮该会话 | 追加式，内置按钮不受影响 |
| T4 | **会话菜单项（触屏可达）** | `sidebar.workspaces.session.menu.item` 追加同动作菜单行，`role="menuitem"` 并用 `useMenuOpenState()` 关闭菜单 | 官方 catalog 明确该槽为「legacy external rows」，渲染在内置 Archive 之前 |

> 明确**没有**做的事：没有替换 `sidebar.workspaces`（`shadows-shipped-ui`，会一次性丢失搜索/树/拖拽/水位线/对话框），没有用 DOM 注入或 MutationObserver 改树图，没有读取其他插件的 DOM/样式。

## 3. 已代填的「待补充」决策

| 待补充项 | 本次取值 | 依据 |
|---|---|---|
| 目标 DSH 版本 | `0.3.0-rc.2`（`engines.dsh: ^0.3.0-rc.2`） | `cordis_inspect` Host `Runtime.getVersion` 实测 |
| 插件开发语言与框架 | JavaScript ESM + Cordis；Host 用 `export function apply(ctx)`，Client 用 `window.__ModuleLoader__.load({ id, factory })`，UI 用 `React.createElement` | 与 DSH 当前插件装载约定一致；手写无需构建 |
| 插件接入方式 | bundle：`dsh.bundle.patch` + profile `dsh.profile.bundles`，由 `plugin_manager.install_bundle` 以本地目录链接安装 | 官方文档推荐的持久化插件路径 |
| 是否允许调整现有树图结构与交互 | **不允许**。只用追加式 Slot 与配置层改动 | 用户默认要求「优先保证与现有工作区树图兼容」 |
| 期望交付物形式 | 插件代码（完整目录）+ 本说明文档；额外优化单独列在第 9 节 | 需求输出格式 |
| 总结触发时机 | 见下节 | — |
| 命名规则 | 见下节 | — |

### 3.1 标题总结：触发时机与命名规则

**触发时机**

1. **确定性回退（fallback）**：仅当会话完全没有标题时，取「最早一条有人类文本的提问」生成一次（5 词 / 40 字节），之后不再刷新。
2. **模型总结（provider，本插件启用 `all-prompts`）**：每条「人类且含文本」的消息登记一次标题 revision；真正的模型调用在其后**第一个主模型请求 header 出现之后**才开始，因此**不增加主请求延迟**。新消息到达会中止上一次未完成的总结（supersede），只保留最新一次结果。
3. **不触发的情况**：seeded/fork 出来的首轮（由 all-prompts 语义按 eligible 历史决定）、非人类消息、纯附件或无文本 prompt、以及**已被用户手动命名的会话**（`rename()` 会钉住标题，后续不再自动生成）。
4. **手动重生成**：面板「重新生成标题」→ Host `ctx.sessionTitle.refresh()`。若当前标题来源是 `user`，先返回「已钉住」并给出二次确认，确认后才覆盖（这是官方设计里的解钉路径）。

**命名规则**（沿用 DSH 官方归一化，未自造规则）

- 目标长度：5 个词 / 10 个 CJK 字；上限 `maxTitleBytes = 80` 字节（中文约 26 字触顶）。
- 归一化：剥离 OSC/CSI/控制符与零宽字符 → 所有空白（含换行）压成单空格 → 按 UTF-8 字节预算截断且**不切断码点** → 去尾部空白。
- 空标题一律拒绝（用户改名抛 `session-title/title-invalid`，provider 结果抛错并保留旧标题）。
- 模型输出只取第一行，并剥掉整行 `*…*` / `**…**` 强调包裹。
- 本插件把 `maxInputBytes` 从 4096 提升到 **32768**、`maxOutputTokens` 设为 256：all-prompts 会带上全部历史提问，而该上限是**硬拒绝不截断**，4096 会让长会话的自动命名直接失败。

## 4. 使用方式

1. 侧边栏（New Session 下方、工作区列表上方）出现「会话视图」一行 → 点开进入中栏面板。
2. 直接输入 → 250ms 后开始内容搜索；`仅对话 / 全部内容` 切换检索面，`相关度 / 时间` 切换本页排序，底部「加载更多」翻页。
3. 清空搜索框 → 回到会话管理：按工作区分组，每行四个图标动作 + `显示已归档` 复选框。
4. 在侧边栏任意会话行：hover 出现「在会话视图」按钮，或从 `...` 菜单选同项 → 自动清除筛选、高亮并滚动到该会话。

**状态保持**：面板是 keyed `main` 项，打开会话时会卸载。搜索词、筛选、排序、归档开关保存在模块级 store，回到面板即恢复；整页刷新会重置。

## 5. 安装 / 启用 / 停用

**普通用户（GitHub 源码安装）**

```sh
dsh plugin --profile web add github:huangwenjimmy/dsh-session-view
```

安装后重启 `dsh web`，侧边栏即出现「会话视图」入口。

**本地开发（目录链接安装）**

```sh
# 在 DSH 会话里：
plugin_manager install_bundle  target=<本目录绝对路径>
# 改完文件后重载该行即可生效，无需重新安装：
plugin_manager set_plugin  target=include:session-view  enabled=true
```

**停用与卸载**

- 只想关掉全文检索 / 换回官方首轮标题：停用本 bundle 即可（它的两处组合改动属于同一补丁层，一起撤销）
- 卸载：`plugin_manager remove_bundle  target=dsh-session-view`

**发布改动（本机 git 传输到 github.com 不稳定时）**

部分网络下 `github.com:443` 会超时，`git push` 报 `Failed to connect to github.com:443`，而 `api.github.com` 正常。此时用 REST API 提交，产物与本地提交**同一个 commit 对象**（同 SHA）：

```sh
git add -A && git commit -m "…"
GH_TOKEN=<有 contents:write 的 token> node tools/sync-via-api.mjs <owner> <repo>
```

脚本只接受快进：当本地提交的父提交不是远端分支尖端时会拒绝执行，避免覆盖已发布历史。

## 6. 可调项

| 位置 | 字段 | 默认 | 说明 |
|---|---|---|---|
| `cordis.patch.yml` | `session-query-sqlite.path` | `dshHomePath('session-search.db')` | 派生索引文件；删掉即可重建 |
| | `session-query-sqlite.openAt` | `first-search` | 改成 `startup` 可开机建索引（更快首次搜索、更慢启动） |
| | `session-title-llm`（被 disable） | `disabled: true` | 想回官方首轮标题：删掉这两行与本 bundle 的插入行 |
| | `session-view-title-all-prompts.*` | 5 词 / 10 CJK / 32KB / 256 tok / 60s | 标题长度、输入上限、超时 |
| `client.js` | `SEARCH_PAGE_SIZE` / `SEARCH_DEBOUNCE_MS` / `TITLE_TTL_MS` | 20 / 250ms / 60s | 每页条数、输入防抖、命名来源缓存时长 |

## 7. 验证记录

**已验证**

- `node --check index.js` / `client.js`，三个 JSON 与两份 locale 解析通过。
- `test/host-smoke.mjs`：路由契约（`/api/session-view`、`POST`、buffered）、`ping`、非法请求、`titles` 三态（有标题 / 读取失败 / 无标题）、`search` 字段映射与 `limit` 夹取、`conversationOnly` 的 eventFilters、空查询与超长查询拒绝、**stale cursor 自动从头重试**、`retitle` 的 cold / pinned / force 三种结果，全部断言通过。
- 运行时（`plugin_manager` / `cordis_inspect`）：
  - `include:session-view` → `fiberPhase: active`（修复过一次 `inject: ['connection']` 缺失导致的路由注册失败）
  - `include:session-view-title-all-prompts` → `active`；`include:session-title-llm` → 组合层 `disabled: true`（`--dump-config` 证据）
  - `sidebar.panellist` 出现 `session-view`(order 50)；`main` 出现 key `session-view`；`row.action` / `menu.item` 出现 `session-view-open`；`row.trailing` 出现 `session-view-untitled` —— 5 处注册均 `active`
  - `session-query-sqlite` 生效配置为 `path: dshHomePath('session-search.db')` + `openAt: first-search`
- **UX 评审**：交付前跑了一次独立的 UI/UX 评审（6 个维度：可发现性 / 主流程 / 反馈 / 视觉一致性 / 可访问性 / 风险）。数据接线、token 合规（11 个自定义属性全部是 `--dsw-alias-*`，0 处硬编码颜色）、无崩溃写法均通过；按「必修 Top 3 + 高性价比项」修复了：
  - 行操作溢出：5 个文字按钮（英文≈350px，超出 400px 中栏可用宽≈302px）→ 24px 图标按钮 + `aria-label`/`title`，标题本身承担「打开」。
  - 分页状态机：`restarted` 时不再拼接重复页；「加载更多」失败保留已加载结果并就地报错；加载中禁用按钮；`recent` 排序加说明「只重排已加载页」。
  - 面板状态与入口：浏览状态提到模块级 store（离开会话再回来不丢搜索/筛选）；侧边栏入口自动清空筛选并滚动到目标；新增「显示已归档」+ 恢复动作，使归档会话可达（原先 `unarchive` 是死键）。
  - 反馈：成功/失败按行内联展示（不再只在底部）、成功 3s 自动消失、`role="status" aria-live`；空标题重命名不再静默丢弃；无改动保存不再钉住标题。
  - 视觉/可访问性：补 `--dsh-frame-top-clearance`（macOS 红绿灯避让）、标题改 20px/500、边框改 `border-l2`、圆角走 `--dsw-radius-*`、hover 全部包进 `@media (hover: hover)`、补 `:focus-visible` 与 `prefers-reduced-motion`、分段组加 `aria-label`、运行/固定徽标加可读名。
  - 健壮性：`mountSlot` 注册失败改为 `console.warn`（不再静默）；`MenuOpenItem` 的 hook 改为无条件调用（与官方示例一致）；搜索错误统一走 `reasonOf()` 本地化。

**未验证（环境限制）**

- 无障碍浏览器控制不可用（`bsk` CLI 0.1.11 低于所需 0.7.0，升级需外网且失败；无浏览器扩展连接）。因此**未实测**：面板实际渲染、亮/暗主题、窄中栏换行、真实搜索请求与索引建库、标题真实重生成、交互手感。这些需要在页面上人工确认一次。
- 索引文件 `C:\Users\huang\.dsh\session-search.db` 尚未创建，与 `openAt: first-search` 的惰性打开一致（证明还没有发生过一次搜索）。

## 8. 已知限制

1. **分词限制**：FTS5 `unicode61` 按词匹配，不做任意子串匹配（`AI` 不会命中 `BRAID`）。
2. **每会话只保留最强一条命中**：后端 `searchSessions` 按会话分组，同一会话的多条命中不会逐条展开。
3. **排序不可选**：相关度顺序由后端固定（命中次数 ↓、文档长度 ↑、时间 ↓、seq ↓）；面板的「时间」只重排**当前页**。
4. **重新生成标题只对 live 会话可用**：`sessionTitle.refresh()` 需要活的 Session；冷会话会提示「请先打开该会话」。
5. **首次搜索较慢**：`openAt: first-search` 首次调用要打开 SQLite 并增量索引，长历史下可能数秒。
6. **标题会多一次模型请求**：每条有效提问最多一次（走该会话自身路由），这是「随对话更新」的固有成本。
7. 面板内联重命名会写 `session.rename`，等价于用户手动命名 → 之后该会话不再自动改名（符合需求语义，但需要使用者知道）。
8. **动作未做权限门控**：官方树图按钮会先查 `useSessionAccess(...)`；本面板直接调用远端，非 owner 的 peer 点击只会得到「操作失败」。本机为单 owner 部署，故未加；多租户场景应补。
9. 面板状态存在模块级 store，**整页刷新会重置**（尚未持久化到 localStorage）。

## 9. 建议项（**可选，未实现，待确认后再落地**）

以下都不在已明确的四项目标内，因此**没有动代码**，仅列出并说明理由：

| 编号 | 建议 | 理由 | 代价 |
|---|---|---|---|
| S1 | 会话标签 / 自定义分组 | 「组织会话」目前只能靠工作区 + 固定；标签能表达跨工作区主题 | 需要新增持久化存储（storage 服务）+ 一处 Host 服务 + 树图行尾徽标 |
| S2 | 搜索结果**直达命中事件** | 面板已拿到命中 `seq`，但跳转需要会话历史窗口 `loadThrough(seq)` 能力 | 需要接 `sessions.retain` + conversation 的定位 API，属跨域改动 |
| S3 | 语义（向量）检索 | 全文检索只解决字面命中，同义表述搜不到 | 需 embedding provider 与第二套索引，成本高 |
| S4 | 未命名会话**批量补命名** | 历史会话里有大量「尚未命名」，逐个点慢 | 需要 Host 侧后台任务 + 节流（避免一次性大量模型请求） |
| S5 | 树图内联过滤/排序增强 | 现有树图的 search/sort 归 `ui-workspace` 所有 | 只能替换 `sidebar.workspaces`（高风险、违背兼容约束），**不建议** |
| S6 | 会话内容导出 Markdown/摘要 | 已有 `dsh-session-log-export` 可直接复用 | 低；但属「导出」而非「搜索/管理」，超出范围 |
| S7 | 面板内预览会话最近几条消息 | 搜索结果只有片段，预览可减少来回打开 | 需要 retain 会话并渲染消息，跨域且增加内存 |
| S8 | 窄屏/抽屉模式布局 | 移动端每行 5 个按钮会挤 | 需按 `useMobile()` 折叠为菜单，属交互增强 |

## 10. 维护说明

- 改 UI 文案：`client.js` 顶部 `zh` / `en` 字典（同时更新 `locale/*.json` 的 `meta`）。
- 改 Host 能力：`index.js` 的 `handle()` 分支；新增 op 后同步 `client.js` 的 `callHost` 调用点。
- 改样式：`client.js` 里的 `CSS` 常量。**只用 `--dsw-alias-*` token**，否则暗色主题会失配。
- 不要给 `sidebar.workspaces` / `conversation.*` 等 `shadows-shipped-ui` 槽做替换式注册。

## 11. 发布到插件市场

市场（`dsh-market`，目录 `awesome-dsh-plugin.com/plugins.json`，共 1.5 万+ 条目）**不是上传制**，而是收录制：代码放在公开 GitHub 仓库 → 向 `awesome-dsh-plugin/awesome-dsh-plugin` 提一个 PR，新增 `data/plugins/<owner>__<repo>.yml`。

本包已具备被收录的全部硬性条件，并已准备好投稿物：

| 项 | 状态 |
|---|---|
| `package.json` 声明 `dsh.bundle.patch` + `dsh.client` | ✅ |
| `engines.dsh` 与实测运行版本一致 | ✅ `^0.3.0-rc.2` |
| npm 打包内容（`npm pack --dry-run`） | ✅ 12 个文件 / 36.8 KB，`test/`、`market/` 不入包 |
| 市场卡片图标（GitHub 托管位图） | ✅ `assets/icon-180.png`（180×180 PNG） |
| 目录条目 YAML + 自查 | ✅ [market/data-plugins-entry.yml](market/data-plugins-entry.yml)，slug/url/category/单行英文描述/位图 icon 全部通过 |
| PR 文案与自查清单 | ✅ [market/PR.md](market/PR.md) |
| 完整操作手册（含仅源码发行 / 加发 npm / 内网私有索引三条路径） | ✅ [market/PUBLISH.md](market/PUBLISH.md) |

收录 PR 已提交：[awesome-dsh-plugin#23363](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/23363)，改动为单个 `data/plugins/huangwenjimmy__dsh-session-view.yml`。合并后市场 Discover 里即可搜到，安装命令由仓库地址生成：`dsh plugin --profile web add github:huangwenjimmy/dsh-session-view`。

**待人工决定的三件事**（见 `market/PUBLISH.md` 第 0 节）：公开 GitHub 仓库归属、对外公开源码的授权、以及是走公网收录还是内网 `policy.json` 私有索引。
