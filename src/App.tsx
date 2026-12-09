import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Routes, Route } from "react-router-dom";
import { HelmetProvider, type HelmetServerState } from "react-helmet-async";
import Index from "./pages/Index";
import Blog from "./pages/Blog";
import BlogPost from "./pages/BlogPost";
import CoLivingGurgaon from "./pages/CoLivingGurgaon";
import HackerHouseIndia from "./pages/HackerHouseIndia";
import Pricing from "./pages/Pricing";
import NotFound from "./pages/NotFound";
import ScrollToTop from "@/components/ScrollToTop";

const queryClient = new QueryClient();

const PageRoutes = () => (
  <Routes>
    <Route path="/" element={<Index />} />
    <Route path="/blog" element={<Blog />} />
    <Route path="/blog/:slug" element={<BlogPost />} />
    <Route path="/co-living-gurgaon" element={<CoLivingGurgaon />} />
    <Route path="/hacker-house-india" element={<HackerHouseIndia />} />
    <Route path="/pricing" element={<Pricing />} />
    {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
    <Route path="*" element={<NotFound />} />
  </Routes>
);

const App = ({ helmetContext }: { helmetContext?: { helmet: HelmetServerState } }) => (
  <QueryClientProvider client={queryClient}>
    <HelmetProvider context={helmetContext}>
      <a href="#main-content" className="skip-to-content">
        Skip to content
      </a>
      <TooltipProvider>
        <Sonner />
        <ScrollToTop />
        <PageRoutes />
      </TooltipProvider>
    </HelmetProvider>
  </QueryClientProvider>
);

export default App;
