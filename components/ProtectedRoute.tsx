
import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';

type ProtectedRouteProps = {
  children: React.ReactNode;
  requireVehicleSession?: boolean;
  requireAuth?: boolean;
};

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requireVehicleSession = false,
  requireAuth = false,
}) => {
  const [isValid, setIsValid] = useState<boolean | null>(null);

  useEffect(() => {
    const validate = () => {
      const token = sessionStorage.getItem('authToken');
      const vehicleNumber = sessionStorage.getItem('currentVehicleNumber');
      const logId = sessionStorage.getItem('currentLogId');

      // Auth check
      if (requireAuth && !token) {
        setIsValid(false);
        return;
      }

      // Vehicle session check
      if (requireVehicleSession) {
        if (!vehicleNumber || !logId) {
          setIsValid(false);
          return;
        }

        // Extra guard: validate structure
        if (vehicleNumber.length < 6 || isNaN(Number(logId))) {
          sessionStorage.removeItem('currentVehicleNumber');
          sessionStorage.removeItem('currentLogId');
          setIsValid(false);
          return;
        }
      }

      setIsValid(true);
    };

    validate();

    // Listen to storage changes across tabs
    window.addEventListener('storage', validate);

    return () => {
      window.removeEventListener('storage', validate);
    };
  }, [requireAuth, requireVehicleSession]);

  if (isValid === null) return null;

  if (!isValid) {
    // No auth token → always go to login
    // Has auth but no vehicle session → go back to vehicle entry
    const token = sessionStorage.getItem('authToken');
    return <Navigate to={!token ? '/login' : '/vehicle-entry'} replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
