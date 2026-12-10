export default function App() {
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>

      <header className="appbar">
        <div className="appbar-row">
          <a className="brand" href="https://anewgo.com" aria-label="Anewgo">
            <img src="/assets/anewgo-logo.png" alt="Anewgo" width={84} height={21} />
            <span>Mini hackathon</span>
          </a>
          <a
            className="btn ghost"
            href="https://web.hbawake.com/atlas/directory/search"
            aria-label="Open the member roster"
          >
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M9.5 2.5h4v4M13.5 2.5 7.5 8.5M12 9.5v3a1 1 0 0 1-1 1H3.5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3" />
            </svg>
            <span>Member roster</span>
          </a>
        </div>
      </header>

      <main id="main">
        <section className="head">
          <h1>Match people to their ideal new construction home</h1>
          <p className="lead">
            Welcome to the <strong>anewgo.com mini hackathon for December 2026</strong>! Your task:
            provide a web service that helps users find their ideal home.
          </p>
          <div className="actions">
            <a className="btn primary" href="#features">
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M8 2.5v11M3.5 9 8 13.5 12.5 9" />
              </svg>
              Read the features
            </a>
            <a className="btn" href="#rubrics">
              Read the rubrics
            </a>
          </div>
        </section>

        <div className="grid">
          <div className="stack">
            <section className="panel" aria-labelledby="task-title">
              <div className="panel-head">
                <h2 id="task-title">Your task</h2>
                <p>Match each user to the new construction homes that fit them.</p>
              </div>
              <div className="panel-body">
                <p>
                  The web service matches a user to new construction homes that fit their lifestyle,
                  budget, stage of life, needs, and wants. A match can be a home that is ready to
                  move in, a home under construction, or a to-be-built home plan.
                </p>

                <figure
                  className="match"
                  aria-label="Diagram: the service matches user criteria to builder homes, then notifies the user and the builder."
                >
                  <div className="side user">
                    <h3>User criteria</h3>
                    <ul className="chips">
                      <li>Lifestyle</li>
                      <li>Budget</li>
                      <li>Stage of life</li>
                      <li>Needs</li>
                      <li>Wants</li>
                    </ul>
                  </div>
                  <div className="hub" aria-hidden="true">
                    <span className="head-l"></span>
                    <span className="node">Match</span>
                    <span className="head-r"></span>
                  </div>
                  <div className="side homes">
                    <h3>Builder homes</h3>
                    <ul className="stages">
                      <li>
                        <svg viewBox="0 0 14 14" aria-hidden="true">
                          <circle
                            cx="7"
                            cy="7"
                            r="5.5"
                            fill="currentColor"
                            stroke="currentColor"
                            strokeWidth="1.3"
                          />
                        </svg>
                        Ready to move in
                      </li>
                      <li>
                        <svg viewBox="0 0 14 14" aria-hidden="true">
                          <circle
                            cx="7"
                            cy="7"
                            r="5.5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.3"
                          />
                          <path d="M7 1.5a5.5 5.5 0 0 1 0 11Z" fill="currentColor" />
                        </svg>
                        Under construction
                      </li>
                      <li>
                        <svg viewBox="0 0 14 14" aria-hidden="true">
                          <circle
                            cx="7"
                            cy="7"
                            r="5.5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.3"
                            strokeDasharray="2.2 1.6"
                          />
                        </svg>
                        To-be-built plans
                      </li>
                    </ul>
                  </div>
                  <div className="tell user">
                    <strong>
                      <svg
                        viewBox="0 0 16 16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M4 11.5V7a4 4 0 0 1 8 0v4.5l1 1H3l1-1ZM6.5 14h3" />
                      </svg>
                      Notify the user
                    </strong>
                    A home from a builder matches their criteria.
                  </div>
                  <div className="stem" aria-hidden="true">
                    <span className="head-l"></span>
                    <span className="head-r"></span>
                  </div>
                  <div className="tell builder">
                    <strong>
                      <svg
                        viewBox="0 0 16 16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M4 11.5V7a4 4 0 0 1 8 0v4.5l1 1H3l1-1ZM6.5 14h3" />
                      </svg>
                      Notify the builder
                    </strong>
                    A user registers interest, and their criteria are a good match for the
                    builder&apos;s homes.
                  </div>
                </figure>

                <div className="ai-band">
                  <span className="ai-tag">
                    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                      <path d="M8 1.5l1.3 3.6c.15.4.45.7.85.85L13.8 7.3l-3.65 1.35c-.4.15-.7.45-.85.85L8 13.1 6.7 9.5c-.15-.4-.45-.7-.85-.85L2.2 7.3l3.65-1.35c.4-.15.7-.45.85-.85L8 1.5Z" />
                    </svg>
                    AI
                  </span>
                  <span className="ai-text">
                    Use AI in at least one of these parts: the data pipeline, the backend, or the
                    web application.
                  </span>
                </div>
              </div>
            </section>

            <section className="panel" id="features" aria-labelledby="features-title">
              <div className="panel-head">
                <h2 id="features-title">Features we look for</h2>
              </div>
              <ul className="rows">
                <li>
                  <span className="n" aria-hidden="true">
                    <svg
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M13 5.5A5.5 5.5 0 0 0 3.2 4.8M3 10.5a5.5 5.5 0 0 0 9.8.7M13.2 2.5v3h-3M2.8 13.5v-3h3" />
                    </svg>
                  </span>
                  <div>
                    <strong>Automation</strong>
                    <span className="t">
                      Automate the scraping of data from the source: the builder websites.
                    </span>
                  </div>
                </li>
                <li>
                  <span className="n" aria-hidden="true">
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <circle cx="8" cy="8" r="5.5" />
                      <circle cx="8" cy="8" r="2.2" />
                    </svg>
                  </span>
                  <div>
                    <strong>User experience</strong>
                    <span className="t">
                      This is a matchmaking service. Show a user only the new construction homes
                      that are matched or relevant to them.
                    </span>
                  </div>
                </li>
                <li>
                  <span className="n" aria-hidden="true">
                    <svg
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M4 11.5V7a4 4 0 0 1 8 0v4.5l1 1H3l1-1ZM6.5 14h3" />
                    </svg>
                  </span>
                  <div>
                    <strong>Notification</strong>
                    <span className="t">
                      Provide a notification service for both sides of the match.
                    </span>
                    <ul className="sub">
                      <li>
                        <b>To the user</b>
                        <span>
                          Notify the user when their criteria match a specific home from a builder.
                        </span>
                      </li>
                      <li>
                        <b>To the builder</b>
                        <span>
                          Notify the builder when a user registers interest and the user&apos;s
                          criteria are a good match for the builder&apos;s offerings.
                        </span>
                      </li>
                    </ul>
                  </div>
                </li>
              </ul>
            </section>

            <section className="panel" id="rubrics" aria-labelledby="rubrics-title">
              <div className="panel-head">
                <h2 id="rubrics-title">Rubrics</h2>
              </div>
              <ol className="rows">
                <li>
                  <span className="n" aria-hidden="true">
                    1
                  </span>
                  <div>
                    <strong>Use AI</strong>
                    <span className="t">
                      Your service should use AI in at least one of these parts: the data pipeline,
                      the backend, or the web application.
                    </span>
                  </div>
                </li>
                <li>
                  <span className="n" aria-hidden="true">
                    2
                  </span>
                  <div>
                    <strong>Use tokens carefully</strong>
                    <span className="t">
                      You get a token budget. Divide it between development and the demonstration of
                      the AI features in your app. Show that you use the tokens in a clever way.
                    </span>
                  </div>
                </li>
                <li>
                  <span className="n" aria-hidden="true">
                    3
                  </span>
                  <div>
                    <strong>Evaluate your agent</strong>
                    <span className="t">
                      If you build an AI agent, show the eval harness for it.
                    </span>
                  </div>
                </li>
                <li>
                  <span className="n" aria-hidden="true">
                    4
                  </span>
                  <div>
                    <strong>Add other data (optional)</strong>
                    <span className="t">
                      You can add other data to make better matches, for example demographic data or
                      geospatial data.
                    </span>
                  </div>
                </li>
                <li>
                  <span className="n" aria-hidden="true">
                    5
                  </span>
                  <div>
                    <strong>Assessment</strong>
                    <span className="t">We assess your project on these criteria:</span>
                    <div className="tags">
                      <span className="tag">Originality</span>
                      <span className="tag">Creativity</span>
                      <span className="tag">System design</span>
                      <span className="tag">How well your team works together</span>
                    </div>
                  </div>
                </li>
              </ol>
            </section>
          </div>

          <aside className="stack">
            <section className="panel" aria-labelledby="data-title">
              <div className="panel-head">
                <h2 id="data-title">Data source</h2>
              </div>
              <div className="panel-body">
                <dl className="facts">
                  <div>
                    <dt>Start here</dt>
                    <dd>
                      The member roster on{' '}
                      <a href="https://web.hbawake.com/atlas/directory/search">web.hbawake.com</a>
                    </dd>
                  </div>
                  <div>
                    <dt>Home data</dt>
                    <dd>The websites of the builders that you find in the roster</dd>
                  </div>
                </dl>
              </div>
              <div className="panel-foot">
                <h3>Builders to identify</h3>
                <div className="tags">
                  <span className="tag">Builders</span>
                  <span className="tag">Production builders</span>
                  <span className="tag">Custom builders</span>
                </div>
              </div>
            </section>

            <section className="panel" aria-labelledby="start-title">
              <div className="panel-head">
                <h2 id="start-title">Build your app</h2>
              </div>
              <ol className="rows">
                <li>
                  <span className="n" aria-hidden="true">
                    1
                  </span>
                  <span className="t">Fork this repo.</span>
                </li>
                <li>
                  <span className="n" aria-hidden="true">
                    2
                  </span>
                  <span className="t">
                    Build a functional web service that matches users to new construction homes.
                  </span>
                </li>
              </ol>
            </section>
          </aside>
        </div>
      </main>

      <footer>
        <div className="foot">
          <span>
            <strong>Good luck!</strong> anewgo.com mini hackathon, December 2026.
          </span>
        </div>
      </footer>
    </>
  )
}
