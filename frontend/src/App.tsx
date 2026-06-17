import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ClientProvider } from './context/ClientContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import ExecutiveDashboard from './pages/ExecutiveDashboard';
import TrafficDashboard from './pages/TrafficDashboard';
import SeoDashboard from './pages/SeoDashboard';
import WhatsappDashboard from './pages/WhatsappDashboard';
import Clients from './pages/Clients';
import Integrations from './pages/Integrations';
import Reports from './pages/Reports';
import Admin from './pages/Admin';

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ClientProvider>
          <Routes>
            {/* Public Auth Routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Protected Multi-Tenant Layout Routes */}
            <Route path="/" element={<Layout />}>
              <Route index element={<ExecutiveDashboard />} />
              <Route path="traffic" element={<TrafficDashboard />} />
              <Route path="seo" element={<SeoDashboard />} />
              <Route path="whatsapp" element={<WhatsappDashboard />} />
              <Route path="clients" element={<Clients />} />
              <Route path="integrations" element={<Integrations />} />
              <Route path="reports" element={<Reports />} />
              <Route path="admin" element={<Admin />} />
            </Route>

            {/* Redirection fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ClientProvider>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
