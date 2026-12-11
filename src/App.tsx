import { useEffect } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useParams,
} from "react-router-dom";
import { useDemo } from "./lib/store";
import { AppShell } from "./components/shell";
import { ToastHost } from "./components/ui";
import { LoginPage } from "./pages/Login";
import { DashboardPage } from "./pages/Dashboard";
import { ChangesPage } from "./pages/Changes";
import { NewChangePage } from "./pages/NewChange";
import { ChangeDetailPage } from "./pages/ChangeDetail";
import { ItemsPage } from "./pages/Items";
import { ComponentDetailPage } from "./pages/ComponentDetail";
import { TasksPage } from "./pages/Tasks";
import { MyTasksPage } from "./pages/MyTasks";
import { TaskDetailPage } from "./pages/TaskDetail";
import { ImpactRegisterPage } from "./pages/ImpactRegister";
import { ReadinessDetailPage, ReadinessPage } from "./pages/Readiness";
import { ApprovalsPage } from "./pages/Approvals";
import { HistoryPage } from "./pages/History";
import { SettingsPage } from "./pages/Settings";

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname, search]);
  return null;
}

function ChangeDetailRoute() {
  const { code } = useParams();
  return <ChangeDetailPage code={code ?? ""} />;
}

function ComponentDetailRoute() {
  const { code } = useParams();
  return <ComponentDetailPage code={code ?? ""} />;
}

function TaskDetailRoute() {
  const { id } = useParams();
  return <TaskDetailPage taskId={id ?? ""} />;
}

function ReadinessDetailRoute() {
  const { id } = useParams();
  return <ReadinessDetailPage id={id ?? ""} />;
}

function AuthedRoutes() {
  const signedOut = useDemo((s) => s.signedOut);
  if (signedOut) return <LoginPage />;

  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<DashboardPage />} />
        <Route path="changes" element={<ChangesPage />} />
        <Route path="changes/new" element={<NewChangePage />} />
        <Route path="changes/:code" element={<ChangeDetailRoute />} />
        <Route path="components" element={<ItemsPage />} />
        <Route path="components/:code" element={<ComponentDetailRoute />} />
        <Route path="impact" element={<ImpactRegisterPage />} />
        <Route path="tasks" element={<TasksPage />} />
        <Route path="tasks/:id" element={<TaskDetailRoute />} />
        <Route path="my-tasks" element={<MyTasksPage />} />
        <Route path="readiness" element={<ReadinessPage />} />
        <Route path="readiness/:id" element={<ReadinessDetailRoute />} />
        <Route path="approvals" element={<ApprovalsPage />} />
        <Route path="history" element={<HistoryPage />} />
        <Route path="settings" element={<SettingsPage section="org" />} />
        <Route path="settings/people" element={<SettingsPage section="people" />} />
        <Route path="settings/policy" element={<SettingsPage section="policy" />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AuthedRoutes />
      <ToastHost />
    </BrowserRouter>
  );
}
