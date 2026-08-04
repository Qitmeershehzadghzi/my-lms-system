import { useEffect } from "react";
import { Navigate, Outlet, Route, Routes, useNavigate } from "react-router-dom";

import { useAuth } from "@/hooks/useAuth";
import { Loader } from "@/components/common/Loader";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { DashboardLayout } from "@/components/layout/DashboardLayout";

import { Login } from "@/pages/auth/Login";
import { RegisterSchool } from "@/pages/auth/RegisterSchool";
import { Dashboard } from "@/pages/Dashboard";
import { ManageClasses } from "@/pages/ManageClasses";
import { ManageContent } from "@/pages/ManageContent";
import { ExamSchedule } from "@/pages/ExamSchedule";
import { FeeCollection } from "@/pages/FeeCollection";
import { DueReports } from "@/pages/DueReports";
import { FeeStructure } from "@/pages/FeeStructure";
import { MeritList } from "@/pages/MeritList";
import { Notices } from "@/pages/Notices";
import { ManageParents } from "@/pages/ManageParents";
import { AttendanceReports } from "@/pages/AttendanceReports";
import { ResultsOverview } from "@/pages/ResultsOverview";
import { ScanAttendance } from "@/pages/ScanAttendance";
import { Settings } from "@/pages/Settings";
import { StaffAttendance } from "@/pages/StaffAttendance";
import { StaffLeave } from "@/pages/StaffLeave";
import { ManageStudents } from "@/pages/ManageStudents";
import { ManageTeachers } from "@/pages/ManageTeachers";
import { Timetable } from "@/pages/Timetable";

const APP_NAME = "School Admin Portal";

function PageTitle({ title, children }) {
  useEffect(() => {
    document.title = title;
  }, [title]);
  return children;
}

function IndexRedirect() {
  const { isAuthenticated, ready } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!ready) return;
    navigate(isAuthenticated ? "/dashboard" : "/login", { replace: true });
  }, [isAuthenticated, ready, navigate]);

  return (
    <div className="min-h-screen bg-muted/40 flex items-center justify-center">
      <Loader />
    </div>
  );
}

function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-primary">404</h1>
        <p className="mt-2 text-sm text-muted-foreground">Page not found.</p>
        <button
          onClick={() => window.location.href = "/"}
          className="mt-6 inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90"
        >
          Go home
        </button>
      </div>
    </div>
  );
}

function AppLayout() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <Outlet />
      </DashboardLayout>
    </ProtectedRoute>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<IndexRedirect />} />
      <Route path="/register-school" element={<PageTitle title={`Create school workspace — ${APP_NAME}`}><RegisterSchool /></PageTitle>} />
      <Route path="/login" element={
        <PageTitle title={`Login — ${APP_NAME}`}>
          <Login />
        </PageTitle>
      } />

      <Route element={<AppLayout />}>
        <Route path="/dashboard" element={
          <PageTitle title={`Dashboard — ${APP_NAME}`}>
            <Dashboard />
          </PageTitle>
        } />
        <Route path="/classes" element={
          <PageTitle title={`Classes — ${APP_NAME}`}>
            <ManageClasses />
          </PageTitle>
        } />
        <Route path="/content" element={
          <PageTitle title={`Content Library — ${APP_NAME}`}>
            <ManageContent />
          </PageTitle>
        } />
        <Route path="/exams" element={
          <PageTitle title={`Exam Schedule — ${APP_NAME}`}>
            <ExamSchedule />
          </PageTitle>
        } />
        <Route path="/fees/collection" element={
          <PageTitle title={`Fee Collection — ${APP_NAME}`}>
            <FeeCollection />
          </PageTitle>
        } />
        <Route path="/fees/due" element={
          <PageTitle title={`Due Reports — ${APP_NAME}`}>
            <DueReports />
          </PageTitle>
        } />
        <Route path="/fees/structure" element={
          <PageTitle title={`Fee Structure — ${APP_NAME}`}>
            <FeeStructure />
          </PageTitle>
        } />
        <Route path="/merit" element={
          <PageTitle title={`Merit List — ${APP_NAME}`}>
            <MeritList />
          </PageTitle>
        } />
        <Route path="/notices" element={
          <PageTitle title={`Notices — ${APP_NAME}`}>
            <Notices />
          </PageTitle>
        } />
        <Route path="/parents" element={
          <PageTitle title={`Parents — ${APP_NAME}`}>
            <ManageParents />
          </PageTitle>
        } />
        <Route path="/reports" element={
          <PageTitle title={`Attendance Reports — ${APP_NAME}`}>
            <AttendanceReports />
          </PageTitle>
        } />
        <Route path="/results" element={
          <PageTitle title={`Exam Results — ${APP_NAME}`}>
            <ResultsOverview />
          </PageTitle>
        } />
        <Route path="/scan" element={
          <PageTitle title={`Scan Attendance — ${APP_NAME}`}>
            <ScanAttendance />
          </PageTitle>
        } />
        <Route path="/settings" element={
          <PageTitle title={`Settings — ${APP_NAME}`}>
            <Settings />
          </PageTitle>
        } />
        <Route path="/staff/attendance" element={
          <PageTitle title={`Staff Attendance — ${APP_NAME}`}>
            <StaffAttendance />
          </PageTitle>
        } />
        <Route path="/staff/leave" element={
          <PageTitle title={`Leave Requests — ${APP_NAME}`}>
            <StaffLeave />
          </PageTitle>
        } />
        <Route path="/students" element={
          <PageTitle title={`Students — ${APP_NAME}`}>
            <ManageStudents />
          </PageTitle>
        } />
        <Route path="/teachers" element={
          <PageTitle title={`Teachers — ${APP_NAME}`}>
            <ManageTeachers />
          </PageTitle>
        } />
        <Route path="/timetable" element={
          <PageTitle title={`Timetable — ${APP_NAME}`}>
            <Timetable />
          </PageTitle>
        } />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
