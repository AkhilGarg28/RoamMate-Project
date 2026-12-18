import TopNavBar from './TopNavBar';

export default function Layout({ children, user, onLogout }) {
  return (
    <div className="app-layout">
      <TopNavBar user={user} onLogout={onLogout} />
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}
