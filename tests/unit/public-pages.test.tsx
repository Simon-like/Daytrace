import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

vi.mock("@/components/layout/top-nav", () => ({ TopNav: () => null }));
vi.mock("@/components/blog/command-search", () => ({
  CommandSearch: () => <button type="button">搜索公开文章</button>,
}));

import AboutPage from "../../src/app/about/page";
import NotFound from "../../src/app/not-found";

it("renders the about page with a subscription link and writing principles", () => {
  const html = renderToStaticMarkup(<AboutPage />);
  expect(html).toContain("关于有迹");
  expect(html).toContain("写作原则");
  expect(html).toContain('href="/rss.xml"');
  expect(html).not.toContain("github.com");
});

it("renders a generic 404 with public recovery actions", () => {
  const html = renderToStaticMarkup(<NotFound />);
  expect(html).toContain("没有找到这个页面");
  expect(html).toContain('href="/"');
  expect(html).toContain('href="/archive"');
  expect(html).toContain("搜索公开文章");
});
