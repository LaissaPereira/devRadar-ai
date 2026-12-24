import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import Home from "../src/app/page";

test("the home page introduces DevRadar AI with a main heading", () => {
  const html = renderToStaticMarkup(<Home />);

  expect(html).toMatch(/<h1[^>]*>DevRadar AI<\/h1>/);
});