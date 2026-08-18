import { useEffect } from "react";
import { Navigate, Outlet, Route, Routes, useNavigate } from "react-router-dom";

import { useAuth } from "@/hooks/useAuth";
import { Loader } from "@/components/common/Loader";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { DashboardLayout } from "@/components/layout/DashboardLayout";

import { Login } from "@/pages/auth/Login";
import { Register } from "@/pages/auth/Register";
import { ApprovalPending } from "@/pages/auth/ApprovalPending";
import { ChangePassword } from "@/pages/auth/ChangePassword";
import { ForgotPassword } from "@/pages/auth/ForgotPassword";
import { ResetPassword } from "@/pages/auth/ResetPassword";
import { CreateSchool } from "@/pages/CreateSchool";
import { Dashboard } from "@/pages/Dashboard";
import { ManageClasses } from "@/pages/ManageClasses";
import { ManageContent } from "@/pages/ManageContent";
import { ExamSchedule } from "@/pages/ExamSchedule";
import { FeeCollection } from "@/pages/FeeCollection";
import { FeeChallans } from "@/pages/FeeChallans";
import { DueReports } from "@/pages/DueReports";
import { FeeStructure } from "@/pages/FeeStructure";
import { ManageExpenses } from "@/pages/ManageExpenses";
import { ManagePayroll } from "@/pages/ManagePayroll";
import { ManageBooks } from "@/pages/ManageBooks";
import { FinancialReports } from "@/pages/FinancialReports";
import { MeritList } from "@/pages/MeritList";
import { Notices } from "@/pages/Notices";
import { ManageParents } from "@/pages/ManageParents";
import { AttendanceReports } from "@/pages/AttendanceReports";
import { ResultsOverview } from "@/pages/ResultsOverview";
import { ScanAttendance } from "@/pages/ScanAttendance";
import { Settings } from "@/pages/Settings";
import { InstituteProfile } from "@/pages/InstituteProfile";
import { StaffAttendance } from "@/pages/StaffAttendance";
import { StaffLeave } from "@/pages/StaffLeave";
import { ManageStudents } from "@/pages/ManageStudents";
import { ManageTeachers } from "@/pages/ManageTeachers";
import { ManagePrincipals } from "@/pages/ManagePrincipals";
import { ManageCampuses } from "@/pages/ManageCampuses";
import { CampusOverview } from "@/pages/CampusOverview";
import { Timetable } from "@/pages/Timetable";

const APP_NAME = "School Admin Portal";

function PageTitle({ title, children }) {
  useEffect(() => {
    document.title = title;
  }, [title]);
  return children;
}

function IndexRedirect() {
  const { isAuthenticated, ready, admin } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!ready) return;
    if (!isAuthenticated) {
      navigate("/login", { replace: true });
      return;
    }
    // A pending admin only sees the approval-pending screen until approved.
    if (admin?.approvalStatus === "pending") {
      navigate("/approval-pending", { replace: true });
      return;
    }
    // All authenticated users go to /dashboard (role-aware content is shown there).
    navigate("/dashboard", { replace: true });
  }, [isAuthenticated, ready, admin, navigate]);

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
          onClick={() => (window.location.href = "/")}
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

function AdminOnly({ children }) {
  const { admin, isAuthenticated, ready } = useAuth();
  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader />
      </div>
    );
  }
  const role = (admin?.role || "").toLowerCase().replace(/\s+/g, "");
  const isAdminOrSuper = isAuthenticated && (role === "admin" || role === "superadmin");
  if (!isAdminOrSuper) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<IndexRedirect />} />
      <Route
        path="/register"
        element={
          <PageTitle title={`Register school account — ${APP_NAME}`}>
            <Register />
          </PageTitle>
        }
      />
      <Route
        path="/approval-pending"
        element={
          <PageTitle title={`Approval pending — ${APP_NAME}`}>
            <ApprovalPending />
          </PageTitle>
        }
      />
      <Route
        path="/login"
        element={
          <PageTitle title={`Login — ${APP_NAME}`}>
            <Login />
          </PageTitle>
        }
      />
      <Route
        path="/forgot-password"
        element={
          <PageTitle title={`Forgot password — ${APP_NAME}`}>
            <ForgotPassword />
          </PageTitle>
        }
      />
      <Route
        path="/reset-password"
        element={
          <PageTitle title={`Reset password — ${APP_NAME}`}>
            <ResetPassword />
          </PageTitle>
        }
      />
      <Route
        path="/change-password"
        element={
          <PageTitle title={`Change password — ${APP_NAME}`}>
            <ChangePassword />
          </PageTitle>
        }
      />

      <Route element={<AppLayout />}>
        <Route
          path="/create-school"
          element={
            <PageTitle title={`Create School — ${APP_NAME}`}>
              <CreateSchool />
            </PageTitle>
          }
        />
        <Route
          path="/dashboard"
          element={
            <PageTitle title={`Dashboard — ${APP_NAME}`}>
              <Dashboard />
            </PageTitle>
          }
        />
        <Route
          path="/campuses"
          element={
            <AdminOnly>
              <PageTitle title={`Manage Campuses — ${APP_NAME}`}>
                <ManageCampuses />
              </PageTitle>
            </AdminOnly>
          }
        />
        <Route
          path="/campus-overview"
          element={
            <AdminOnly>
              <PageTitle title={`Campus Overview — ${APP_NAME}`}>
                <CampusOverview />
              </PageTitle>
            </AdminOnly>
          }
        />
        <Route
          path="/classes"
          element={
            <PageTitle title={`Classes — ${APP_NAME}`}>
              <ManageClasses />
            </PageTitle>
          }
        />
        <Route
          path="/content"
          element={
            <PageTitle title={`Content Library — ${APP_NAME}`}>
              <ManageContent />
            </PageTitle>
          }
        />
        <Route
          path="/exams"
          element={
            <PageTitle title={`Exam Schedule — ${APP_NAME}`}>
              <ExamSchedule />
            </PageTitle>
          }
        />
        <Route
          path="/fees/challans"
          element={
            <PageTitle title={`Monthly Challans — ${APP_NAME}`}>
              <FeeChallans />
            </PageTitle>
          }
        />
        <Route
          path="/fees/collection"
          element={
            <PageTitle title={`Fee Collection — ${APP_NAME}`}>
              <FeeCollection />
            </PageTitle>
          }
        />
        <Route
          path="/fees/due"
          element={
            <PageTitle title={`Due Reports — ${APP_NAME}`}>
              <DueReports />
            </PageTitle>
          }
        />
        <Route
          path="/fees/structure"
          element={
            <PageTitle title={`Fee Structure — ${APP_NAME}`}>
              <FeeStructure />
            </PageTitle>
          }
        />
        <Route
          path="/expenses"
          element={
            <PageTitle title={`Expense Management — ${APP_NAME}`}>
              <ManageExpenses />
            </PageTitle>
          }
        />
        <Route
          path="/staff/payroll"
          element={
            <PageTitle title={`Staff Payroll — ${APP_NAME}`}>
              <ManagePayroll />
            </PageTitle>
          }
        />
        <Route
          path="/library/books"
          element={
            <PageTitle title={`Library Management — ${APP_NAME}`}>
              <ManageBooks />
            </PageTitle>
          }
        />
        <Route
          path="/reports/financial"
          element={
            <PageTitle title={`Financial Reports — ${APP_NAME}`}>
              <FinancialReports />
            </PageTitle>
          }
        />
        <Route
          path="/merit"
          element={
            <PageTitle title={`Merit List — ${APP_NAME}`}>
              <MeritList />
            </PageTitle>
          }
        />
        <Route
          path="/notices"
          element={
            <PageTitle title={`Notices — ${APP_NAME}`}>
              <Notices />
            </PageTitle>
          }
        />
        <Route
          path="/parents"
          element={
            <PageTitle title={`Parents — ${APP_NAME}`}>
              <ManageParents />
            </PageTitle>
          }
        />
        <Route
          path="/reports"
          element={
            <PageTitle title={`Attendance Reports — ${APP_NAME}`}>
              <AttendanceReports />
            </PageTitle>
          }
        />
        <Route
          path="/results"
          element={
            <PageTitle title={`Exam Results — ${APP_NAME}`}>
              <ResultsOverview />
            </PageTitle>
          }
        />
        <Route
          path="/scan"
          element={
            <PageTitle title={`Scan Attendance — ${APP_NAME}`}>
              <ScanAttendance />
            </PageTitle>
          }
        />
        <Route
          path="/institute-profile"
          element={
            <PageTitle title={`Institute Profile — ${APP_NAME}`}>
              <InstituteProfile />
            </PageTitle>
          }
        />
        <Route
          path="/settings"
          element={
            <PageTitle title={`Settings — ${APP_NAME}`}>
              <Settings />
            </PageTitle>
          }
        />
        <Route
          path="/staff/attendance"
          element={
            <PageTitle title={`Staff Attendance — ${APP_NAME}`}>
              <StaffAttendance />
            </PageTitle>
          }
        />
        <Route
          path="/staff/leave"
          element={
            <PageTitle title={`Leave Requests — ${APP_NAME}`}>
              <StaffLeave />
            </PageTitle>
          }
        />
        <Route
          path="/students"
          element={
            <PageTitle title={`Students — ${APP_NAME}`}>
              <ManageStudents />
            </PageTitle>
          }
        />
        <Route
          path="/teachers"
          element={
            <PageTitle title={`Teachers — ${APP_NAME}`}>
              <ManageTeachers />
            </PageTitle>
          }
        />
        <Route
          path="/principals"
          element={
            <AdminOnly>
              <PageTitle title={`Manage Principals — ${APP_NAME}`}>
                <ManagePrincipals />
              </PageTitle>
            </AdminOnly>
          }
        />
        <Route
          path="/timetable"
          element={
            <PageTitle title={`Timetable — ${APP_NAME}`}>
              <Timetable />
            </PageTitle>
          }
        />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
