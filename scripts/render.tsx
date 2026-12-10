import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import type { HelmetServerState } from "react-helmet-async";
import App from "../src/App";

export function render(path: string) {
  const context = {} as { helmet: HelmetServerState };
  const body = renderToString(
    <StaticRouter location={path}>
      <App helmetContext={context} />
    </StaticRouter>,
  );
  const { title, meta, link, script } = context.helmet;
  return { head: [title, meta, link, script].join("\n"), body };
}
