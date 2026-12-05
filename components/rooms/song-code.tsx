"use client";

import { songs } from "@/lib/data/resume";
import { useRooms } from "@/lib/rooms/store";

// Spotify's own code generator. Classroom: dark bars on white, multiplied away; office: white bars on black, screened away.
const TONE = { teacher: ["ffffff", "black"], engineer: ["000000", "white"] } as const;

export function SongCode() {
  const { side, moving } = useRooms();
  if (side === "overview" || moving) return null;
  const song = songs[side];
  const [bg, bars] = TONE[side];
  // shortcut: Spotify ignores start times on song links (only podcasts honour them); "#m:ss" is the old desktop-app form, kept in case it returns.
  const href = `https://open.spotify.com/track/${song.spotifyId}${"startAt" in song ? `#${song.startAt}` : ""}`;
  const label = `${song.title} – ${song.artist}`;
  return (
    <a key={side} className="song-code" data-side={side} href={href} target="_blank" rel="noopener noreferrer" aria-label={`${label}, open in Spotify (new tab)`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- an SVG from Spotify; next/image adds nothing */}
      <img src={`https://scannables.scdn.co/uri/plain/svg/${bg}/${bars}/640/spotify:track:${song.spotifyId}`} alt="" width={200} height={50} />
      <span className="song-tip" aria-hidden>
        {label}
      </span>
    </a>
  );
}
