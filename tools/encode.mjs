// Сжатие кадров в ролик двумя способами: AV1 (чётче при том же размере) и H.264 для старых устройств
import { execFile } from "node:child_process";
import { statSync } from "node:fs";
import { promisify } from "node:util";

const colour = ["-pix_fmt", "yuv420p", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709"];
/** frames: шаблон кадров, out: путь без расширения, av1 и h264: сжатие (меньше число, чётче и тяжелее), gop: ключевой кадр каждые N (для перемотки) */
export async function encode({ frames, count, out, width, av1, h264, gop }) {
  const run = (codec, ext) => promisify(execFile)("ffmpeg", ["-v", "error", "-y", "-framerate", "30", "-i", frames, "-frames:v", count, "-vf", `scale=${width}:-2:flags=lanczos:out_color_matrix=bt709:out_range=tv`, ...codec, ...colour, "-movflags", "+faststart", "-an", `${out}.${ext}.mp4`].map(String));
  await Promise.all([
    run(["-c:v", "libsvtav1", "-preset", 5, "-crf", av1, "-svtav1-params", "tune=0:lp=3", ...(gop ? ["-g", gop] : [])], "av1"),
    run(["-c:v", "libx264", "-preset", "slower", "-crf", h264, ...(gop ? ["-g", gop, "-keyint_min", gop, "-sc_threshold", 0, "-bf", 0] : [])], "h264"),
  ]);
  for (const ext of ["av1", "h264"]) console.log(`${out}.${ext}.mp4`, (statSync(`${out}.${ext}.mp4`).size / 1048576).toFixed(2), "МБ");
}
