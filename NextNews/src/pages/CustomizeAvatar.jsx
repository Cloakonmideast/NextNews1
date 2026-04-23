import { useRef, useState } from "react";
import { ArrowLeft, Maximize2, Save } from "lucide-react";
import { Link } from "react-router-dom";
import { getAnchorSettings, saveAnchorSettings } from "../anchorSettings";

export default function CustomizeAvatar() {
  const video = useRef(null);
  const [settings, setSettings] = useState(getAnchorSettings);
  const [playing, setPlaying] = useState(false);
  const [status, setStatus] = useState("");

  async function preview() {
    if (playing) {
      video.current.pause();
      return;
    }
    video.current.playbackRate = settings.speed;
    try {
      await video.current.play();
      setStatus("");
    } catch {
      setStatus("The animation could not start.");
    }
  }

  function save() {
    try {
      saveAnchorSettings(settings);
      setStatus("Anchor settings saved.");
    } catch {
      setStatus("This browser could not save your settings.");
    }
  }

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link to="/demo/anchor" className="inline-flex items-center gap-2 text-sm text-white/65">
          <ArrowLeft className="h-4 w-4" /> Back to AI Anchor
        </Link>
        <button type="button" onClick={save} className="btn-accent flex items-center gap-2">
          <Save className="h-4 w-4" /> Save
        </button>
      </div>
      <h1 className="text-xl font-semibold">Customize AI Anchor</h1>
      <div className="grid gap-6 md:grid-cols-2">
        <section className="card space-y-4 p-5">
          <video
            ref={video}
            src="/anchor_video.mp4"
            poster="/avatars/idle.png"
            muted loop playsInline preload="metadata"
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            className="aspect-video w-full rounded-xl object-cover"
          />
          <div className="flex items-center justify-between gap-3">
            <button type="button" className="btn-ghost" onClick={preview}>
              {playing ? "Pause animation" : "Preview animation"}
            </button>
            <button type="button" aria-label="Expand preview" className="p-2"
              onClick={async () => {
                try { await video.current.requestFullscreen(); }
                catch { setStatus("Fullscreen preview is unavailable."); }
              }}>
              <Maximize2 className="h-5 w-5" />
            </button>
          </div>
        </section>
        <section className="card space-y-5 p-5">
          <div>
            <label htmlFor="anchor-speed" className="block text-sm">Speech speed · {settings.speed.toFixed(2)}×</label>
            <input id="anchor-speed" type="range" min="0.7" max="1.2" step="0.05"
              className="mt-2 w-full accent-cyan-400" value={settings.speed}
              onChange={(event) => {
                const speed = Number(event.target.value);
                setSettings({ ...settings, speed });
                if (playing) video.current.playbackRate = speed;
              }}
            />
          </div>
          <div>
            <label htmlFor="anchor-volume" className="block text-sm">Default volume · {settings.volume}%</label>
            <input id="anchor-volume" type="range" min="0" max="100"
              className="mt-2 w-full accent-cyan-400" value={settings.volume}
              onChange={(event) => setSettings({ ...settings, volume: Number(event.target.value) })}
            />
          </div>
          {status && <p role="status" className="text-sm text-white/70">{status}</p>}
        </section>
      </div>
    </main>
  );
}
