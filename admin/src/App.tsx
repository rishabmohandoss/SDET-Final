import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth';
import { DemoPanel } from './components/DemoPanel';
import { Layout } from './components/Layout';
import { Toaster } from './components/ui';
import { Apis } from './pages/Apis';
import { Audit } from './pages/Audit';
import { Dashboard } from './pages/Dashboard';
import { History } from './pages/History';
import { Push } from './pages/Push';
import { SettingsPage } from './pages/Settings';
import { SignIn } from './pages/SignIn';
import { Trips } from './pages/Trips';
import { Users } from './pages/Users';

const Guard = () => { const { session } = useAuth(); return session ? <Layout /> : <Navigate to="/signin" replace />; };

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/signin" element={<SignIn />} />
        <Route element={<Guard />}>
          <Route index element={<Dashboard />} />
          <Route path="audit" element={<Audit />} />
          <Route path="users" element={<Users />} />
          <Route path="trips" element={<Trips />} />
          <Route path="push" element={<Push />} />
          <Route path="apis" element={<Apis />} />
          <Route path="notifications" element={<History />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <DemoPanel />
      <Toaster />
    </AuthProvider>
  );
}
