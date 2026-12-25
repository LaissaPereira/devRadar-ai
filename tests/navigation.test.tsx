import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";

const route = vi.hoisted(() => ({ pathname: "/saved" }));

vi.mock("next/navigation", () => ({
  usePathname: () => route.pathname,
}));

import Navigation from "../src/components/Navigation";

test("navigation exposes the active route to assistive technology", () => {
  route.pathname = "/saved";
  const html = renderToStaticMarkup(<Navigation />);

  expect(html).toMatch(/aria-label="Primary"/);
  expect(html).toMatch(
    /class="site-nav__link is-active" aria-current="page" href="\/saved"/,
  );
  expect(html.match(/aria-current="page"/g)).toHaveLength(1);
});

test("discovery detail routes keep Feed active", () => {
  route.pathname = "/discoveries/mcp-db";
  const html = renderToStaticMarkup(<Navigation />);

  expect(html).toMatch(
    /class="site-nav__link is-active" aria-current="page" href="\/feed"/,
  );
});
