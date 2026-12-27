// 05 — the course categories. categorySceneEngine.ts fills in the words and draws the frames.
export default function CategoryScene() {
  return (
    <div
      className="st-cat"
      data-st="cat"
      data-act=""
      data-w="6.8,6.92,7.58,7.7"
    >
      <div className="st-cat-bg" aria-hidden="true" />
      <h2>AI Engineer.</h2>
      <p>You will learn to build agents with tools and MCP.</p>
      <canvas
        role="img"
        aria-label="Arun walking forward, dressed for each course category"
      />
    </div>
  );
}
