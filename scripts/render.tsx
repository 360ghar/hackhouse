import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import { HelmetProvider, type HelmetServerState } from "react-helmet-async";
import { PageRoutes } from "../src/App";

export function render(path: string) {
  const context = {} as { helmet: HelmetServerState };
  const body = renderToString(
    <HelmetProvider context={context}>
      <StaticRouter location={path}>
        <a href="#main-content" className="skip-to-content">Skip to content</a>
        <PageRoutes />
      </StaticRouter>
    </HelmetProvider>,
  );
  const { title, meta, link, script } = context.helmet;
  return { head: [title, meta, link, script].join("\n"), body };
}
