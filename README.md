# 3D 圆锥摆 Remotion 动画

这是一个 Remotion + Three.js 制作的 3D 圆锥摆动画项目。

动画展示内容：

- 3D 圆锥摆运动轨迹
- 角速度随时间缓慢增大
- 半径、摆角、切向速度、张力和向心力指标
- `T`、`mg`、`mω²r` 受力分析
- 本地网页播放器

## 本地运行

```bash
npm install
npm run start
```

## 渲染视频

```bash
npm run render
```

渲染输出：

```text
out/conical-pendulum.mp4
```

## 网页预览

```bash
node serve-viewer.mjs
```

然后打开：

```text
http://127.0.0.1:4173/
```
