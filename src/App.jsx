import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/auth.jsx';
import { ToastProvider } from './components/ui.jsx';
import { LangProvider, useLang } from './lib/i18n.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Overview from './pages/Overview.jsx';
import Products from './pages/Products.jsx';
import Stock from './pages/Stock.jsx';
import NewSale from './pages/NewSale.jsx';
import Orders from './pages/Orders.jsx';
import Retailers from './pages/Retailers.jsx';
import MySales from './pages/MySales.jsx';
import DailyReports from './pages/DailyReports.jsx';
import MonthlyReports from './pages/MonthlyReports.jsx';
import Staff from './pages/Staff.jsx';
import Settings from './pages/Settings.jsx';

function Protected() {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-10 text-center text-slate-500">Loading…</div>;
  return user ? <Layout /> : <Navigate to="/login" replace />;
}
const Admin = ({ children }) => (useAuth().user.role === 'admin' ? children : <Navigate to="/" replace />);

function KeyedRoutes() {
  const { lang } = useLang(); // remount pages when the language changes
  return (
    <Routes key={lang}>
      <Route path="/login" element={<Login />} />
      <Route element={<Protected />}>
        <Route index element={<Overview />} />
        <Route path="products" element={<Admin><Products /></Admin>} />
        <Route path="stock" element={<Stock />} />
        <Route path="sale" element={<NewSale />} />
        <Route path="orders" element={<Orders />} />
        <Route path="retailers" element={<Retailers />} />
        <Route path="my-sales" element={<MySales />} />
        <Route path="daily" element={<Admin><DailyReports /></Admin>} />
        <Route path="monthly" element={<Admin><MonthlyReports /></Admin>} />
        <Route path="staff" element={<Admin><Staff /></Admin>} />
        <Route path="settings" element={<Admin><Settings /></Admin>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <LangProvider>
      <ToastProvider>
        <AuthProvider>
          <KeyedRoutes />
        </AuthProvider>
      </ToastProvider>
      </LangProvider>
    </BrowserRouter>
  );
}
