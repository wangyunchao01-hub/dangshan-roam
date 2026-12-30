# 维护与复现

直接打开交付的 HTML 即可漫游。修改场景时，在解压后的项目根目录执行以下命令。数据来源、商户地址、参考链接和许可见 [README.md](README.md)。

## 构建与检查

项目使用 Node.js 26、npm、Three.js 0.180 和 esbuild。`src/` 已包含构建所需的数据和贴图，正常构建无需下载地图或重跑 Python。渲染、输入和截图脚本使用本机 Google Chrome。

```sh
mkdir -p work
npm ci
node build.mjs
node test-route.mjs
node test-gate.mjs
node test-compounds.mjs
node test-estate-drive.mjs
node court-views.mjs work/play.html
node test-s9t.mjs work/play.html
node s9t-views.mjs work/play.html
node test-citydrive.mjs
node test-district.mjs
node test-routing.mjs
node test-lanes.mjs
node test-lanes.mjs --ring
node test-walk.mjs
node test-camera.mjs work/play.html
node test-parkmap.mjs work/play.html
node park-views.mjs work/play.html
node test-district-ui.mjs work/play.html
node regression.mjs
node offline.mjs work/play.html
node mobile-test.mjs work/play.html
node venue-test.mjs work/play.html
node landmarks.mjs work/play.html
node building-views.mjs work/play.html
node district-views.mjs work/play.html
```

- `node build.mjs` 将脚本、地图、纹理和样式打包到 `work/play.html`。可以把其他输出路径作为第一个参数。脚本访问调试接口时使用 `?test` 查询参数。
- `node verify.mjs start map` 可查看启动和地图截图。`building-views.mjs` 生成北关桥内外、学校、城东与城西街区、隅子口、全城、商户及卫星图等视角的 JPG，保存在 `work/`。对照俯视图检查地面位置，再从街道高度检查遮挡和门头。
- `district-views.mjs` 导出扩建版全城、古城、梨王阁、晴天和黄昏等实机画面至 `work/shots`。`test-citydrive.mjs` 以多种步长整圈验证自动巡游，`test-district.mjs` 检查边界、桥面和路网。
- `test-district-ui.mjs` 和 `mobile-test.mjs` 使用浏览器触摸模拟。实体手机扫码、局域网连通性和设备性能需要另行验证。
- 安装 FFmpeg 后执行 `node preview.mjs`，从 `work/play.html` 录制 24 秒、24 帧/秒的 `work/preview.mp4`，依次展示驾驶、万达、居然之家、必胜客、格林豪泰、汉庭双塔、黄昏北关桥。重复运行会覆盖同名预览。

## 重建地图与建筑

如需改动数据，先完成上面的 `npm ci`，再在 Python 3.12 环境运行以下命令。检查现有场景时可跳过 lanes.py、parks.py 和 `prepare.py`、`district.py`。

```sh
python3 -m pip install numpy 'shapely>=2.1' pillow scikit-image networkx
python3 prepare.py
python3 district.py
python3 lanes.py
python3 parks.py
python3 compounds.py
python3 check-courts.py
python3 test-geometry.py
python3 check-district.py
```

`prepare.py` 读取 `data/` 中的裁剪数据，构造初稿，调用 `reconcile.py` 的 `reconcile()`、`northwest()`，最后写出 `src/data.json` 和 `src/ground.png`。在生成脚本中保存修订，避免下次生成覆盖手改的 JSON。

`test-geometry.py` 检查建筑轮廓是否合法、是否越界或重叠，同时检查双塔与裙楼、部分屋面构件、道路标线、过街点、树木、灯柱、路牌和停车位置。检查通过后写出 `work/建筑校对明细.csv`。每个地面轮廓占一行，可按模型编号查找来源、建筑类型、中心坐标、模型占地、估计层数和说明。万达的编号为 `wanda`，在明细中也归为专项地标。表中「通过」仅指模型范围及交叠检查，楼宇实址和外形仍需结合影像复核。

扩建数据由 `district.py` 接着生成。读取 `src/data.json` 的河道与路网，结合 `data/district/` 的裁剪数据和脚本中的控制点，拼合新旧路面、人行道与过桥口。输出 `src/district.json` 及 `data/district/建筑索引.csv`。再次生成时，先改脚本。每次变更都需要重新运行两份几何检查。第二份 `check-district.py` 同时验证河岸、铺装、道路和外区楼体，合并成根目录下的 `建筑校对明细.csv`。

`src/region.js` 导出合并的路网。`src/routes.js` 在交点拆分道路，允许 3 米内的断头连接。`src/world.js` 统一绘制内外道路，`src/district.js` 添加街景与外围挡墙，`src/physics.js` 共用同一批岸线和边界。调整芒砀北路、人民路等串联道路的名称、控制点或数组顺序时，同时核对 `src/citydrive.js` 的巡游转折点和 `src/map.js` 的地图标注。古城两条里巷与老街用 extra 类型，在游戏地图上以虚线显示。南侧跨水的沿河街含 OSM 503068730 标记的堤路。

生成数据后重新构建 HTML，再跑路线、导航、交互及画面检查。

修改楼群或主路后按顺序运行 district.py（调用 north_adjust.py）、lanes.py、parks.py、compounds.py，再做几何检查和构建。以 src/lanes.json 的合并铺装为准。src/environment.js 合并公园与社区需要移除的旧设施索引。调整步道后同步核对 src/map.js 内的 trailStarts、src/life.js 的行人路径以及 test-walk.mjs 的桥口。src/chase.js 为第三人称镜头，模式编号 4。

### 建筑编号与统计

`src/data.json` 的 `bld` 每条记录依次是来源、地面轮廓、层数、屋顶色调、稳定编号、模型类型、模型参数。使用 `bld[i][4]` 识别建筑，编号可以是数字或字符串。校对过程会删除、替换和重排初稿中的楼体，输出数组下标会变化。初稿来源或顺序变动时，先检查 `reconcile.py` 开头的初稿断言，并重新核对替换清单及保留编号。

| 来源 | 本轮地面轮廓数 | 含义 |
| --- | ---: | --- |
| `base` | 452 | 保留或修整的公开建筑轮廓 |
| `review` | 50 | 结合航拍、街区走向和相邻建筑重新校绘 |
| `inferred` | 13 | 根据影像楼列推绘 |
| `fill` | 114 | 程序补建 |
| `landmark` | 3 | 居然之家、汉庭所在双塔裙楼、好又多各一处 |
| 独立字段 `mall` | 1 | 万达广场 |

`bld` 共 632 条，加上独立的万达轮廓合计 633 个。汉庭上方两座塔楼另记在 `towers`，按中心 x、中心 z、宽、深、高排列，供地图和碰撞使用，不再计入地面轮廓。`info.counts.raster` 记录本轮利用高度栅格修正层数的次数，不参与轮廓总数求和。

外围 `src/district.json` 的 bld 共 1,649 条，依次为底面多边形、估计层数、类型和参数。每次生成以数组下标关联当次索引，编号 ext-0000 起。跨版本核对普通轮廓宜使用 Overture 标识。1,384 个公开轮廓经道路避让和简化，134 个楼块依多源资料校绘，104 个推绘楼块参考植被、真彩色和高度网格，26 个仿古楼块与一处梨王阁按专项模型表现。普通楼高用中心及近顶点抽样估算，缺值时按屋面、面积和街区推定。梨王阁的 3 表示三重檐。

### 校对步骤

1. `reconcile.py` 调整生产街和梨花里连接线，同时更新人民东路路口、斑马线、标线、人行道和沿街设施。道路数组顺序影响 `src/cruise.js` 和 `src/parked.js`。变更后复查四个桥头、停车位和巡游路线。
2. 先放置地标与校绘街区，再处理公开轮廓、推绘楼体和程序补建。避开道路、水面、学校活动区及万达地块，筛除冲突楼体和狭窄碎片。核对高楼时以楼脚位置为准，斜拍画面中的屋顶会偏离地面投影。
3. 对有足够栅格覆盖的公开轮廓，按与楼体重叠的面积计算 2020 年 CNBH 10 米栅格高度的加权中位数，再结合原有估计修正层数。缺少可靠高度数据的楼体仍为估计。坡屋顶按形状和朝向选择，普通平屋顶设备按轮廓内切圆定位和缩放。

## 卫星图与坐标

局部坐标以隅子口附近为原点，单位为米。x 向东，z 向南，y 向上。WGS84 近似换算为 `x = (经度 − 116.34524) × 91920`、`z = (34.42676 − 纬度) × 110930`。

| 用途 | 数据与入口 |
| --- | --- |
| 老城对照留档 | [2026 年 11 月 29 日](data/sources/sentinel-nov/来源与更新.md) 的 `data/sources/sentinel-nov/truecolor_10m.png` 与 `src/sat.png` 内容相同。当前地图统一读取下行的扩区影像。
| 游戏卫星图层 | [扩区底图](data/district/sentinel/来源与网格.md) 为 `src/district-sat.png`，北向上 600 × 500 像素，范围 x 从 −3000 至 3000，z 从 −2000 至 3000。`data/district/sentinel/reference.npz` 和 [高度网格](data/district/height/来源与网格.md) 与其严格对齐。 |
| 夏季屋顶色调与植被 | [2026 年 8 月 31 日](data/sources/sentinel/来源与更新.md) 的真彩色裁剪图保留为 `data/sources/sentinel/summer.png`，用于屋顶色调。`data/ndvi.npy` 为同日植被指数，用于地面着色和绿化选点。 |

老城留档的两期真彩色图均北向上，180 × 150 像素，覆盖 1800 × 1500 米。地图只显示 11 月 29 日单景，原始采样间距为 10 米。换底图时同步核对 `src/district-sat.png`、`src/map.js`、地图日期、帮助页和来源说明。更换底图无需重算夏季植被。

`data/sources/` 保留卫星、建筑、高度和 OSM 的提取方法。先在单独目录检查新素材。两期影像目录的 `export.py` 可用各自的 `native.npz` 重建裁剪图和指数。在对应目录副本执行 `uv run export.py` 会覆盖同名导出文件。更新 OSM 需要 osmium 和相应的安徽 PBF。扩建区由 `data/district/osm.py` 读取 `work/ext/anhui.pbf`，构建不需要原省级文件。建筑提取方法见[外区轮廓](data/district/footprints/来源与更新.md)。

## 地标、商户和手机

- `src/wanda.js` 以 `mall` 为基准。核对万达西北转角、屋顶弧形采光带、西侧两座圆顶、东侧椭圆顶及设备区。`src/juran.js` 使用编号 `juran` 的地块，位于人民路北侧、万达对面。居然之家按高德 B0KAS5Q79V 展示图制作弧形横带、中庭格栅、标识和店名。横带是装饰分格，不能据此计楼层。四层体量和西南角入口为估计，碰撞、自由镜头避让高度应随外立面同步调整。
- `src/hanting.js` 绘制编号 `hanting` 的两层裙楼和双塔。裙楼范围为 x 87–198、z 266–299，西塔中心为 (114, 286)，东塔中心为 (176, 286)。两塔按约 20 层制作，酒店招牌暂放西塔。改位置或高度时同步检查 `reconcile.py` 的 `towers`、`src/physics.js`、地图和商户镜头。
- `src/roofs.js` 处理坡屋顶等楼体细节，`src/campus.js` 处理实验小学操场和球场。`src/school.js`、`src/market.js`、`src/haoyouduo.js` 分别绘制北楼、香港商城临街入口和好又多。
- `src/parks.js、src/garden.js 和 src/pitch.js` 处理岸边绿化。`src/pavilion.js` 绘制梨王阁和平台，`src/oldquarter.js` 生成仿古楼体，`src/outerbuild.js` 绘制其他外围建筑。两处牌楼用 src/paifang.js 绘制，坐标和角度分别从 district.gate 和 district.gateWest 读取。柱位、石狮、道路收窄和前场留白应一同检查。
- `src/venues.js` 中的十处商户分别配置视角、横竖屏观察距离和注视高度。必胜客在万达北面，由 wanda.js 绘制。格林豪泰的铺位键为 105-3-0。普通招牌按「稳定编号-边序号-铺面序号」匹配。改变轮廓后复查边的顺序，改变商户顺序后复查 `src/map.js` 的标注偏移、`preview.mjs` 的镜头和商户测试。树木、灯杆及路牌共用 `src/furniture.js` 的位置数据，修改后同时验证渲染和碰撞。
- `src/explore.js` 处理自由模式手势、正北复位、边界和视点高度。触屏设备默认进入自由模式，可用查询参数 `free=1` 或 `free=0` 指定启动模式。
- 手机发布时把 `phone/手机扫码打开.command` 及命名为「砀山环城河漫游.html」的页面放在同一目录，保留启动器执行权限。临时服务在 Mac 本机生成二维码，限制同子网访问，只通过随机路径提供该页面。


## 享界 S9T

车长、宽度、轴距和轮距集中在 src/vehicle.js。src/car.js 曲面与车灯用车身局部坐标，负 Z 指向车头。src/s9t-wheel.js 提供旋转轮毂及轮胎，红色制动卡钳固定在转向节。物理碰撞用五个重叠的圆近似车身外廓。src/cruise.js 和 src/citydrive.js 同用轴距计算转向，src/chase.js 依据车长和屏幕宽高比调整视距。

test-gate.mjs 覆盖通行、柱脚和路线。test-s9t.mjs 在已构建页面中检查轮距、滚动、转向、牌楼定位和穿行。s9t-views.mjs 导出车身各角度、晴天及黄昏实机图到 work/model。


## 住宅道路和院落

先复核实景定位，再生成楼间道路。春天里用 spring.py 的 17 条折线，城西、东北弧形路和老城东侧球场参照 court_adjust.py 的控制点。其余地区由 lanes.py 和 infill.py 避开建筑、绿地、水系与已知场地，拟合可用通道。门口路面与主街铺装在同一份几何上分割。check-courts.py 验证实际渲染路面、学校场地和院墙间距。当前校验使用安装的 scikit-image 0.26.0，骨架提取算法变动可能影响部分支路形状。

compounds.py 在道路与街区边界的交点选择入口。院墙、门柱和岗亭分别由 src/compound.js、src/physics.js 共享同一份 src/compounds.json。调整门口后，运行 test-compounds.mjs 验证门内外 6 米、门柱和岗亭碰撞，运行 test-estate-drive.mjs 检查春天里三个门之间的六个方向，再跑整套测试。院落编号以本次生成顺序为准。院落出入口.csv 为整张表，主界面只选其中 24 处。
