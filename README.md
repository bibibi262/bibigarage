# BiBi's Garage 🚗

个人小工具与创意项目存放处。

## 🐱 BiBi 森林番茄钟（日式 32-bit 像素小游戏版 PWA）

在线访问：[https://bibibi262.github.io/bibigarage/](https://bibibi262.github.io/bibigarage/)

### 功能特点
- **蓝白 × 日式 32-bit 像素森林小木屋**：暖木墙板搭配清爽蓝白格子窗帘、蓝白编织圆地毯、书架绿植、小鱼干盘、热气马克杯与会走动的像素挂钟；窗外森林风景会随专注 / 短休（蝴蝶）/ 大休（萤火虫晚风）切换
- **专属像素英短蓝猫交互**：参考自家蓝猫定制（圆脸包子脸、蓝灰短毛色阶、琥珀铜金大眼、淡灰粉内耳、细白胡须）
  - **点击木屋中央**：木门打开，蓝猫小跑进来坐到中央地毯陪你专注
  - **专注中点击蓝猫**：触发眯眼笑脸、爱心与音符气泡互动
  - **暂停时**：蓝猫乖乖揣手趴在地毯上打盹冒 `Z`
  - **休息时**：蓝猫摇尾走出木门去森林散步
- **彩蛋物件**：点击蓝白马克杯冒热气、点击小鱼干盘投喂互动、点击大木窗查看森林天气
- **经典 25 / 5 / 20 节奏**：每完成 25 分钟专注自动暂停并提醒休息 5 分钟；每满 **3 个 25 分钟** 触发 **20 分钟大休息**
- **待办清单**：支持添加、勾选完成、删除、清理已完成，并可将任意待办设为「当前专注任务」
- **真实猫叫声提醒**：时间到达时播放真实猫咪叫声，右上角支持一键试听；设置里提供「5 秒快速测试模式」方便体验完整流程
- **离线 PWA 支持**：数据保存在本地浏览器，不上传任何隐私

### 安装到 iPhone 桌面
1. 使用 **Safari** 打开 [https://bibibi262.github.io/bibigarage/](https://bibibi262.github.io/bibigarage/)
2. 点击底部「分享」按钮
3. 选择「添加到主屏幕」，桌面上就会出现定制的**像素蓝猫头**图标

### 美术与音频说明
- **32-bit 像素精灵与图标**：参考 [`0x0funky/agent-sprite-forge`](https://github.com/0x0funky/agent-sprite-forge)（`codeart2d` / `PixelSpec v1`）设计规范纯代码绘制（code-drawn, no image model used）。图标生成脚本位于 `tools/generate_pixel_icons.py`。
- **猫叫声 `assets/meow.mp3`**：转码自 Wikimedia Commons `File:Meow.ogg`（"My cat Silas meowing" by Dan Crosby），授权协议为 **CC BY-SA 3.0**。
