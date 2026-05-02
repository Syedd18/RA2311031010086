import "./globals.css";

export const metadata = {
  title: "Campus Notifications",
  description: "Priority inbox and notification explorer for campus updates"
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <div className="app-shell">
          <header className="topbar">
            <div>
              <p className="eyebrow">Campus Notification Platform</p>
              <h1>Readable. Responsive. Priority-first.</h1>
            </div>
            <nav className="topnav" aria-label="Primary navigation">
              <a href="/">Overview</a>
              <a href="/notifications">All notifications</a>
              <a href="/priority">Priority inbox</a>
            </nav>
          </header>
          <main className="main-content">{children}</main>
        </div>
      </body>
    </html>
  );
}
