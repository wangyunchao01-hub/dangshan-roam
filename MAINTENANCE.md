# 砀山环城河漫游维护约定

## 广场、地面与喷泉

- 嘉泰和其他街区的修正保存在 src/civic-ground.json。修改了街道、庭院、树列或地面数据后，在项目根目录用 Shapely 2.1 及以上运行 `python3 civic-ground.py`。保留原始 parks.json 的顺序与坐标。修正层按原索引裁剪，植物按原坐标过滤。低植被筛选与嘉泰描线分开处理。
- 梨花广场的铺地、种植区、南侧池塘和过水步道在 src/landmark-plan.js。两处广场的车位和占用序号在 src/plaza-parking.js。更动后运行 `npm test` 和 `node test-plazas.mjs`，检查边界、碰撞、喷流落点、窄屏操作和声音。浏览器测试用无声输出设备读取真实解码样本。
- 喷泉编排来自 src/fountain-plan.js 和 src/fountain.js。网页内嵌 40 秒音轨 src/fountain.mp3。每秒采样 20 次，分别记录两个频带的强度。更新同长度曲目后，用 NumPy 与 FFmpeg 运行 `python3 fountain-levels.py`，再构建网页。声音开启时按音频时钟校准，静音或音频挂起时使用场景时间。
- `node plaza-film.mjs work/play.html work/fountain-frames work/plaza.mp4` 用本机 Chrome 和 FFmpeg 以每秒 30 帧录制一轮水舞，逐帧核对时间。录制采用源码包所含的同一音乐文件，浏览器 UI 保持隐藏。项目交付版本位于「全城写实版」，与上层历史入口分开。

## 全城建筑、桥梁与 13 个校区

网页日常构建使用已发布的 `src/districts.dsm`（按顺序存放各批次的局部顶点和线性顶点色）及 `src/streets.dsm`（构件网格和布点）。使用 `npm ci` 后执行 `npm run build`，可用 `npm test` 验证道路、桥洞、校园步行和导航。浏览器测试需 Chrome。所有坐标用米，Blender 的 X、Y、Z 对应游戏的 x、−z、y。纹理坐标、风动权重、夜景发光、水面及碰撞在网页里维护。

### 在现有工程上改动

复制 City.blend 后再编辑。保留原网格的顶点顺序、三角面、原点和物体变换。进入编辑模式调整小范围点位和 Tint，或修改构件库与点云的 angles、sizes 属性。别移动原点或整组改比例。物理外轮廓、校门位置、地块和道路需同时改 JS 数据。导出命令在项目根目录运行，将其中的工程名换成已保存的副本。

```sh
B="$HOME/Applications/Blender.app/Contents/MacOS/Blender"
"$B" -b blender/City.blend --python-exit-code 1 -P blender/repack_city.py
```

输出在 `work/edited/`，不会自动替换网页资源。未做编辑时，两个文件应分别和 src 下的同名文件相同。已编辑时先保留原件，把经核对的新文件复制到 src 并重新构建。此导出器只处理回写的 1,258 组网格及实例库，不处理定位用的 layout 集合和独立 GLB 单体。

### 按数据重新生成工程

先备份 City.blend、两个 DSM 和手工编辑版本。执行下面的命令会重新生成这些文件。先用现有打包文件构建，抽取页自动暂时跳过 Blender 回写。检查输出以确认所有校区、八种树冠和贴图均已读入。

```sh
mkdir -p work/refit
node build.mjs
node blender/extract-city.mjs work/play.html
"$B" -b --factory-startup --python-exit-code 1 -P blender/city.py
"$B" -b --factory-startup --python-exit-code 1 -P blender/check_city.py
npm test
node test-city-blender.mjs work/play.html work/refit/shots
node test-school-ui.mjs work/play.html work/refit/schools
node test-connected-ui.mjs work/play.html work/refit/roads
node city-accept.mjs work/play.html work/refit/stops
node test-markets.mjs work/play.html work/refit/markets
node review-streets.mjs work/play.html work/refit/audit
node audit-roads.mjs
```

文化街与金悦城共用 `src/market-plan.js` 中的摊位、机位、灯光与碰撞坐标。`src/night-market.js` 绘制餐车、商场、灯串与蒸汽。静态资产按 wenhua、jinyue 两个批次组写入 Blender，运行时的人物和蒸汽由网页生成。改动几何后重新提取全城并校验回写。可执行 `node market-film.mjs work/play.html work/market-frames work/街市预览.mp4` 录制实机预览，使用 Chrome、FFmpeg 和 macOS 中文字体。

原待核道路的影像判读和决策在 `src/road-review.js`，与 survey.excluded 同序。更新原线后复核影像窗口、起步点及编号，再运行 `node audit-roads.mjs` 更新道路复核结论.csv。

后续六处校区在 `src/urban.js`。校区的 `inTown` 标记保留主城原路网和地面，不额外生成围墙或重复碰撞体。西关小学与六中共用的 `campusBlocks` 集合记录 D1645、D1643、D238、D777 四个原楼号，主城绘制和 Blender 构件布置都排除这四个编号，楼体改由校园批次生成。实小楼体 407 的北门开口同步维护在 `src/physics.js` 和 `src/school.js`。古城小学从新二中东侧接路，附小从道北路接出，新路端点、护栏与人行道开口在 `src/school-links.js`。校门步行及导航回归在 `test-schools.mjs`，各组浏览器测试依次执行以节省显存。

一小、四中和五中的数据在 src/additional.js。五中借用原有北侧街区的三处楼体轮廓，调整另外两处早期截断楼体，由 oldSchoolBlocks 排除重复几何。保留 src/oldStreet.json 原数据。全城按材质批次回写，近景构件通过 Geometry Nodes 与网页实例化使用同一份布点。重新生成后应确认不增减主城 633 和外城 1,648 条原始楼体记录。独立发布文件在全城写实版目录，经典版与历史文件另存。

## Blender 资产维护

使用 Blender 4.5.18 LTS。以项目根目录为工作目录，B 指向 Blender 可执行程序。已有 GLB 随源码分发，日常构建只需安装锁定的 Node 依赖并运行 npm run build。下面的命令用于把手动编辑过的单体重新发布至 src。选择改过的模型执行对应命令。

```sh
B="$HOME/Applications/Blender.app/Contents/MacOS/Blender"
"$B" -b blender/Lihua.blend --python-exit-code 1 -P blender/export_hall.py
"$B" -b blender/NorthGate.blend --python-exit-code 1 -P blender/export_exterior.py
"$B" -b blender/Liwang.blend --python-exit-code 1 -P blender/export_exterior.py
"$B" -b blender/Wanda.blend --python-exit-code 1 -P blender/export_exterior.py
"$B" -b blender/SouthStation.blend --python-exit-code 1 -P blender/export_exterior.py
"$B" -b blender/Touring.blend --python-exit-code 1 -P blender/export_car.py
"$B" -b blender/Pear.blend --python-exit-code 1 -P blender/export_tree.py
npm test
node test-blender.mjs work/play.html work/model-review
node test-landmarks-ui.mjs work/play.html work/landmarks
node landmark-film.mjs work/play.html work/five-frames work/five.mp4 --five
```

总工程用单体的副本组装，各建筑原点在 Blender 中为 (east_m, -south_m, 0)。先保留手动修改的总工程。执行 `"$B" -b --factory-startup --python-exit-code 1 -P blender/assembly.py` 会从单体重新生成 Dangshan.blend。尾部加 `-- --preview` 会渲染五张检查图到 work/blendcheck。运行 blender/check_models.py 可检查全部工程、内嵌图、原点和五个机位。blender/review.py 用总工程的机位为五栋单体重设取景和光照并保存。

只有从初始几何重新生成时才需要下列步骤，它们将覆盖同名 .blend 和 GLB。保留另存的编辑版。按顺序运行 node blender/footprint.mjs 和 Blender 后台脚本 blender/hall.py 可重建梨花广场。运行 node blender/extract-facades.mjs 后执行 blender/exteriors.py 重建其他四栋，提取时用本机 Chrome 离线绘制原有图集。汽车使用 node blender/extract-car.mjs、blender/car.py，梨树用 blender/pear.py。再依次执行 assembly.py、review.py、check_models.py。提取用的 JSON 与 PNG 只在 work/blendcheck 下暂存。

网页的分层显示和材质在 src/blender-hall.js 与 src/blender-exteriors.js。保留 src/geom.js 中远景与近景互斥处理，调整原点时同时核对碰撞与导航。总工程的灰地台不导出。影片用本机 ffmpeg 从网页按固定步长录制，带 --five 时只包含这五个地标及梨花广场日落。

## 全城写实版

- 梨花广场与南站使用同一套投影。landmark-plan.js 记录参考点、花瓣、步行通道、停车位、路网和八个机位。landmark-build.js 绘制建筑和室外环境，landmark-nature.js 生成叠石与瀑布。场地测绘依据和误差说明见《全城写实版.md》。
- 新增或调整地标后用 node test-landmarks.mjs 检查停车及步行入口、水池和广场试驾。运行 node test-landmarks-ui.mjs work/play.html work/landmarks 可离线复核三维画面、导航和触控操作。运行 node landmark-film.mjs work/play.html work/landmark-frames work/砀山地标漫游.mp4 可从网页导出 16 秒预览。

- 两条校区试驾路线共用 citydrive.js 的路径平滑、制动和转向。用 node test-school-links.mjs 检查双向通行及试驾，node test-connected-ui.mjs work/play.html 检查同图、缩放、导航、试驾与触控布局。新增的连接段来自模型插值，不能视作实测道路。

- npm run build 默认生成全城版。node build.mjs work/jt-preview.html --jiatai 生成局部样区。运行 node build.mjs work/classic.html --classic 可检查传统渲染。已有历史页面保留在各次交付处。
- 本版沿用统一工程，使用独立交付子目录「全城写实版」。常规 npm run release 的目标仍为交付根目录，单独更新全城版时将测试通过的 work/play.html 复制到子目录并与同名启动器配套。
- city-walks.js 在构建时读取场景与停车碰撞，生成压缩的半米步行采样。city-traffic.js 从道路折线拼出闭合的右行线路。调整路网或重排道路后，复核线路索引，并执行 npm test 和 npm run verify:ui。city-atlas.js 中的八块区域共用相同的米制坐标变换。
- node city-accept.mjs 网页路径 截图目录 可对指定交付文件做离线验收。node city-film.mjs 网页路径 临时帧目录 输出文件.mp4 可从该文件重新录制。导出后临时帧可清理。


主工程为砀山环城漫游项目根目录。主城、紫薇公馆、在水一方、帝景水岸、隅子口、车辆和校区共用这里的 src 与 data。不要复制一份项目继续开发，也不要把校区或某个小区单独构建为交付主文件。历史源码和旧交付仅用于追溯。

- 使用 Node.js 22.12 以上。首次安装用 npm ci。普通构建用 npm run build。work/play.html 是测试产物。work/facade.html 是立面检查工具。
- 如改动底图，更新区域计划、streets.py、ziwei.py、riverside.py、pilot.py 或 align.py，再用装有 Shapely 2.1 以上和 NumPy 的 Python 执行 python3 -B align.py。主城使用 cityNetwork，新老砀中在 satellites.js 登记。region.js 的 network 合并主城、学校和 school-links.js 的连接路。边界开口、侧护栏和物理阻挡使用同一组折线。增加校区需同步扩展全城相机、导航和地图。
- npm test 覆盖校园、主城、楼路间距、导航、行车和步行。npm run verify:ui 通过本机 Chrome 离线验证全城复核列表、就近试车与步行、两校区、紫薇公馆、在水一方和隅子口大屏。记录本次验证结果，更新 README.md。
- 运行 npm run release 会重新构建、跑测试，再把完整游戏发布到 .release-dir 所指交付目录的「砀山环城河漫游.html」。同名文件更新前，内容有变化才备份至「历史版本/主文件备份」。手机启动器读取同一份文件。源码包与复核表更新到「资料与源码」。
- .release-dir 只保存在主工程，内容为交付根目录绝对路径。解压的备份默认只支持本地构建，防止旧工程误覆盖当前发布。迁移主工程时应将它一并迁移，停止使用旧工程的发布命令。

紫薇公馆以上一轮 data/before/ziwei-III.json 为对照，模型编号按 survey.info 对应，外围楼体数组经过替换和缩排，不能直接用 D 编号作下标。保留三处跨河估绘线用于复核，发布时只生成岸上路面。复核时用 node test-ziwei.mjs 和 node test-walk.mjs 进行双向通行测试。

## 全城街区数据

- data/before/streets-IV.json 保存调整前的道路、楼廓、原待核中线和本轮修正坐标。streets.fit 在路面合并、场地避让、导航与碰撞生成之前执行。同一套楼廓用于绘制与检查。原描线顺序、楼体编号或原形改变后须重新对照。不能跳过原形断言后继续套用位移。
- streets.report 按原道路和归一化里程关联断点。全城待核定位表的编号是 survey.excluded 的数组下标加一，随本轮发布同步更新，不作为跨版本永久编号。不能只改 CSV 或 UI。streets.heights 用已有栅格复查，保留原层数。变更后运行 align.py、npm test 和 npm run verify:ui 并核对全城各表。
- review-streets.mjs 逐项检查校准界面。test-refine.mjs 检查每处图心的车辆落点和下车空间。test-compounds.mjs 覆盖新增接入口。test-estate-drive.mjs 覆盖春天里 6 条连续路径。实地复核与模型通行须分别记录。

## 固定楼体后的支路复核

- 在 streets.fit 之后运行 corridors.fit，输入 data/before/corridors-V.json。楼体生成不使用这一轮的支路坐标。corridors.spans 仅在有净距约束的路段调整宽度，截取后合并为一套路面。医院 27、29 两段在南支路口共享一段路，仅生成一次。
- 原始 146 段、上轮 64 段和当前断点按同条道路的相对里程关联。当前序号来自 survey.excluded。断点变化后需核对两张关联表和 review-streets.mjs 的界面数量断言。大位移楼体以调整前或调整后的最大交并比选取同一参考轮廓，对未相交的记录不给出匹配结论。
- test-estate-drive.mjs 在原 6 条春天里驾驶路径之外，按指定转弯逐段导航连续跑 9 组往返。测试车辆按键目标速度约 3.15 m/s。县医院窄道驾驶测试前视距离 5.2 米，其余维持 6.4 米。前视距离影响模拟驾驶员打方向时机，未修改游戏物理、车体尺寸或碰撞阈值。原 6.4 米策略在医院西侧窄弯会碰墙。

## 公开轮廓复位与支路联调

- align.py 顺序执行 streets.fit、corridors.fit、realign.fit，再用 corridors.spans 统一生成路面。realign.py 结合 data/before/realign-VI.json 记录的上轮路位和 49 段待核项生成对照。复位 ID 使用原占地、层数与屋顶参数，勿按新地址重新随机生成楼体。时代广场 D771 旁共线路段只铺一次。
- 复核楼号时用 src/survey.json 的 info 对应 data 与 district 的 bld 合并序列，模型编号不能直接作为数组下标。校准图用 review-streets.mjs 检查 49 个片区、43 个待核号和 28 栋复位或待核楼体。
- test-estate-drive.mjs 新增 11 组往返，时代广场中路采用和医院窄弯相同的 5.2 米前视距离，仅改变模拟驾驶员的转向时机。东升国际东门按内外连接线夹角平分方向校正驾驶朝向。

## 第七轮楼位及支路

- 在 realign.fit 之后运行 links.fit。data/before/links-VII.json 保存上版发布时的 43 个断段、片区支路长度、15 条道路改前改后中线及 9 栋复位编号。再次生成时须保持基线不变。realign.restored 合并历次恢复编号，survey 的 latest 只指本轮。
- corridors.spans 按 links.narrow 拆分局部窄段。春天里 88 号线从第 1 至 6 号顶点共用 74 号环路，只生成首尾两支。开阳星居 191 至 195 号支路分别与 187 号共用明确的路口节点。内环路南巷 43 与 44 号线共用岔口。
- 维护时按每轮旧中线在各自版本进行里程匹配。新旧分支的端点不同，待核长度的差值不等于新增路网长度。复位比对保留同一参考 ID 和完整楼廓。review-streets.mjs 检查 49 个片区、38 个断段和 37 栋复位或待核模型。test-refine.mjs 检查本轮 9 个编号、历次复位共 18 栋、共用路段重复及春天里待核数。test-estate-drive.mjs 额外覆盖 13 组连续往返。

## 第八轮河岸通行校准

- align.py 在 links.fit 后应用 shore.fit，才建立园路预留范围。data/before/shore-VIII.json 保存第七轮的 38 个断段、分区长、楼位记录、本次改动前后的描线与步道。shore.landings 只向步行面添加接头并扣除车道。shore.finish 检查步道、车道和设施，树木过滤与碰撞共用。桥面可步行范围只缩短陆上部分，水上部分的对称差为空。
- 七处接头写入 parks.connections。src/shore.js 与 test-walk.mjs 从同一套园路坐标构造两桥环线。园路 9 为西侧上岛桥、63 为岛上连接、7 为岛内步道、8 为北桥、6 为岸边步道。重排园路前核对索引、交点与起点。进入步行时将车留在旁边道路，测试用实际停车位置复走。
- survey 以 phase7、previousAxes 和 phase7Axes 区分第六、七轮楼位复核。第八轮只动接驳和道路，latest 为空。review-streets.mjs 覆盖 49 个片区、34 个断段、37 栋复核楼及七处接驳和两桥环线。test-estate-drive.mjs 增加四组连续往返。西关小学外巷和喜丽雅的步行连接不计入已通车段。

## 第九轮道北路与地面检查

- data/before/access-IX.json 保存上次发布的 34 个断段、各区长度、本轮改线前后坐标及楼间步行路线。align.py 在 shore.fit 后调用 south_access.fit。38 号的北支与东西口共用丁字路口，40 号西支在裁剪前按 39 号与净距边界的精确交点起算，避免重复导航接点。41、53 号仅在 narrow 标明的区间收窄。按完整支路集合计算新旧双向 Hausdorff 距离，38 号包括保留的北支。
- 两条新增步道只加入 parks.connections。停车点和列表顺序同 src/shore.js，最后一项始终为两桥环线。lanes.courts 供三维、校准图和球网碰撞使用。test-estate-drive.mjs 增加 5 组双向试车，仍用 6.4 米前视距离和原车体。test-walk.mjs 覆盖楼间接驳、停车避让、场内树木和球网。
- ground_layers.partition 在毫米网格上给七个地面图层共用的边界插入相同的顶点，再按路面优先和铺装高度分配地块。verify 对导出的实际坐标复查 21 组交叠及车道分区。src/geom.js 的 surfaceTriangles 对带孔地块按面积检查，遇到三角形跨洞时旋转运算坐标系重试，保持原顶点及楼体不动。npm test 运行 test-ground.mjs，align.py 另通过 --triangles 取回 Three.js 三角索引，逐地块合并验证覆盖范围。
- 使用 node review-streets.mjs 检查 4 个试车起点、9 个步行接驳、两桥环线和手机布局。使用 node jt-check.mjs work/play.html work/jt 1,2,32 离线检查嘉泰预览。灯具布局回调只取 eachLine 的前六个参数，避免把线段序号当成回调函数。
- 发布时校验唯一漫游入口。交付目录另有独立的砀山与合肥实机画面对照页。仅在文件名、标题和文件类型均匹配时允许它保留在原位，发布程序不会替换该页。
