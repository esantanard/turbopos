import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import OperationsSection from '../components/admin/OperationsSection.jsx';
import OverviewSection from '../components/admin/OverviewSection.jsx';
import ProductsSection from '../components/admin/ProductsSection.jsx';
import ReportsSection from '../components/admin/ReportsSection.jsx';
import SettingsSection from '../components/admin/SettingsSection.jsx';
import TeamSection from '../components/admin/TeamSection.jsx';
import AdminPage from '../pages/AdminPage.jsx';
import ForgotPasswordPage from '../pages/ForgotPasswordPage.jsx';
import LoginPage from '../pages/LoginPage.jsx';
import PosPage from '../pages/PosPage.jsx';
import RegisterPage from '../pages/RegisterPage.jsx';
import ResetPasswordPage from '../pages/ResetPasswordPage.jsx';
import VerifyAccountPage from '../pages/VerifyAccountPage.jsx';
import AdminRoute from './AdminRoute.jsx';
import GuestRoute from './GuestRoute.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<GuestRoute />}>
          <Route path="/auth/login" element={<LoginPage />} />
          <Route path="/auth/register" element={<RegisterPage />} />
          <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />
        </Route>
        <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
        <Route path="/auth/verify" element={<VerifyAccountPage />} />
        <Route path="/app/pos" element={<ProtectedRoute />}>
          <Route index element={<PosPage />} />
          <Route path="*" element={<Navigate to="/app/pos" replace />} />
        </Route>
        <Route path="/app/admin" element={<ProtectedRoute />}>
          <Route element={<AdminRoute />}>
            <Route element={<AdminPage />}>
              <Route index element={<OverviewSection />} />
              <Route path="productos" element={<ProductsSection />} />
              <Route path="equipo" element={<TeamSection />} />
              <Route path="operacion" element={<OperationsSection />} />
              <Route path="reportes" element={<ReportsSection />} />
              <Route path="configuracion" element={<SettingsSection />} />
              <Route path="*" element={<Navigate to="/app/admin" replace />} />
            </Route>
          </Route>
        </Route>
        <Route path="/auth" element={<Navigate to="/auth/login" replace />} />
        <Route path="/" element={<Navigate to="/auth/login" replace />} />
        <Route path="*" element={<Navigate to="/auth/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
