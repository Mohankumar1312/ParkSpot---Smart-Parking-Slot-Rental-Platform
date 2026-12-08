import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Search from './pages/Search';
import SlotDetail from './pages/SlotDetail';
import { Login, Register } from './pages/Auth';
import MyBookings from './pages/MyBookings';
import Profile from './pages/Profile';
import OwnerDashboard from './pages/OwnerDashboard';
import OwnerEarnings from './pages/OwnerEarnings';
import NewListing from './pages/NewListing';
import BlockDates from './pages/BlockDates';
import ListingBookings from './pages/ListingBookings';
import AdminDashboard from './pages/AdminDashboard';
import './App.css';

const ProtectedRoute = ({ children, role }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="page-loading">Loading…</div>;
  if (!user) return <Navigate to="/login" />;
  if (role && user.role !== role && user.role !== 'admin') return <Navigate to="/" />;
  return children;
};

function AppRoutes() {
  return (
    <>
      <Navbar />
      <main>
        <Routes>
          {/* Public */}
          <Route path="/"          element={<Home />} />
          <Route path="/search"    element={<Search />} />
          <Route path="/slots/:id" element={<SlotDetail />} />
          <Route path="/login"     element={<Login />} />
          <Route path="/register"  element={<Register />} />

          {/* Driver */}
          <Route path="/bookings" element={<ProtectedRoute><MyBookings /></ProtectedRoute>} />
          <Route path="/profile"  element={<ProtectedRoute><Profile /></ProtectedRoute>} />

          {/* Owner */}
          <Route path="/owner/dashboard"
            element={<ProtectedRoute role="owner"><OwnerDashboard /></ProtectedRoute>} />
          <Route path="/owner/new-listing"
            element={<ProtectedRoute role="owner"><NewListing /></ProtectedRoute>} />
          <Route path="/owner/earnings"
            element={<ProtectedRoute role="owner"><OwnerEarnings /></ProtectedRoute>} />
          <Route path="/owner/listings/:id/bookings"
            element={<ProtectedRoute role="owner"><ListingBookings /></ProtectedRoute>} />
          <Route path="/owner/listings/:id/block-dates"
            element={<ProtectedRoute role="owner"><BlockDates /></ProtectedRoute>} />

          {/* Admin */}
          <Route path="/admin"
            element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
