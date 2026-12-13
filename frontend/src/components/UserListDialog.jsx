import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAllFollows } from '../services/users';
import './UserListDialog.css';

// Followers / following of a profile in a modal (native <dialog>, like ConfirmDialog).
// direction = 'followers' | 'following'; null keeps the dialog closed.
export default function UserListDialog({ userId, direction, title, onClose }) {
  const dialog = useRef(null);
  const titleId = useId();
  const open = Boolean(direction);
  const [result, setResult] = useState(null); // { key, users } or { key, error }
  const [attempt, setAttempt] = useState(0);
  const key = `${userId}/${direction}/${attempt}`;

  useEffect(() => {
    const element = dialog.current;
    if (open && !element.open) element.showModal();
    else if (!open && element.open) element.close();
  }, [open]);

  useEffect(() => {
    if (!direction) return undefined;
    let ignore = false;
    getAllFollows(userId, direction).then(
      (users) => !ignore && setResult({ key, users }),
      (error) => !ignore && setResult({ key, error }),
    );
    return () => {
      ignore = true;
    };
  }, [userId, direction, key]);

  // Only show what belongs to the list that is open right now
  const current = result?.key === key ? result : null;

  return (
    <dialog
      ref={dialog}
      className="user-list-dialog"
      aria-labelledby={titleId}
      // Escape: let the parent close it, so its state stays in step
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // A click on the dimmed area outside the box lands on the dialog element itself
      onClick={(event) => {
        if (event.target === dialog.current) onClose();
      }}
    >
      <div className="user-list-box">
        <div className="user-list-head">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="user-list-close" onClick={onClose} aria-label="Close">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        {open && !current && (
          <p className="user-list-state" aria-busy="true">
            Loading…
          </p>
        )}

        {current?.error && (
          <div className="user-list-state" role="alert">
            <p>The list could not be loaded.</p>
            <button
              type="button"
              className="user-list-retry"
              onClick={() => setAttempt((n) => n + 1)}
            >
              Try again
            </button>
          </div>
        )}

        {current?.users?.length === 0 && (
          <p className="user-list-state">
            {direction === 'followers' ? 'No followers yet.' : 'Not following anyone yet.'}
          </p>
        )}

        {current?.users?.length > 0 && (
          <ul className="user-list">
            {current.users.map((user) => (
              <li key={user.id}>
                <Link className="user-list-item" to={`/users/${user.id}`} onClick={onClose}>
                  <UserAvatar key={user.avatarUrl} user={user} />
                  <span className="user-list-name">
                    {user.firstName} {user.lastName}
                  </span>
                  {user.isFollowing && <span className="user-list-badge">Following</span>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </dialog>
  );
}

function UserAvatar({ user }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="user-list-avatar">
      {user.avatarUrl && !failed ? (
        <img src={user.avatarUrl} alt="" onError={() => setFailed(true)} />
      ) : (
        `${user.firstName[0] ?? ''}${user.lastName[0] ?? ''}`
      )}
    </span>
  );
}
