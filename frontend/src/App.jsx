import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Create from './pages/Create';
import Privacy from './pages/Privacy';
import Community from './pages/Community';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<Login />} />
      <Route path="/create" element={<Create />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/community" element={<Community />} />
    </Routes>
  );
}
