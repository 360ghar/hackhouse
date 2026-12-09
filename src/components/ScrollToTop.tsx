import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

/**
 * Scrolls the window to the top whenever the route pathname changes.
 * Place inside <BrowserRouter>, above <Routes>.
 */
const ScrollToTop = () => {
  const { pathname } = useLocation();

  const previous = useRef(pathname);
  useEffect(() => {
    if (previous.current !== pathname) window.scrollTo(0, 0);
    previous.current = pathname;
  }, [pathname]);

  return null;
};

export default ScrollToTop;
