export const siteConfig = {
  name: "有迹",
  englishName: "Daytrace",
  description: "记录技术实践、生活经验与随想。",
  about: {
    intro: "你好，我是有迹的作者。我在这里整理技术实践、厨房里的尝试和日常随想，留给自己以后查阅，也分享给碰到类似问题的人。",
    principles: [
      "技术笔记写下复现条件和排查过程，方便下次从有用的线索继续。",
      "生活记录保留当时的配方、火候和调整，做过几次就记几次。",
      "后来改了主意，就加一段带日期的补充，留住当时的原话。",
    ],
    githubUrl: undefined as string | undefined,
  },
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
