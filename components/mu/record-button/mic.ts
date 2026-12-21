/* ══ Record button · the microphone's level ═══════════════
   The voice composer's way of hearing a voice, kept beside this
   item so it installs on its own: getUserMedia, then an
   AnalyserNode whose RMS reads as 0–1 over 50 dB (−60 dBFS is 0),
   through a noise gate. No React and no DOM beyond the audio.

   The gate decides what is a voice: a floor that falls to the
   room at once and climbs slowly (about 4s shut; 20s for the
   first 2s open, so a voice holds it, and a steady new noise
   becomes the room in about 6s), a gate that opens 8 dB over it
   (never under −50 dBFS) and closes only under 5 dB (hysteresis),
   and a 250ms hold, so it never chatters between words. Shut, the
   level is 0. Open, it is the level over the closing line, 1 at
   30 dB over it and more above (the caller rounds the top off). The floor starts at −35 dBFS, so a voice from the
   first word opens it. Nothing is recorded or sent: the samples
   are read and dropped, in the browser. */

export type MicState = "" | "live" | "denied" | "missing" | "busy" | "insecure" | "failed";
/* the analyser's buffer type, read from the DOM's own signature: compiles before and after TypeScript 5.7 */
type Samples = Parameters<AnalyserNode["getFloatTimeDomainData"]>[0];

/* on the 0–1 level, 50 dB, so 0.1 is 5 dB */
const GATE_OPEN = 0.16;
const GATE_CLOSE = 0.1;
const GATE_MIN = 0.2;
const GATE_HOLD = 0.25;
const FLOOR_FALL = 0.2;
const FLOOR_RISE = 0.004;
const FLOOR_RISE_OPEN = 0.0008;
const FLOOR_START = 0.5;
const STEADY = 2;
const SPAN = 1.6;

/* Opens the microphone and tells `report` how it went: "live" (with the
   stream, for the host to record), or why
   not (refused or a policy is "denied", in use elsewhere "busy", a page
   without HTTPS "insecure", Web Audio that can't take it "failed",
   anything else "missing"). `level(f)` reads the gated level, f being
   the 60fps frames since the last read; `pause` suspends the audio
   off screen; `close` stops every track and closes the context. */
export function openMic(report: (s: MicState, stream?: MediaStream) => void) {
  let gone = false;
  let stream: MediaStream | undefined;
  let ctx: AudioContext | undefined;
  let read: (() => number) | undefined;
  /* the gate's state, as plain locals so the build names them short */
  let floor = FLOOR_START;
  let open = false;
  let hold = 0;
  let age = 0;
  const release = () => {
    read = undefined;
    for (const t of stream?.getTracks() ?? []) t.stop();
    ctx?.close().catch(() => {});
    ctx = undefined;
  };
  const md = navigator.mediaDevices;
  (md ? md.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }) : Promise.reject(Error())).then(
    (s) => {
      stream = s;
      if (gone) return release();
      try {
        const Ctor =
          window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        ctx = new Ctor();
        const an = ctx.createAnalyser();
        an.fftSize = 1024;
        ctx.createMediaStreamSource(s).connect(an);
        const buf = new Float32Array(an.fftSize) as Samples;
        read = () => {
          an.getFloatTimeDomainData(buf);
          let sum = 0;
          for (const v of buf) sum += v * v;
          return (10 * Math.log10(sum / buf.length + 1e-12) + 60) / 50;
        };
      } catch {
        /* no Web Audio, or a stream it can't take (Firefox, a sample-rate mismatch) */
        release();
        return report("failed");
      }
      report("live", s);
    },
    (e: Error) => {
      if (!gone)
        report(
          window.isSecureContext === false
            ? "insecure"
            : e.name === "NotAllowedError" || e.name === "SecurityError"
              ? "denied"
              : e.name === "NotReadableError"
                ? "busy"
                : "missing",
        );
    },
  );
  return {
    level(f: number) {
      if (!read) return 0;
      const x = Math.min(1, Math.max(0, read()));
      /* a voice dips between words; a level open and steady past STEADY is the room (a fan, music) */
      age = open ? age + f / 60 : 0;
      const k = x < floor ? FLOOR_FALL : open && age < STEADY ? FLOOR_RISE_OPEN : FLOOR_RISE;
      floor += (x - floor) * (1 - (1 - k) ** f);
      if (x > Math.max(GATE_MIN, floor + GATE_OPEN)) open = true;
      hold = x > floor + GATE_CLOSE ? GATE_HOLD : hold - f / 60;
      if (hold <= 0) open = false;
      return open ? Math.max(0, (x - floor - GATE_CLOSE) * SPAN) : 0;
    },
    pause(off: boolean) {
      ctx?.[off ? "suspend" : "resume"]().catch(() => {});
    },
    close() {
      gone = true;
      release();
    },
  };
}
export type Mic = ReturnType<typeof openMic>;
