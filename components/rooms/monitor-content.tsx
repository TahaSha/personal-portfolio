import { education, engineeringRoles, profile, projects, skillGroups, stats } from "@/lib/data/resume";
import "./rooms.css";

const cv = profile.cvs.find((c) => c.track === "engineering")!;
const Prompt = ({ children }: { children: string }) => (
  <p>
    <span className="p">❯</span> {children}
  </p>
);

export function MonitorContent() {
  return (
    <div className="code">
      <div className="bar" aria-hidden>
        <i style={{ background: "#ff5f57" }} />
        <i style={{ background: "#febc2e" }} />
        <i style={{ background: "#28c840" }} />
        <span>taha@dev: ~/career</span>
      </div>
      <div className="body">
        <Prompt>git log --oneline --career</Prompt>
        {engineeringRoles.map((r) => (
          <div className="job" key={`${r.org}-${r.start}`}>
            <p>
              <span className="n">
                {r.start} – {r.end}
              </span>{" "}
              <span className="w">{r.title}</span> <span className="c">@ {r.org}</span>
            </p>
            <p>{r.summary}</p>
            <ul>
              {r.highlights.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
            {r.stack && <p className="s">[{r.stack.join(", ")}]</p>}
          </div>
        ))}

        <Prompt>ls projects/</Prompt>
        {projects.map((p) => (
          <div className="job" key={p.name}>
            <p className="k">{p.name}</p>
            <p className="c">
              {p.org} · {p.year}
            </p>
            {p.metric && (
              <p>
                <span className="w">{p.metric.value}</span> {p.metric.label}
              </p>
            )}
            <p>
              <span className="c">problem:</span> {p.problem}
            </p>
            <p>
              <span className="c">approach:</span> {p.approach}
            </p>
            <p>
              <span className="c">outcome:</span> {p.outcome}
            </p>
          </div>
        ))}

        <Prompt>cat skills.txt</Prompt>
        <div className="job">
          {skillGroups
            .filter((g) => g.track === "engineering")
            .map((g) => (
              <p key={g.label}>
                <span className="k">{g.label}:</span> {g.items.join(", ")}
              </p>
            ))}
        </div>

        <Prompt>cat stats.txt</Prompt>
        <div className="job">
          {stats
            .filter((s) => !s.label.includes("teach"))
            .map((s) => (
              <p key={s.label}>
                <span className="w">{s.value}</span> {s.label}
              </p>
            ))}
        </div>

        <Prompt>cat education.txt</Prompt>
        <div className="job">
          {education.map((e) => (
            <div key={e.degree}>
              <p className="s">{e.degree}</p>
              <p>
                {e.school}, {e.years}
              </p>
              {"note" in e && e.note && <p className="c">{`// `}</p>}
            </div>
          ))}
        </div>

        <Prompt>contact --all</Prompt>
        <div className="job term-end">
          <a href={cv.file} download>
            {cv.label}
          </a>
          <a href={`mailto:${profile.email}`}>{profile.email}</a>
          <a href={profile.linkedin}>LinkedIn</a>
          <a href={profile.github}>GitHub</a>
        </div>
        <p>
          <span className="p">❯</span> <span className="cursor" />
        </p>
      </div>
    </div>
  );
}
