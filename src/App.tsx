import { lazy, Suspense, useEffect } from "react";
import { HashRouter, Navigate, Route, Routes } from "react-router";
import { Header } from "./components/Header";
import { requestPersistentStorage } from "./db/db";
import { todayKey } from "./lib/date";
import { initSync } from "./sync/state";
import { AllView } from "./views/all/AllView";

// The editor is the heaviest dependency; load it only for the day view.
const DayView = lazy(() => import("./views/day/DayView").then((m) => ({ default: m.DayView })));

function TodayRedirect() {
  return <Navigate to={`/dia/${todayKey()}`} replace />;
}

export default function App() {
  useEffect(() => {
    void requestPersistentStorage();
    void initSync();
  }, []);

  // Hash routing keeps the app a set of static files with no server rewrites.
  return (
    <HashRouter>
      <Header />
      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<TodayRedirect />} />
          <Route path="/dia/:date" element={<DayView />} />
          <Route path="/todos" element={<AllView />} />
          <Route path="*" element={<TodayRedirect />} />
        </Routes>
      </Suspense>
    </HashRouter>
  );
}
