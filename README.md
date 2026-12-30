# 砀山环城漫游

在浏览器里逛一圈砀山。可以从隅子口开到梨花广场，去文化街的小吃摊前走走，也可以换快艇穿过四关桥。13 个校区、商圈和河岸在同一张地图上。

**这是一个有很多缺陷的民间共建模型。** 部分校址、建筑和道路是根据有限资料推绘的，不能用于现实导航、招生判断或工程规划。欢迎熟悉砀山的朋友来纠错。

![砀山环城漫游中的金悦城夜市，为游戏推绘](docs/night.jpg)

[看下载视频](https://github.com/wangyunchao01-hub/dangshan-roam/releases/latest/download/Agent-Guide.mp4) · [只下载漫游](https://github.com/wangyunchao01-hub/dangshan-roam/releases/latest/download/Dangshan.html) · [下载完整工程](https://github.com/wangyunchao01-hub/dangshan-roam/releases/latest/download/Dangshan-Resources.zip) · [报告问题](https://github.com/wangyunchao01-hub/dangshan-roam/issues)

## 复制给你的 Agent

把下面整段发给能联网并能在电脑上保存文件的智能体。只想逛一圈就用第一段。

> 请在我的下载目录中新建「砀山环城漫游」文件夹。从 https://github.com/wangyunchao01-hub/dangshan-roam/releases/latest 下载同一版的 Dangshan.html 和 SHA256SUMS.txt。不要覆盖我的旧文件。计算 HTML 的 SHA-256，与清单中的同名记录核对。核对一致后用 Chrome 或 Edge 打开本地 HTML，告诉我保存路径。若下载失败、拿到的是错误页面或校验不符，请停下并告知原因。

想参与建模或改代码，可以追加这一段。

> 再从同一版 Release 下载 Dangshan-Resources.zip，按同一个清单校验，解压到独立目录。找到 blender/City.blend 和 MAINTENANCE.md，列出项目结构。先不要运行脚本或覆盖工程。

不用 Agent 也可以手动下载。打开 [Releases](https://github.com/wangyunchao01-hub/dangshan-roam/releases/latest)，在 **Assets** 下选择文件。请先把网页保存到本地，再双击打开。若看到网页源代码，请确认文件后缀是 .html。浏览器需支持 WebGL 2，游玩不需要安装 Blender、Node.js 或启动服务器。

| 文件 | 内容 | 适合谁 |
|---|---|---|
| [Dangshan.html](https://github.com/wangyunchao01-hub/dangshan-roam/releases/latest/download/Dangshan.html) | 独立漫游网页，已嵌入运行资源，可离线玩 | 只想体验 |
| [Dangshan-Resources.zip](https://github.com/wangyunchao01-hub/dangshan-roam/releases/latest/download/Dangshan-Resources.zip) | 源码、场景数据、贴图、模型、九个 Blender 工程、构建及测试脚本 | 想改建筑、地图或程序 |
| [Agent-Guide.mp4](https://github.com/wangyunchao01-hub/dangshan-roam/releases/latest/download/Agent-Guide.mp4) | 中文字幕演示下载、使用和参与改进 | 需要转发教程 |
| [SHA256SUMS.txt](https://github.com/wangyunchao01-hub/dangshan-roam/releases/latest/download/SHA256SUMS.txt) | 上述三个文件的完整性校验值 | 下载后核对 |

GitHub 自动提供的 Source code 压缩包对应仓库代码。需要可直接打开的 Blender 工程时，请下载 **Dangshan-Resources.zip**。网页和工程包各自独立，不需要放进同一文件夹。

## 从哪里开始逛

选汽车、自行车、摩托、游船或快艇。点「全城漫游」可以直达文化街、金悦城夜市、梨花广场和各校门。按 Y 俯瞰全城，M 看地图，WASD 移动，F 上下车，J 换乘，T 切换昼夜，H 查看说明。若卡顿可试试轻量画质。

![同一张地图上的城区、街市和学校](docs/city.jpg)

## 还有很多地方需要大家帮忙

- **位置和道路**　部分学校的地块、老校址与入口还缺直接依据。外围连接路采用简化走向，沿途会看到未建区域。30 段原线已经复核，部分仍需绕行。
- **外观和场地**　有些楼体共用相似立面，层数、门楼、树木和铺装可能不对。夜市布局为推绘。桥型和通航净空为游戏设计。
- **人物和车辆**　部分动作不够自然，拥挤时可能穿插。远景与骑行人物有简化。手机布局经过模拟测试，不同设备性能会有差异。
- **欢迎参与**　有自己拍摄或获准分享的照片、街道资料、Blender 模型、动画或性能优化经验，请看[共建说明](CONTRIBUTING.md)。在 Issue 写清地点、朝向、拍摄年月和哪里不对，也能帮上忙。

## 给开发者

推荐使用近期 Node.js 22 或更高版本和 npm。解压完整工程后，在含 package.json 的根目录运行以下命令。

```sh
npm ci
npm run build
npm test
```

默认输出为 `work/play.html`。代码入口是 `src/main.js`，`src/market-plan.js` 管理街市位置，`src/additional.js` 和 `src/urban.js` 管理部分学校。网页使用 Three.js。Blender 工程按 4.5 LTS 保存，源文件为 `blender/City.blend`。先另存副本再编辑，修改后按 [MAINTENANCE.md](MAINTENANCE.md) 重新导出。直接保存 .blend 不会更新网页。浏览器自动化测试另需本机 Chrome。开发机器的发布路径和个人配置不随包提供。

[学校校绘](学校校绘.md) · [夜市与道路复核](夜市与道路复核.md) · [资源来源与使用范围](CREDITS.md)

© OpenStreetMap contributors · Overture Maps Foundation · ODbL 1.0 · East Asian Buildings 和 CNBH，CC BY 4.0 · Contains modified Copernicus Sentinel data 2026
