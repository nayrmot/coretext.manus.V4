import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Cases from "./pages/Cases";
import Documents from "./pages/Documents";
import Queue from "./pages/Queue";
import Email from "./pages/Email";
import Users from "./pages/Users";
import Settings from "./pages/Settings";
import CaseDetail from "./pages/CaseDetail";
import AuditLog from "./pages/AuditLog";
import Profile from "./pages/Profile";
import Folders from "./pages/Folders";
import Providers from "./pages/Providers";

function Router() {
  // make sure to consider if you need authentication for certain routes
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route path={"/cases"} component={Cases} />
      <Route path="/cases/:id" component={CaseDetail} />
      <Route path={"/documents"} component={Documents} />
      <Route path={"/folders"} component={Folders} />
      <Route path={"/providers"} component={Providers} />
      <Route path={"/queue"} component={Queue} />
      <Route path={"/email"} component={Email} />
      <Route path={"/users"} component={Users} />
       <Route path={"/audit-log"} component={AuditLog} />
      <Route path={"/profile"} component={Profile} />
      <Route path={"/settings"} component={Settings} />
      <Route path={"/404"} component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

// NOTE: About Theme
// - First choose a default theme according to your design style (dark or light bg), than change color palette in index.css
//   to keep consistent foreground/background color across components
// - If you want to make theme switchable, pass `switchable` ThemeProvider and use `useTheme` hook

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider
        defaultTheme="light"
        // switchable
      >
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
