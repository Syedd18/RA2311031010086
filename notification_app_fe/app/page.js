const highlights = [
  {
    title: "Priority inbox",
    description: "Placement items surface first, followed by results and then events."
  },
  {
    title: "Unread awareness",
    description: "Viewed notifications stay distinguished in local storage."
  },
  {
    title: "Responsive layout",
    description: "The interface reorganizes cleanly across desktop and mobile widths."
  }
];

export default function HomePage() {
  return (
    <section className="landing-grid">
      <div className="hero-panel panel">
        <p className="eyebrow">Stage 2 frontend</p>
        <h2>A notification workspace that keeps the important things visible.</h2>
        <p className="hero-copy">
          Explore the complete feed on one page and switch to the priority inbox on another.
          The interface keeps the visual language crisp, the actions obvious, and the state of
          each notification easy to read.
        </p>
        <div className="hero-actions">
          <a className="button primary" href="/notifications">Open all notifications</a>
          <a className="button secondary" href="/priority">Open priority inbox</a>
        </div>
      </div>

      <div className="stats-panel panel">
        {highlights.map((item) => (
          <article key={item.title} className="stat-card">
            <h3>{item.title}</h3>
            <p>{item.description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
