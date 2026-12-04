<div align="center">

<br/>
<br/>

  <h1 align="center">
    Hui Admin Layui
  </h1>
  <h4 align="center">
    开 箱 即 用 的 中 后 台 前 端 模 板
  </h4>

</div>

<p align="center">
    <a href="https://xianrenqh.github.io/hui-admin-ui-v4/">
        <img src="https://img.shields.io/badge/在线演示-GitHub Pages-2b7fff.svg" alt="在线演示">
    </a>
    <a href="#">
        <img src="https://img.shields.io/badge/Hui Admin Layui-4.0.26-green.svg" alt="Hui Admin Layui Version">
    </a>
    <a href="#">
        <img src="https://img.shields.io/badge/JQuery-2.0+-green.svg" alt="Jquery Version">
    </a>
    <a href="#">
        <img src="https://img.shields.io/badge/Layui-2.13-blue.svg" alt="Layui Version">
    </a>
    <a href="#">
        <img src="https://img.shields.io/badge/License-MIT-green.svg" alt="License">
    </a>
</p>
<br>

<div align="center">
  <img width="92%" style="border-radius:10px;margin-top:20px;margin-bottom:20px;box-shadow: 2px 0 6px gray;" src="admin/images/banner.jpg" />
</div>

## 在线演示

> **演示地址**：[https://xianrenqh.github.io/hui-admin-ui-v4/](https://xianrenqh.github.io/hui-admin-ui-v4/)

纯静态部署，GitHub 仓库每次推送后自动发布最新版本。演示站包含完整功能：动态菜单、多标签页、消息中心、主题定制、暗色模式、动态验证码登录/注册。

## 项目介绍

Hui Admin 是一款开箱即用的中后台前端开发模板，基于原生 layui 构建，无需 Node 编译环境，克隆即用、部署即用。

- 全局 API 为 `window.HuiAdmin`，配置驱动、模块化扩展，上手成本低
- 内置 标签页路由、多级菜单、菜单搜索、消息中心、主题定制 等中后台常用能力
- 提供 动态验证码 登录 / 注册页面，开箱即可搭建完整的应用外壳
- 所有页面与组件均为真实可运行的案例，拿来即改

项目不定时更新，建议 Star、Watch 一份。

## 特性一览

### 框架能力

- [轻量] 无构建流程，静态资源直接运行，部署成本极低（任意静态服务器 / GitHub Pages / Gitee Pages）。
- [配置驱动] `hui.config.yml` 单文件配置 Logo、菜单、主题色、默认页、消息接口等全部外壳行为。
- [兼容] `window.PearAdmin` 作为 `window.HuiAdmin` 的别名保留，存量业务代码平滑过渡。
- [优化] 注销回调支持返回 Promise（异步注销成功后再清理标签缓存），同时兼容旧版 boolean 返回值。
- [新增] `lang` 国际化模块：顶栏一键切换 简体中文 / English，外壳文案、菜单标题、标签页标题、主题面板与登录注册页全部跟随，选择结果写入 `localStorage`。

### 页面路由

- [重构] page.js / tabPage.js 模块，移除 iframe 嵌套，支持标签页生命周期。
- [新增] 可选的标签页 DOM 作用域隔离（`tab.scopeId: true`），配合 `layui.page.$()` / `layui.page.uid()` 解决多标签 id、lay-filter 冲突。
- [新增] `layui.page.resolve()`，用于解析注入页面内的相对地址（Ajax / iframe / 弹窗路径），兼容子路径部署。
- [新增] `layui.page.onVisible()`，把图表 / 裁剪 / 预览等按尺寸初始化的控件推迟到标签真正可见后执行，避免后台标签 0 尺寸初始化错乱。
- [新增] `layui.page.destroyAllExcept()`，配合 `tab.keepState: false` 在切换标签时回收后台页面已登记的生命周期。
- [新增] 5 种菜单打开方式：当前页 / 新标签页 / 新窗口 / 抽屉 / 弹层。

### 交互体验

- [新增] menuSearch.js 模块，全局菜单快捷搜索。
- [新增] messageCenter.js 消息中心：分组列表、未读统计、头像消息流。
- [新增] 夜间模式整体适配，框架级配色跟随主题面板实时切换。
- [新增] 主题面板：6 套主题色 + 菜单/顶栏明暗组合自由切换。
- [新增] 标签页右键菜单与下拉操作支持国际化，语言切换后即时刷新文案。
- [修复] 标签关闭按钮支持键盘操作（Enter / 空格），全屏按钮在 Esc 退出后同步图标与提示。
- [修复] 新窗口打开菜单时附加 `noopener`，避免外部页面通过 `window.opener` 反向操作本页。
- [修复] 折叠侧边栏菜单图标居中、多级子菜单按层级递进缩进。

### 第三方控件（随包内置，可按需删除）

| 控件 | 用途 | 演示页 | 协议 |
| ---- | ---- | ---- | ---- |
| xm-select 1.2.4 | 多选 / 单选 / 树形下拉，内置中英文文案 | 扩展组件 → 多选下拉 | Apache License 2.0 |
| Cropper.js 1.6.2 | 图片裁剪、缩放旋转、实时预览 | 扩展组件 → 图片裁剪 | MIT |
| Viewer.js 1.15.2 | 图片放大预览、内嵌预览与轮播 | 扩展组件 → 图片预览 | MIT |

三者均以 layui 模块形式挂在 `component/hui/module/extends/` 下，页面里用 `layui.use(['xmSelect' | 'cropper' | 'viewer'])` 引入，样式文件在 `component/hui/css/module/`；对应许可证文本保存在同名 `.LICENSE` 文件中。

### 业务组件（extends）

| 组件 | 说明 |
| ---- | ---- |
| popup | 页面弹层封装 |
| toast | 轻提示（主题样式适配） |
| notice | 通知提醒 |
| watermark | 页面水印 |
| count | 数字滚动 |
| echarts / echartsTheme | 图表及主题 |
| nprogress | 顶部加载进度条 |
| yaml | 配置文件解析 |

## 仓库地址

| 平台 | 地址 |
| ---- | ---- |
| Gitee（主仓库） | [https://gitee.com/xianrenqh/hui-admin-ui-v4](https://gitee.com/xianrenqh/hui-admin-ui-v4) |
| GitHub（镜像，自动同步） | [https://github.com/xianrenqh/hui-admin-ui-v4](https://github.com/xianrenqh/hui-admin-ui-v4) |

> 提交到 Gitee 后会同步推送 GitHub，两仓库保持一致。

## 快速开始

```bash
# 从 Gitee 克隆
git clone https://gitee.com/xianrenqh/hui-admin-ui-v4.git

# 或从 GitHub 克隆
git clone https://github.com/xianrenqh/hui-admin-ui-v4.git
```

直接使用静态服务器打开根目录 `index.html` 即可，例如：

```bash
# 方式一：npx serve
npx serve -l 5501 .

# 方式二：VSCode Live Server 插件
```

默认登录页支持动态验证码，开箱即可体验完整流程。

## 配置说明

核心配置集中在 `config/hui.config.yml`：

```yaml
## 网站配置
logo:
  title: "Hui Admin"          ## 网站名称
  image: "admin/images/logo.png"  ## 网站图标

## 菜单配置
menu:
  data: "admin/data/menu.json"    ## 菜单数据（支持静态 JSON / 后端接口）
  accordion: true                 ## 菜单手风琴

## 视图内容配置
tab:
  enable: true                    ## 多选项卡
  keepState: true                 ## 保持视图状态
  session: true                   ## 标签页记忆（刷新后恢复）
  scopeId: false                  ## DOM 隔离（开启后业务页需用 layui.page.$ 取节点）
  index:
    href: "view/analysis/index.html"  ## 首页地址
    title: "首页"                  ## 首页标签标题
    titleEn: "Home"               ## 首页标签英文标题（国际化使用）

## 其他配置
other:
  language: "zh-CN"               ## 默认语言：zh-CN / en-US（用户切换后以 localStorage 为准）

## 主题配置
theme:
  defaultColor: "2"               ## 默认主题色
  defaultMenu: "dark-theme"       ## 菜单主题：黑 / 白
  dark: false                     ## 默认夜间模式
```

菜单数据 `admin/data/menu.json` 的每一项可加 `titleEn`，国际化切换时菜单与标签页标题会自动跟随：

```json
{ "id": "10", "title": "分析页", "titleEn": "Analysis", "type": 1, "openType": "_component", "href": "view/analysis/index.html" }
```

### 业务页开发约定

- 页面片段会被注入到壳文档中执行，**JS 动态拼的地址不会像 DOM 属性一样被自动改写**。Ajax、layer 的 iframe 地址、`new Image().src` 等场景请使用：

  ```js
  layui.page.resolve('../../admin/data/list.json');
  ```

  该 API 以当前页面自身地址为基准解析，兼容 GitHub Pages / Gitee Pages 等子路径部署。

- 需要在标签关闭/刷新时释放定时器、图表、全局事件时，在脚本顶部同步获取页面 id，再登记生命周期：

  ```js
  var pageId = layui.page.current();

  layui.use(['page'], function () {
    var timer = setInterval(fn, 1000);
    layui.page.register({
      destroy: function () {
        clearInterval(timer);
      }
    }, pageId);
  });
  ```

- 开启 `tab.scopeId: true` 后，注入页面的 `id / for / lay-filter` 会自动加标签前缀，业务脚本应使用 `layui.page.$('#id')`（支持 `'#id .child'` 这类组合选择器）或 `layui.page.uid('id')`，不要直接使用 `document.getElementById`。随包的存量演示页未全部适配，请按需开启。

- 图表、图片裁剪、预览等按容器尺寸初始化的控件，在标签未激活时容器宽高为 0，直接初始化会错乱。用 `layui.page.onVisible()` 延后到有尺寸时执行，返回的函数用于在页面销毁时取消待执行的观察器：

  ```js
  var cancel = layui.page.onVisible(box, function () {
    cropper = new Cropper(image, options);
  });

  layui.page.register({ destroy: function () { cancel(); } }, pageId);
  ```

- 国际化：外壳文案集中在 `component/hui/module/lang.js`，业务页可自行扩展词条并按需刷新：

  ```js
  layui.use(['lang'], function () {
    var lang = layui.lang;

    lang.add('en-US', { demo: { hello: 'Hello' } });
    lang.t('demo.hello');                       // 取词条
    lang.set('en-US');                          // 切换语言（写入 localStorage 并派发 hui:langchange）

    $(document).on('hui:langchange', function (e, data) { /* 重新渲染业务文案 */ });
  });
  ```

  静态标签直接声明 `data-i18n` / `data-i18n-placeholder` / `data-i18n-title` / `data-i18n-aria`，注入时与切换语言时都会自动套用；菜单与标签页标题请在数据里补 `titleEn` 字段。

- 页面内联 `<script>` 会被包裹进 IIFE 后执行，**顶层 `var` / `function` 不再污染壳文档的 `window`**，因此跨标签共享状态请显式挂到 `window.xxx`，不要把内联脚本当作真正的全局脚本使用。若确有需要保留全局行为（例如页面内联了第三方库代码），给标签加 `data-global`：

  ```html
  <script data-global>var GLOBAL_FLAG = 1;</script>
  ```

- 外链脚本按文档顺序加载并执行：注入器先用 `$.ajax` 并发拉取源码，再依次执行，因此 `<script src="a.js">` 之后依赖它的 `<script>` 片段无需 `onload` 回调。

- 登录/注册页的 Canvas 验证码仅用于前端演示，接入后端时必须由服务端生成并在服务端校验，不能把答案下发到前端。

## 目录结构

```
Hui Admin Layui
│
├─admin 资源
│    │
│    ├─css 样式（含 hui-theme.css 主题覆盖）
│    │
│    ├─data 数据（菜单 / 消息 / 表格模拟数据）
│    │
│    ├─images 图片
│    │
│    └─js 脚本
│
├─component 组件
│    │
│    ├─layui 核心框架
│    │
│    └─hui 扩展组件（hui.js 入口 + module 模块 + extends 业务组件）
│
├─config 配置
│    │
│    └─hui.config.yml 配置文件
│
├─view 视图
│    │
│    ├─analysis 分析页
│    │
│    ├─component 组件案例
│    │
│    ├─console 控制台
│    │
│    ├─exception 错误页（403 / 404 / 500）
│    │
│    ├─listing 列表页
│    │
│    ├─profile 个人中心
│    │
│    └─result 结果页
│
├─index.html 入口
│
└─login.html / register.html 登录与注册
```

## 部署

- **任意静态服务器**：整包上传即可，无需编译。
- **GitHub Pages**：仓库内置 `.github/workflows/pages.yml`，推送到 `master` 自动发布。
- **Gitee Pages**：将仓库内容手动部署即可（Gitee Pages 需实名认证后开启）。

## 已知限制

- 注入模式下，所有业务页共享壳文档的 DOM 与全局作用域。开启 `tab.scopeId` 只能隔离 `id / for / lay-filter`，无法隔离业务页自己声明的全局变量（内联脚本已默认包裹为 IIFE 以缓解）；不同标签打开同一页面时，请为全局变量加标签前缀。注入时若发现页内 `id` 与壳文档重复，会在控制台输出 `[hui.page]` 警告，需自行改名或开启 `scopeId`。
- `tab.keepState: false` 时切换标签会回收后台页面并重新加载目标页；未通过 `layui.page.register` 登记的资源（定时器、全局事件等）不会被自动回收。
- `tab.scopeId: true` 面向新开发的业务页；随包的存量演示页（分析页、控制台、查询表格等）仍使用 `document.getElementById` 与裸 `#id` 选择器，开启后这些页面会退化，故默认关闭。
- iframe 类型页面（layer 弹层 / 抽屉 / `_iframe` 标签）拥有独立文档，暗色模式与主题色不会自动同步进去；如需一致，请在子页面自行读取 `localStorage.dark` 与主题变量。
- 国际化只覆盖框架外壳（顶栏、标签页、菜单、消息中心、主题面板、登录注册）以及菜单/标签标题（依赖数据里的 `titleEn`）；`admin/data/*.json` 的示例内容与多数演示页正文仍为中文。
- 演示用 Canvas 验证码不具备服务端防刷能力，正式环境请替换为服务端验证码 / 人机校验。

## 致谢与许可

本项目在 [Pear Admin Layui](https://gitee.com/pear-admin/Pear-Admin-Layui) 基础上二次开发并更名，感谢原作者 **就眠儀式** 及社区贡献者。

项目基于 MIT 协议开源，`LICENSE` 中保留了原始版权声明；二次分发时请一并保留该声明与许可文本。

随包内置的第三方库，许可证文本保存在同名 `.LICENSE` 文件中：

| 库 | 版本 | 位置 | 协议 |
| ---- | ---- | ---- | ---- |
| Layui | 2.13.9 | `component/layui/` | MIT |
| ECharts | 5.x | `component/hui/module/extends/echarts.js` | Apache License 2.0 |
| xm-select | 1.2.4 | `component/hui/module/extends/xmSelect.js` | Apache License 2.0 |
| Cropper.js | 1.6.2 | `component/hui/module/extends/cropper.js` | MIT |
| Viewer.js | 1.15.2 | `component/hui/module/extends/viewer.js` | MIT |

演示头像为 AI 生成的原创插画，消息中心头像复用该本地素材，不依赖第三方 CDN；站点 favicon 由项目 Logo 生成。

## 开源共建

1. 欢迎提交 Pull Request，请保持提交内容与对应 issue 关联。
2. 欢迎提交 Issue，请写清楚遇到问题的原因、开发环境、复现步骤。

如果对您有帮助，您可以点右上角 💘Star💘 支持