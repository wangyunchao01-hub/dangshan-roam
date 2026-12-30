# 嘉泰广场样区行人素材

三款通用人物来自 tevy.dev，均以 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 发布。使用 v1 的 LOD1、每人 8,999 个三角面，模型内含步行和站立动作。

- [Casual Walker](https://tevy.dev/models/casual-walker) · [原始文件](https://tevy.dev/models/casual-walker/v1/lod1.glb)
- [Hiker](https://tevy.dev/models/hiker) · [原始文件](https://tevy.dev/models/hiker/v1/lod1.glb)
- [Dog Walker](https://tevy.dev/models/dog-walker) · [原始文件](https://tevy.dev/models/dog-walker/v1/lod1.glb)

项目把 KTX2 贴图转为 JPEG，解开 Meshopt 压缩，保留原动作供对照，按人物变换外套颜色、身高和体型。第二版载入时按三套骨骼的尺寸分别生成步行与站立关键帧，调整衣物蒙皮和背包位置。人物朝向和位置随路径更新，步态按位移推进，脚底按蒙皮顶点校高。模型随网页内嵌，无需联网。骑车人和远景继续使用原模型。轻量模式仅在 26 米范围内同时显示最多 4 个骨骼行人。
