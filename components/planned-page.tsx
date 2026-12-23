/** An honest placeholder for a section that hasn't been built yet. */
export function PlannedPage({ title, purpose, phase }: { title: string; purpose: string; phase: number }) {
  return (
    <>
      <h1>{title}</h1>
      <p className="lead">{purpose}</p>
      <div className="empty">
        <h2>Not built yet</h2>
        <p>This section is planned for Phase {phase}.</p>
      </div>
    </>
  );
}
