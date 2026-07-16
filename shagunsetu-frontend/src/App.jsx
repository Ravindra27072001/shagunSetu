import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom';
import PrivateRoute from './components/PrivateRoute.jsx';
import AccessView from './pages/AccessView.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import CreateEvent from './pages/CreateEvent.jsx';
import Dashboard from './pages/Dashboard.jsx';
import GuestPage from './pages/GuestPage.jsx';
import Home from './pages/Home.jsx';
import MyEvents from './pages/MyEvents.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Success from './pages/Success.jsx';

function PayRedirect() {
  const { eventId } = useParams();
  return <Navigate to={`/event/${eventId}`} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/home" replace />} />
        <Route path="/home" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/my-events"
          element={
            <PrivateRoute>
              <MyEvents />
            </PrivateRoute>
          }
        />
        <Route
          path="/create"
          element={
            <PrivateRoute>
              <CreateEvent />
            </PrivateRoute>
          }
        />
        <Route
          path="/dashboard/:eventId"
          element={
            <PrivateRoute>
              <Dashboard />
            </PrivateRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <PrivateRoute adminOnly>
              <AdminDashboard />
            </PrivateRoute>
          }
        />
        <Route
          path="/admin/event/:eventId"
          element={
            <PrivateRoute adminOnly>
              <Dashboard />
            </PrivateRoute>
          }
        />
        <Route path="/view/:token" element={<AccessView />} />
        <Route path="/event/:eventId" element={<GuestPage />} />
        <Route path="/pay/:eventId" element={<PayRedirect />} />
        <Route path="/success" element={<Success />} />
        <Route path="*" element={<Navigate to="/home" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
