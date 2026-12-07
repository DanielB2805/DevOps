import { Routes, Route } from 'react-router-dom';
import RecipeList from './pages/RecipeList';
import RecipeDetail from './pages/RecipeDetail';
import RecipeForm from './pages/RecipeForm';
import RecipeEdit from './pages/RecipeEdit';
import Profile from './pages/Profile';
import ProfileSettings from './pages/ProfileSettings';
import Login from './pages/Login';
import Create from './pages/Create';
import Privacy from './pages/Privacy';
import Community from './pages/Community';
import NotFound from './pages/NotFound';
import RequireAuth from './components/RequireAuth';

export default function App() {
  return (
    <Routes>
      {/* Different keys so switching between the two lists starts with a fresh loading state */}
      <Route path="/" element={<RecipeList key="home" />} />
      <Route path="/recipes" element={<RecipeList key="all" showAll />} />
      <Route
        path="/recipes/new"
        element={
          <RequireAuth>
            <RecipeForm />
          </RequireAuth>
        }
      />
      <Route path="/recipes/:id" element={<RecipeDetail />} />
      <Route
        path="/recipes/:id/edit"
        element={
          <RequireAuth>
            <RecipeEdit />
          </RequireAuth>
        }
      />
      <Route
        path="/profile"
        element={
          <RequireAuth>
            <Profile />
          </RequireAuth>
        }
      />
      {/* Public profile (B-11), open to guests; your own id redirects to /profile */}
      <Route path="/users/:id" element={<Profile />} />
      <Route
        path="/settings/profile"
        element={
          <RequireAuth>
            <ProfileSettings />
          </RequireAuth>
        }
      />
      <Route path="/login" element={<Login />} />
      <Route path="/create" element={<Create />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/community" element={<Community />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
