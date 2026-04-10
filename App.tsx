import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import VehicleEntry from './pwa/pages/VehicleEntry';
import VerifyDetails from './pwa/pages/VerifyDetails';
import Success from './pwa/pages/Success';
import History from './pwa/pages/History';
import Login from './pwa/pages/Login';
import ProtectedRoute from './components/ProtectedRoute';
import OfflineBanner from './components/OfflineBanner';

import TrafficViolationPage from './pwa/pages/TrafficViolationPage';
import CaptchaPage from './pwa/pages/CaptchaPage';
import TicketsPage from './pwa/pages/TicketsPage';

// Redirects to /vehicle-entry if logged in, otherwise /login
const AuthRedirect: React.FC = () => {
  const token = sessionStorage.getItem('authToken');
  return <Navigate to={token ? '/vehicle-entry' : '/login'} replace />;
};

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <OfflineBanner />

      <Routes>
        {/* Public */}
        <Route path="/login" element={<Login />} />

        {/* Vehicle Entry — requires auth */}
        <Route
          path="/vehicle-entry"
          element={
            <ProtectedRoute requireAuth>
              <VehicleEntry />
            </ProtectedRoute>
          }
        />

        {/* Captcha Step */}
        <Route
          path="/captcha"
          element={
            <ProtectedRoute requireVehicleSession>
              <CaptchaPage />
            </ProtectedRoute>
          }
        />

        {/* Traffic Violation Step */}
        <Route
          path="/traffic-violation"
          element={
            <ProtectedRoute requireVehicleSession>
              <TrafficViolationPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/verify"
          element={
            <ProtectedRoute requireVehicleSession>
              <VerifyDetails />
            </ProtectedRoute>
          }
        />

        <Route
          path="/success"
          element={
            <ProtectedRoute requireVehicleSession>
              <Success />
            </ProtectedRoute>
          }
        />

        <Route
          path="/history"
          element={
            <ProtectedRoute requireAuth>
              <History />
            </ProtectedRoute>
          }
        />

        <Route
          path="/tickets"
          element={
            <ProtectedRoute requireAuth>
              <TicketsPage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<AuthRedirect />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
