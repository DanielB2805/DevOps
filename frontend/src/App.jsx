import { Routes, Route } from 'react-router-dom';
import RecipeList from './pages/RecipeList';
import Login from './pages/Login';
import Create from './pages/Create';
import Privacy from './pages/Privacy';
import Community from './pages/Community';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<RecipeList />} />
      <Route path="/login" element={<Login />} />
      <Route path="/create" element={<Create />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/community" element={<Community />} />
    </Routes>
  );
}
