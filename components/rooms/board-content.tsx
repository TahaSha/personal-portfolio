import Image from "next/image";
import { certifications, profile, skillGroups, stats, teachingPhotos, teachingRoles } from "@/lib/data/resume";
import "./rooms.css";

const cv = profile.cvs.find((c) => c.track === "teaching")!;

export function BoardContent() {
  return (
    <div className="board">
      <h2>Teaching since 2017</h2>
      <ul className="board-stats">
        {stats
          .filter((s) => s.label.includes("teach"))
          .map((s) => (
            <li key={s.label}>
              <strong>{s.value}</strong> {s.label}
            </li>
          ))}
      </ul>

      {teachingRoles.map((r) => (
        <article key={`${r.org}-${r.start}`}>
          <h3>{r.org}</h3>
          <p className="when">
            {r.title} · {r.start} – {r.end}
          </p>
          <p>{r.summary}</p>
          <ul>
            {r.highlights.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        </article>
      ))}

      <article>
        <h3>Certifications</h3>
        <ul>
          {certifications.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      </article>

      {skillGroups
        .filter((g) => g.track === "teaching")
        .map((g) => (
          <article key={g.label}>
            <h3>{g.label}</h3>
            <p>{g.items.join(" · ")}</p>
          </article>
        ))}

      <div className="board-photos">
        {teachingPhotos.map((p) => (
          <figure key={p.src}>
            <Image src={`${p.src}?w=480&q=70`} alt={p.alt} width={240} height={180} />
          </figure>
        ))}
      </div>

      <footer className="board-end">
        <a href={cv.file} download>
          {cv.label}
        </a>
        <a href={`mailto:${profile.email}`}>{profile.email}</a>
        <a href={profile.linkedin}>LinkedIn</a>
      </footer>
    </div>
  );
}
