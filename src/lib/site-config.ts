export const siteConfig = {
  name: "有迹",
  englishName: "Daytrace",
  description: "记录技术实践、生活经验与随想。",
  welcome: {
    title: "你好，欢迎来到有迹",
    intro: "这里收着我的技术笔记、厨房实验和一些随想。记下做过的事，也记下后来想到的办法。",
    interests: [
      { label: "技术实践", variant: "tech" },
      { label: "日常下厨", variant: "life" },
      { label: "散步与随想", variant: "reflection" },
    ],
  },
  now: {
    title: "最近在忙",
    detail: "给旧笔记安个新家，顺手补上当时漏写的排查过程。",
  },
  listening: {
    title: "最近在听",
    detail: "坂本龙一 · Bibo no Aozora",
  },
  kitchen: {
    title: "厨房最新",
    detail: "番茄鸡蛋最后回锅，留一点软嫩。",
  },
} as const;
