# lugy.me

路光越的多页面个人网站，原生 HTML/CSS/JavaScript，无构建依赖。

## 页面
首页、研究、两篇论文详情、实习经历、作品、在线简历，以及真实404。

## 发布
Cloudflare Pages 连接本仓库 `main` 分支；构建命令留空，输出目录为 `.`。
`www.lugy.me` 作为额外自定义域名接入；默认和主域名提供相同页面，canonical 统一为 `https://lugy.me`。

## 本地预览
在仓库目录运行 `python3 -m http.server 8765`，打开 http://localhost:8765/。

## 显示和交互
主题随系统变化，首页关注方向自动滚动，并遵守系统的减少动态效果偏好。
首页底部的横版跑酷支持点击或按空格跳跃，离开画面时自动暂停，最高分仅保存在本机。
简历页可打印或保存PDF；没有将原始私人简历上传公开仓库。

## 内容边界
实习时间为 2026/04/15–2026/11/11。公开经历只呈现概括后的职责和方法；
不发布内部业务指标、数据源、代码、系统链接或未验证的实验结论。

## 模板
首页和侧栏布局改编自 [Strata by HTML5 UP](https://html5up.net/strata)，使用 [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) 授权。
