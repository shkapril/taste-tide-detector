import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import CategorySelect from "./pages/CategorySelect";
import Quiz from "./pages/Quiz";
import CategoryResult from "./pages/CategoryResult";
import Results from "./pages/Results";
import Profile from "./pages/Profile";
import NotFound from "./pages/NotFound";
import Explore from "./pages/Explore";
import VenueDetail from "./pages/VenueDetail";
import { LanguageToggle } from "@/lib/i18n";
import { AccountProvider } from "@/components/AccountProvider";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      <AccountProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <LanguageToggle />
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/categories" element={<CategorySelect />} />
          <Route path="/quiz" element={<Quiz />} />
          <Route path="/category-result" element={<CategoryResult />} />
          <Route path="/results" element={<Results />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/explore/:venueId" element={<VenueDetail />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </TooltipProvider>
      </AccountProvider>
    </BrowserRouter>
  </QueryClientProvider>
);

export default App;
