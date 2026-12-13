import { eras, profile } from "@/lib/data/resume";
import "./rooms.css";

export function OverviewCard() {
  return (
    <div className="intro">
      <h1>{profile.shortName}</h1>
      <p className="line">Maths teacher in the daylight, AI engineer after dark.</p>
      <p>{profile.about[0]}</p>
      <ol className="eras">
        {eras.map((e) => (
          <li key={e.title}>
            <span className="era-title">{e.title}</span>
            <span className="era-when">
              {e.from} – {e.to}
            </span>
          </li>
        ))}
      </ol>
      <p className="note">Pick a side above, or tap a room.</p>
    </div>
  );
}
