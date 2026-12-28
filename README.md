# BiBi's Garage 🚗

个人小工具与创意项目存放处。每个小工具单独放在自己的文件夹里，方便查找和扩展。

- **车库首页**：[https://bibibi262.github.io/bibigarage/](https://bibibi262.github.io/bibigarage/)

## 目录结构

```text
bibigarage/
├── index.html          # 车库导航首页
├── README.md           # 仓库说明
└── pomodoro/           # 森林小木屋番茄钟（32-bit 像素 PWA）
    ├── index.html
    ├── styles.css
    ├── pixel-sprites.js
    ├── pixel-scene.js
    ├── app.js
    ├── manifest.json
    ├── sw.js
    ├── assets/         # 像素蓝猫头图标 + 真实猫叫 meow.mp3 + 真实呼噜 purr.mp3
    └── tools/          # 像素图标生成脚本
```

## 已收录小工具

### 1. [`pomodoro/`](./pomodoro/) — 森林小木屋番茄钟（PWA）
- **在线打开**：[https://bibibi262.github.io/bibigarage/pomodoro/](https://bibibi262.github.io/bibigarage/pomodoro/)
- **功能特点**：
  - **立体光影 32-bit 日式像素小木屋**：厚木梁立柱、墙角 AO 暗带、统一斜向家具投影、窗光体积光束、飘浮微尘与温暖台灯补光，光线会实时照在猫猫毛发轮廓上
  - **三大可切换场景**：**天空**（云海山峰与飞鸟）、**海洋**（闪烁波光、小帆船与地板水波焦散）、**雪天**（覆雪松林、窗台积雪、双层飘雪与冷暖双色光）
  - **修长纯灰蓝猫交互**：全身统一纯正灰色与琥珀铜金大眼；点击木屋中央唤出，点击猫猫**随机发出真实猫叫或眯眼呼噜声**，暂停时蜷卧打盹，休息时出门散步
  - **经典 25 / 5 / 20 节奏 & 待办清单**：满 3 个 25 分钟享 20 分钟大休息、待办增删勾选、5 秒快速测试模式、离线 PWA
- **美术说明**：参考 [`0x0funky/agent-sprite-forge`](https://github.com/0x0funky/agent-sprite-forge)（`codeart2d` / `PixelSpec v1`）规范纯代码绘制（code-drawn, no image model used）。
- **音频说明**：
  - `pomodoro/assets/meow.mp3`：转码自 Wikimedia Commons `File:Meow.ogg`（"My cat Silas meowing" by Dan Crosby，CC BY-SA 3.0）
  - `pomodoro/assets/purr.mp3`：转码自 Wikimedia Commons `File:Cat Purring.ogg`（by Sgerbic，CC BY-SA 3.0）
