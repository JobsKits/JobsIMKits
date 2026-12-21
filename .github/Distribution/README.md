# JobsIMKits · 构建与发行

![Jobs出品，必属精品](https://picsum.photos/1500/400)

<!-- jobs-toc:start -->
<!-- jobs-toc:source {"v":2,"token":"[toc]"} -->
<details>
<summary>📚 目录（点击展开 / 收起）</summary>

- [🔥 前言](#%E5%89%8D%E8%A8%80)
- [一、开发包](#matrix)
- [二、构建与验收](#gates)
- [三、发布草稿与故障处理](#draft)
- [四、本地复验](#local)

</details>
<!-- jobs-toc:end -->

---

## 🔥 <span id="前言">前言</span>

> 当前总行数：24（有效行，不计空行、以 # 开头的行和代码围栏行，代码正文计入）

[CI 工作流](../workflows/CI.yml) · [发布工作流](../workflows/Release.yml) · [压缩包清单](./assets.json) · [打包规则](./files.mjs) · [项目说明](../../README.md)

## 一、<span id="matrix">开发包</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

JobsIMKits 独立构建和发布。将该项目根目录作为仓库根即可使用本工作流。无需检出 JobsIM 或其他同级产品。宿主项目内的依赖副本由宿主单独验证，发布新版本不会自动覆盖副本。

压缩包 `JobsIMKits-SDK.tar.gz` 通过[白名单](./files.mjs)和[打包脚本](./package.mjs)选取文件，版本号看标签。下载后先对照同一版本的 `SHA256SUMS` 核验压缩包，解压后查看 `Usage.txt` 和 `代码/项目代码/README.md`。请选择解压后的 `JobsIMKits` 目录接入，`代码/项目代码/jobsim-kits.json` 记录 Web 脚本摘要。完整示例、官网及报告见同一标签下的源码。

包含 Web 单聊和群聊模块，以及 iOS、Android、Flutter、React Native、鸿蒙宿主接入源码。宿主负责登录、身份校验与收发消息。原生编译需要对应平台工具链。

## 二、<span id="gates">构建与验收</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

每次分支推送、拉取请求或手动运行 CI 都会构建并验收这个独立开发包。只有发布流程调用 CI 并显式传入 `release: true` 时，才暂存本次构建的压缩包，保留 3 天。

**JobsIMKits** 从待交付包解压，运行 ArkTS 会话契约测试。在 Chrome 用模拟宿主分别打开单聊和群聊，各加载 100 条消息，再发送和销毁面板。该项覆盖浏览器行为及会话逻辑，未执行各移动系统真机验收。

[验收脚本](./verify.mjs)直接解包并验证。Web 驱动使用[独立锁文件](./package-lock.json)，ArkTS 用 Node.js 执行可移植会话测试。两项均未覆盖移动端真机或生产消息服务。

## 三、<span id="draft">发布草稿与故障处理</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

推送版本标签（如 `v0.1.0` 或 `v0.1.0-rc.1`），或在 Release 工作流中填写已有标签。手动选中的分支或标签须指向同一提交。[发布脚本](./release.mjs)复核标签和提交，复用当前提交的 CI，核验该开发包的名称、数量、可读性和摘要，生成 `SHA256SUMS`。仅草稿任务有写权限。

同名草稿或版本已存在时会停止。上传后还要核对远端附件状态、大小和摘要。中途失败可能留下不完整草稿，重试前请人工核实。工作流不会创建标签、覆盖既有版本或自动公开发布。

## 四、<span id="local">本地复验</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

`发布包/` 保留本机产物，整个目录由 Git 忽略。请在独立、干净的仓库副本根目录执行，准备 [**Node.js**](https://nodejs.org/) 24、Chrome、tar。首次运行需要联网下载依赖。Chrome 位于非常规位置时，可设置 `CHROME_BIN` 指向浏览器程序。

```sh
(
  set -eu
  output="$(mktemp -d)"
  npm ci --prefix .github/Distribution --no-audit --no-fund
  node --test .github/Distribution/package.test.mjs .github/Distribution/release.test.mjs
  node .github/Distribution/package.mjs JobsIMKits "$output"
  node .github/Distribution/verify.mjs JobsIMKits "$output/JobsIMKits-SDK.tar.gz"
  printf '%s\n' "$output"
)
```

<a id="🔚" href="#前言" style="font-size:17px; color:green; font-weight:bold;">我是有底线的➤点我回到首页</a>
