---
id: "hand-brew-v60-curve"
title: "手冲 V60 三段注水记录：从过萃发苦到甜感干净"
category: "life"
date: "2026-12-05"
updatedAt: "2026-12-09"
visibility: "public"
status: "published"
pinned: false
tags: ["手冲咖啡", "V60", "日常实验"]
summary: "记录 15g 中浅烘豆在 V60 上的水温、研磨度与三段注水节奏，附可直接复用的冲煮参数表。"
cover: "./v60-pour-curve.svg"
related: ["digital-garden-notes"]
revisions:
  - date: "2026-12-09"
    note: "换用新一批哥伦比亚水洗后，把水温从 92°C 下调到 90°C，尾段涩感明显减少。"
---

之前在家冲手冲总是凭感觉倒水，同一包豆子前一天还带着柑橘酸甜，第二天就冲出木头般的苦涩。后来把水温、粉水比和分段节点记下来对照，才发现问题几乎全出在**后段水流太急、总萃取时间拖过了 2 分 30 秒**。

![手冲 V60 三段注水曲线图](./v60-pour-curve.svg)

## 一、稳定复现的三组对比记录

下面是我用同一支中浅烘埃塞水洗豆做的三次微调，参考了 [James Hoffmann 的 V60 冲煮思路](https://www.youtube.com/watch?v=1oB1oEuPAJM) 并按单人杯量做了简化：

| 次数 | 粉量 / 水量 | 水温 | 总时长 | 入口风味与体感 |
| --- | --- | --- | --- | --- |
| 第 1 次 | 15g / 240g | 94°C | 2:38 | 前段花香弱，后段明显干涩发苦 |
| 第 2 次 | 15g / 225g | 91°C | 2:08 | 柑橘酸质明亮，余韵干净偏甜 |
| 第 3 次 | 15g / 225g | 89°C | 1:52 | 顺口但略显单薄，甜度没完全出来 |

> [!NOTE]
> 滤杯提前用热水充分温杯并浸湿滤纸，不仅能去掉纸味，还能避免前 30 秒焖蒸时温度掉得太快。

## 二、冲煮前检查清单

- [x] 滤纸接缝沿虚线折好并贴紧 V60 肋骨
- [x] 研磨度调至类似细白砂糖，轻拍粉床保持水平
- [x] 电子秤归零，准备好计时器

如果习惯用冲煮计时 App（如 Beanconqueror）导入配方，可以直接保存下面这份 JSON 参数：

```json
{
  "brewer": "Hario V60 01",
  "doseGrams": 15,
  "waterGrams": 225,
  "temperatureCelsius": 91,
  "steps": [
    { "label": "焖蒸", "startSec": 0, "targetGrams": 30 },
    { "label": "二段绕圈", "startSec": 35, "targetGrams": 130 },
    { "label": "中心收尾", "startSec": 70, "targetGrams": 225 }
  ]
}
```

## 三、最值得记住的小习惯

最后一段注水到 225g 后，轻轻顺时针摇晃滤杯一圈，让挂在滤纸壁上的细粉回到粉床里。液面下降会更平整，几乎每次都能得到一杯干净不杂的日常咖啡。
