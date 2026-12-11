/**
 * Route table. Add a page: create src/pages/X.tsx, then add a <Route> here
 * (and a nav link in components/Layout.tsx if it should be in the header).
 */
import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "./auth";
import Layout from "./components/Layout";
import About from "./pages/About";
import Admin from "./pages/Admin";
import ComingSoon from "./pages/ComingSoon";
import Viewer from "./pages/Viewer";
import Docs from "./pages/Docs";
import Faq from "./pages/Faq";
import ForgotPassword from "./pages/ForgotPassword";
import Home from "./pages/Home";
import Leaderboard from "./pages/Leaderboard";
import Join from "./pages/Join";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import Profile from "./pages/Profile";
import Schedule from "./pages/Schedule";
import Signup from "./pages/Signup";
import Submit from "./pages/Submit";
import Team from "./pages/Team";
import { REGISTRATIONS_OPEN } from "./flags";
import RegistrationsClosed from "./pages/RegistrationsClosed";
import VerifyEmail from "./pages/VerifyEmail";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

/** Teams are registered as part of signup; keep old /register-team links working. */
function RegisterTeamRedirect() {
  const { user } = useAuth();
  return <Navigate to={user ? "/team" : REGISTRATIONS_OPEN ? "/signup" : "/login"} replace />;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<Layout />}>
          {/* Public */}
          <Route index element={<Home />} />
          <Route path="about" element={<About />} />
          <Route path="rules" element={<Docs />} />
          <Route path="rules/:slug" element={<Docs />} />
          <Route path="docs" element={<Navigate to="/rules/bot-api" replace />} />
          <Route path="schedule" element={<Schedule />} />
          <Route path="faq" element={<Faq />} />
          <Route path="leaderboard" element={<Leaderboard />} />
          <Route path="matches/*" element={<ComingSoon what="Matches" />} />
          <Route path="viewer" element={<Viewer />} />

          {/* Auth */}
          <Route path="login" element={<Login />} />
          <Route path="signup" element={REGISTRATIONS_OPEN ? <Signup /> : <RegistrationsClosed />} />
          <Route path="join" element={REGISTRATIONS_OPEN ? <Join /> : <RegistrationsClosed />} />
          <Route path="forgot-password" element={<ForgotPassword />} />
          <Route path="verify-email" element={<VerifyEmail />} />

          {/* Signed-in (TODO: wrap in a <RequireAuth> guard once backend auth exists) */}
          <Route path="register-team" element={<RegisterTeamRedirect />} />
          <Route path="team" element={<Team />} />
          <Route path="submit" element={<Submit />} />
          <Route path="profile" element={<Profile />} />

          {/* Organisers (TODO: admin role guard) */}
          <Route path="admin" element={<Admin />} />

          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </>
  );
}
