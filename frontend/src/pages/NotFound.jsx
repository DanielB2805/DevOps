import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import './NotFound.css';

export default function NotFound() {
  return (
    <>
      <Navbar />
      <main className="notfound-page">
        <div className="notfound-card">
          <p className="notfound-eyebrow">ERROR 404</p>
          <h1 className="notfound-title">Page not found</h1>
          <p className="notfound-text">
            The page you’re looking for doesn’t exist or hasn’t been built yet.
          </p>
          <Link to="/" className="notfound-link">
            ← Back to home
          </Link>
        </div>
      </main>
    </>
  );
}
