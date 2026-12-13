"use client";

import { songs } from "@/lib/data/resume";
import { useRooms } from "@/lib/rooms/store";

export function SongCode() {
  const { side, moving } = useRooms();
  if (side === "overview" || moving) return null;
  const song = songs[side];
  // shortcut: Spotify ignores start times on song links (only podcasts honour them); "#m:ss" is the old desktop-app form, kept in case it returns.
  const href = `https://open.spotify.com/track/${song.spotifyId}${"startAt" in song ? `#${song.startAt}` : ""}`;
  const label = `${song.title} – ${song.artist}`;
  return (
    <a key={side} className="song-code" data-side={side} href={href} target="_blank" rel="noopener noreferrer" aria-label={`${label}, open in Spotify (new tab)`}>
      {/* Spotify's code with its backing removed (public/spotify), used as a mask so it takes the room's ink colour */}
      <span className="song-mark" style={{ maskImage: `url(/spotify/${song.spotifyId}.svg)`, WebkitMaskImage: `url(/spotify/${song.spotifyId}.svg)` }} />
      <span className="song-tip" aria-hidden>
        {label}
      </span>
    </a>
  );
}
