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
    ├── assets/         # 像素蓝猫头图标 + 真实猫叫声 meow.mp3
    └── tools/          # 像素图标生成脚本
```

## 已收录小工具

### 1. [`pomodoro/`](./pomodoro/) — 森林小木屋番茄钟（PWA）
- **在线打开**：[https://bibibi262.github.io/bibigarage/pomodoro/](https://bibibi262.github.io/bibigarage/pomodoro/)
- **功能特点**：蓝白日式 32-bit 像素森林小木屋、像素英短蓝猫互动（点击木屋中央唤出、摸头冒爱心、暂停打盹、休息离开）、25/5/20 节奏、待办清单、真实猫叫声提醒、离线 PWA。
- **美术说明**：参考 [`0x0funky/agent-sprite-forge`](https://github.com/0x0funky/agent-sprite-forge)（`codeart2d` / `PixelSpec v1`）规范纯代码绘制（code-drawn, no image model used）。
- **音频说明**：`pomodoro/assets/meow.mp3` 转码自 Wikimedia Commons `File:Meow.ogg`（"My cat Silas meowing" by Dan Crosby，CC BY-SA 3.0）。
