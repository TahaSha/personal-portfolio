"use client";

import { Volume2, VolumeX } from "lucide-react";
import posthog from "posthog-js";
import { useEffect, useRef, useState } from "react";
import { songs } from "@/lib/data/resume";
import { sound, useSound } from "@/lib/rooms/sound";
import { useRooms } from "@/lib/rooms/store";

type Room = keyof typeof songs;
interface Playback { position: number; duration: number; isPaused: boolean; playingURI?: string }
interface Controller {
  loadUri(uri: string, preferVideo?: boolean, startAt?: number): void;
  play(): void;
  pause(): void;
  resume(): void;
  addListener(event: "ready", cb: () => void): void;
  addListener(event: "playback_update", cb: (e: { data: Playback }) => void): void;
}
interface IFrameAPI {
  createController(el: HTMLElement, o: { uri: string; width: number; height: number }, cb: (c: Controller) => void): void;
}
declare global {
  interface Window {
    onSpotifyIframeApiReady?: (api: IFrameAPI) => void;
  }
}

export const SPOTIFY_API = "https://open.spotify.com/embed/iframe-api/v1";
const uri = (room: Room) => `spotify:track:${songs[room].spotifyId}`;
const startOf = (room: Room) => {
  const s = songs[room];
  return "startAt" in s ? s.startAt.split(":").reduce((t, n) => t * 60 + Number(n), 0) : 0;
};

/**
 * Plays the room's song through Spotify's embed player, kept out of sight. Visitors logged in to
 * Spotify hear the full track (Mathematics from 1:55); everyone else gets Spotify's 30 s preview.
 * Browsers only allow sound after a click, and arriving in a room takes one.
 */
export function RoomMusic() {
  const { side, moving } = useRooms();
  const on = useSound();
  const host = useRef<HTMLDivElement>(null);
  const [player, setPlayer] = useState<Controller | null>(null);
  const loaded = useRef<{ room: Room; uri: string; start: number; restarted: boolean } | null>(null);
  const want: Room | null = on && side !== "overview" && !moving ? side : null;
  const wantRef = useRef(want);

  // Load Spotify's script the first time a room wants music (never, if sound is off).
  useEffect(() => {
    if (!want || window.onSpotifyIframeApiReady || !host.current) return;
    const slot = host.current.appendChild(document.createElement("div")); // Spotify swaps it for its iframe
    window.onSpotifyIframeApiReady = (api) =>
      api.createController(slot, { uri: uri(want), width: 1, height: 1 }, (c) => {
        host.current?.querySelector("iframe")?.setAttribute("tabindex", "-1");
        c.addListener("ready", () => loaded.current && wantRef.current && c.play());
        c.addListener("playback_update", ({ data }) => {
          const l = loaded.current;
          if (!l || l.restarted || data.isPaused || !data.duration || data.playingURI !== l.uri) return;
          // A 30 s preview can't start at 1:55, so Spotify parks it at the end: play it from the top instead.
          if (l.start * 1000 >= data.duration && data.position >= data.duration - 1000) {
            l.restarted = true;
            c.loadUri(l.uri, false, 0); // seek(0) doesn't move a parked preview; "ready" plays the reload
          }
        });
        setPlayer(c);
      });
    const script = document.createElement("script");
    script.src = SPOTIFY_API;
    script.async = true;
    document.body.appendChild(script);
  }, [want]);

  useEffect(() => {
    wantRef.current = want;
    if (!player) return;
    if (!want) {
      player.pause();
    } else if (loaded.current?.room === want) {
      player.resume();
    } else {
      loaded.current = { room: want, uri: uri(want), start: startOf(want), restarted: false };
      player.loadUri(uri(want), false, startOf(want)); // "ready" fires once loaded, which starts it
    }
  }, [want, player]);

  return <div ref={host} className="room-music" aria-hidden />;
}

export function SoundToggle() {
  const on = useSound();
  return (
    <button
      type="button"
      className="sound"
      aria-label="Sound"
      aria-pressed={on}
      onClick={() => {
        sound.set(!on);
        posthog.capture("sound_toggled", { on: !on });
      }}
    >
      {on ? <Volume2 size={20} aria-hidden /> : <VolumeX size={20} aria-hidden />}
    </button>
  );
}
