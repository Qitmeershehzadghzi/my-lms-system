import { useEffect } from "react";
import { Navigate, Outlet, Route, Routes, useNavigate } from "react-router-dom";

import { useAuth } from "@/context/AuthContext";
import { homeForRole } from "@/utils/constants";
import { Loader } from "@/components/common/Loader";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { DashboardLayout } from "@/components/layout/DashboardLayout";

import Login from "@/pages/auth/Login";
import ChangePassword from "@/pages/auth/ChangePassword";
import ForgotPassword from "@/pages/auth/ForgotPassword";
import ResetPassword from "@/pages/auth/ResetPassword";

import StudentDashboard from "@/pages/student/Dashboard";
import MyAttendance from "@/pages/student/MyAttendance";
import StudentTimetable from "@/pages/student/Timetable";
import ClassContent from "@/pages/student/ClassContent";
import Homework from "@/pages/student/Homework";
import ExamResults from "@/pages/student/ExamResults";
import StudentWeakTopics from "@/pages/student/WeakTopics";
import MyQRCard from "@/pages/student/MyQRCard";
import StudentNotices from "@/pages/student/Notices";
import StudentLibrary from "@/pages/student/Library";
import { ProfilePage } from "@/pages/shared/ProfilePage";

import TeacherDashboard from "@/pages/teacher/Dashboard";
import MyClasses from "@/pages/teacher/MyClasses";
import TeacherTimetable from "@/pages/teacher/Timetable";
import UploadContent from "@/pages/teacher/UploadContent";
import PostHomework from "@/pages/teacher/PostHomework";
import GradeHomework from "@/pages/teacher/GradeHomework";
import MarkAttendance from "@/pages/teacher/MarkAttendance";
import EnterMarks from "@/pages/teacher/EnterMarks";
import TeacherMyAttendance from "@/pages/teacher/MyAttendance";
import LessonPlans from "@/pages/teacher/LessonPlans";
import TeacherNotices from "@/pages/teacher/Notices";
import TeacherMessages from "@/pages/teacher/Messages";
import TeacherWeakTopics from "@/pages/teacher/WeakTopics";
import TeacherSalarySlips from "@/pages/teacher/SalarySlips";

import ParentDashboard from "@/pages/parent/Dashboard";
import ChildAttendance from "@/pages/parent/ChildAttendance";
import ChildResults from "@/pages/parent/ChildResults";
import ParentChildWeakTopics from "@/pages/parent/ChildWeakTopics";
import FeeStatus from "@/pages/parent/FeeStatus";
import ParentNotices from "@/pages/parent/Notices";
import MessagesTeacher from "@/pages/parent/MessagesTeacher";
import ParentProfile from "@/pages/parent/Profile";

const APP_NAME = "[School Name]";

/** Sets the document title for a route (mirrors the old TanStack head meta). */
function PageTitle({ title, children }) {
  useEffect(() => {
    document.title = title;
  }, [title]);
  return children;
}

/** Root route — redirects to the signed-in user's portal home. */
function IndexRedirect() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    navigate(user ? homeForRole(user.role) : "/login");
  }, [user, loading, navigate]);

  return (
    <div className="min-h-screen bg-pattern">
      <Loader />
    </div>
  );
}

/** 404 page. */
function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-pattern px-4">
      <div className="max-w-md text-center">
        <h1 className="font-display text-7xl font-bold text-primary">404</h1>
        <p className="mt-2 text-sm text-muted-foreground">Page not found.</p>
        <a
          href="/"
          className="mt-6 inline-block rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          Go home
        </a>
      </div>
    </div>
  );
}

/** Role-guarded layout shells — mirrors the old per-role route trees. */
function StudentLayout() {
  return (
    <ProtectedRoute role="student">
      <DashboardLayout role="student">
        <Outlet />
      </DashboardLayout>
    </ProtectedRoute>
  );
}

function TeacherLayout() {
  return (
    <ProtectedRoute role="teacher">
      <DashboardLayout role="teacher">
        <Outlet />
      </DashboardLayout>
    </ProtectedRoute>
  );
}

function ParentLayout() {
  return (
    <ProtectedRoute role="parent">
      <DashboardLayout role="parent">
        <Outlet />
      </DashboardLayout>
    </ProtectedRoute>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<IndexRedirect />} />
      <Route path="/login" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/change-password" element={<ChangePassword />} />

      <Route path="/student" element={<StudentLayout />}>
        <Route index element={<Navigate to="/student/dashboard" replace />} />
        <Route
          path="dashboard"
          element={
            <PageTitle title={`Student Dashboard · ${APP_NAME}`}>
              <StudentDashboard />
            </PageTitle>
          }
        />
        <Route
          path="attendance"
          element={
            <PageTitle title={`My Attendance · ${APP_NAME}`}>
              <MyAttendance />
            </PageTitle>
          }
        />
        <Route
          path="timetable"
          element={
            <PageTitle title={`Timetable · ${APP_NAME}`}>
              <StudentTimetable />
            </PageTitle>
          }
        />
        <Route
          path="content"
          element={
            <PageTitle title={`Class Content · ${APP_NAME}`}>
              <ClassContent />
            </PageTitle>
          }
        />
        <Route
          path="homework"
          element={
            <PageTitle title={`Homework · ${APP_NAME}`}>
              <Homework />
            </PageTitle>
          }
        />
        <Route
          path="exam-results"
          element={
            <PageTitle title={`Exam Results · ${APP_NAME}`}>
              <ExamResults />
            </PageTitle>
          }
        />
        <Route
          path="weak-topics"
          element={
            <PageTitle title={`Weak-Topic Report · ${APP_NAME}`}>
              <StudentWeakTopics />
            </PageTitle>
          }
        />
        <Route
          path="qr"
          element={
            <PageTitle title={`My QR Card · ${APP_NAME}`}>
              <MyQRCard />
            </PageTitle>
          }
        />
        <Route
          path="notices"
          element={
            <PageTitle title={`Notices · ${APP_NAME}`}>
              <StudentNotices />
            </PageTitle>
          }
        />
        <Route
          path="library"
          element={
            <PageTitle title={`Library · ${APP_NAME}`}>
              <StudentLibrary />
            </PageTitle>
          }
        />
        <Route
          path="profile"
          element={
            <PageTitle title={`Profile · ${APP_NAME}`}>
              <ProfilePage subtitle="Your student information." />
            </PageTitle>
          }
        />
      </Route>

      <Route path="/teacher" element={<TeacherLayout />}>
        <Route index element={<Navigate to="/teacher/dashboard" replace />} />
        <Route
          path="dashboard"
          element={
            <PageTitle title={`Teacher Dashboard · ${APP_NAME}`}>
              <TeacherDashboard />
            </PageTitle>
          }
        />
        <Route
          path="classes"
          element={
            <PageTitle title={`My Classes · ${APP_NAME}`}>
              <MyClasses />
            </PageTitle>
          }
        />
        <Route
          path="timetable"
          element={
            <PageTitle title={`My Timetable · ${APP_NAME}`}>
              <TeacherTimetable />
            </PageTitle>
          }
        />
        <Route
          path="upload"
          element={
            <PageTitle title={`Upload Content · ${APP_NAME}`}>
              <UploadContent />
            </PageTitle>
          }
        />
        <Route
          path="homework"
          element={
            <PageTitle title={`Post Homework · ${APP_NAME}`}>
              <PostHomework />
            </PageTitle>
          }
        />
        <Route
          path="grade-homework"
          element={
            <PageTitle title={`Grade Homework · ${APP_NAME}`}>
              <GradeHomework />
            </PageTitle>
          }
        />
        <Route
          path="mark"
          element={
            <PageTitle title={`Mark Attendance · ${APP_NAME}`}>
              <MarkAttendance />
            </PageTitle>
          }
        />
        <Route
          path="marks"
          element={
            <PageTitle title={`Enter Marks · ${APP_NAME}`}>
              <EnterMarks />
            </PageTitle>
          }
        />
        <Route
          path="weak-topics"
          element={
            <PageTitle title={`Weak-Topic Reports · ${APP_NAME}`}>
              <TeacherWeakTopics />
            </PageTitle>
          }
        />
        <Route
          path="attendance"
          element={
            <PageTitle title={`My Attendance · ${APP_NAME}`}>
              <TeacherMyAttendance />
            </PageTitle>
          }
        />
        <Route
          path="lesson-plans"
          element={
            <PageTitle title={`Lesson Plans · ${APP_NAME}`}>
              <LessonPlans />
            </PageTitle>
          }
        />
        <Route
          path="notices"
          element={
            <PageTitle title={`Notices · ${APP_NAME}`}>
              <TeacherNotices />
            </PageTitle>
          }
        />
        <Route
          path="messages"
          element={
            <PageTitle title={`Messages · ${APP_NAME}`}>
              <TeacherMessages />
            </PageTitle>
          }
        />
        <Route
          path="salary-slips"
          element={
            <PageTitle title={`Salary Slips · ${APP_NAME}`}>
              <TeacherSalarySlips />
            </PageTitle>
          }
        />
        <Route
          path="profile"
          element={
            <PageTitle title={`Profile · ${APP_NAME}`}>
              <ProfilePage subtitle="Your teacher account information." />
            </PageTitle>
          }
        />
      </Route>

      <Route path="/parent" element={<ParentLayout />}>
        <Route index element={<Navigate to="/parent/dashboard" replace />} />
        <Route path="child/:id" element={<Navigate to="/parent/dashboard" replace />} />
        <Route path="child" element={<Navigate to="/parent/dashboard" replace />} />
        <Route
          path="dashboard"
          element={
            <PageTitle title={`Parent Dashboard · ${APP_NAME}`}>
              <ParentDashboard />
            </PageTitle>
          }
        />
        <Route
          path="child-attendance"
          element={
            <PageTitle title={`Child Attendance · ${APP_NAME}`}>
              <ChildAttendance />
            </PageTitle>
          }
        />
        <Route
          path="child-results"
          element={
            <PageTitle title={`Child Results · ${APP_NAME}`}>
              <ChildResults />
            </PageTitle>
          }
        />
        <Route
          path="child-weak-topics"
          element={
            <PageTitle title={`Child Weak-Topic Report · ${APP_NAME}`}>
              <ParentChildWeakTopics />
            </PageTitle>
          }
        />
        <Route
          path="fee-status"
          element={
            <PageTitle title={`Fee Status · ${APP_NAME}`}>
              <FeeStatus />
            </PageTitle>
          }
        />
        <Route
          path="notices"
          element={
            <PageTitle title={`Notices · ${APP_NAME}`}>
              <ParentNotices />
            </PageTitle>
          }
        />
        <Route
          path="messages"
          element={
            <PageTitle title={`Messages · ${APP_NAME}`}>
              <MessagesTeacher />
            </PageTitle>
          }
        />
        <Route
          path="profile"
          element={
            <PageTitle title={`Profile · ${APP_NAME}`}>
              <ParentProfile />
            </PageTitle>
          }
        />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
