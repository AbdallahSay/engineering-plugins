#!/usr/bin/env node
// Everyday video and audio jobs with the FFmpeg already on this computer. Free and offline.
// Prints the exact commands first; works only with --run. Never downloads, installs, or writes over a file.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs, onPath } from './render.mjs';
import { parseCaptions } from './check-captions.mjs';

const HELP = `video.mjs <job> <file>... --out <new file> [options] [--run]
Without --run it prints the commands and stops.
  probe <file>                         facts and leads: size, turn, length, sound, loudness (reads only, no --out)
  cut <video> --keep 0:02-0:08,0:12-0:20      keep these parts, in this order
  vertical <video> [--focus 50] [--fit]       1080x1920; --focus 0 left to 100 right; --fit keeps the whole picture on a blurred copy
  stills <image>... [--each 3]                photos to a 1080x1920 clip, whole picture visible
  join <clip>...                              clips one after another, same size and sound format
  burn <video> --captions <file.srt|.vtt> [--font "Noto Sans Arabic"] [--latin "Noto Sans"] [--latin-scale 75] [--text 110] [--bottom 36]
                                              captions drawn in the picture; --bottom is the percentage left free below
  voice <recording> [--loudness -16]          remove rumble and hiss, set loudness in two passes, WAV out
  sound <video> [--voice <file>] [--music <file>] [--music-db -20] [--loudness -16]
                                              add voice and music; music drops while the voice speaks
  thumb <video> --at 0:01.5                   one frame as PNG
  photo <image> [--ratio 4:5] [--bright 0] [--grey]   crop from the middle, lighten or darken (-30 to 30), --grey removes a colour cast
  cutout <image> --key 0xF2F2F0 [--near 12]   make one flat background colour transparent (photograph on a plain sheet)
  transcribe <file> --model <ggml model> [--language ar]   rough SRT with Whisper inside FFmpeg; you supply the model file
Location and device details are removed from every output.
Exit: 0 done, 1 leads, 2 bad usage or missing program, 3 FFmpeg failed.`;

const FLAGS = { run: 0, out: 1, keep: 1, focus: 1, fit: 0, each: 1, captions: 1, font: 1, latin: 1, 'latin-scale': 1, text: 1, bottom: 1, loudness: 1, voice: 1, music: 1, 'music-db': 1, at: 1, model: 1, language: 1, ratio: 1, bright: 1, grey: 0, key: 1, near: 1 };
const V = ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', '-movflags', '+faststart'];
const A = ['-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2'];
const CLEAN = ['-map_metadata', '-1', '-map_chapters', '-1'];
const FRAME = 'scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:-1:-1:color=black,setsar=1,fps=30,format=yuv420p';
const BLUR = 'split[a][b];[a]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=30:3[bg];[b]scale=1080:1920:force_original_aspect_ratio=decrease[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,setsar=1,fps=30,format=yuv420p';

export function toSeconds(s) {
  const m = /^(?:(\d+):)?(?:(\d{1,2}):)?(\d{1,5}(?:\.\d+)?)$/.exec(String(s).trim());
  if (!m) throw new Error(`not a time: ${s}`);
  const [, a, b, c] = m;
  return b !== undefined ? +a * 3600 + +b * 60 + +c : (a !== undefined ? +a * 60 : 0) + +c;
}
export const parseKeep = s => s.split(',').map(p => {
  const [a, b, x] = p.split('-');
  if (b === undefined || x !== undefined) throw new Error(`not a range: ${p}`);
  const r = [toSeconds(a), toSeconds(b)];
  if (!(r[1] > r[0])) throw new Error(`the range ends before it starts: ${p}`);
  return r;
});
const number = (o, k, lo, hi, d) => { const n = Number(o[k] ?? d); if (!(n >= lo && n <= hi)) throw new Error(`--${k} must be from ${lo} to ${hi}`); return n; };

// libass lays every line out left to right unless Encoding is -1, which puts Arabic full stops and numbers on the wrong side.
export function toAss(cues, { font = 'Noto Sans Arabic', latin = 'Noto Sans', scale = 75, size = 110, bottom = 36, w = 1080, h = 1920 } = {}) {
  if (/[,{}\\\r\n]/.test(font + latin)) throw new Error('a font name may not contain commas, braces or backslashes');
  const t = s => { const c = Math.round(s * 100); return `${Math.floor(c / 360000)}:${String(Math.floor(c / 6000) % 60).padStart(2, '0')}:${String(Math.floor(c / 100) % 60).padStart(2, '0')}.${String(c % 100).padStart(2, '0')}`; };
  const text = s => s.replace(/<[^>]*>/g, '').replace(/\\/g, '\\\u2060').replace(/[{}]/g, m => (m === '{' ? '(' : ')')).replace(/\n/g, '\\N');
  // Arabic fonts often have no Latin letters or brackets. Naming a second font avoids a random replacement; the scale evens out
  // the two fonts, because libass sizes a font by its total height and Arabic fonts are taller.
  const mixed = s => (/[\u0620-\u064A]/.test(s) ? text(s).replace(/(?<!\\)[A-Za-z][A-Za-z0-9.@:/_-]*[A-Za-z0-9]|(?<!\\)\b[A-Za-z]\b|[()[\]]/g, m => `{\\fn${latin}\\fscx${scale}\\fscy${scale}}${m}{\\fn${font}\\fscx100\\fscy100}`) : text(s));
  return `[Script Info]
ScriptType: v4.00+
PlayResX: ${w}
PlayResY: ${h}
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: C,${font},${size},&H00FFFFFF,&H00FFFFFF,&H00101010,&H96000000,-1,0,0,0,100,100,0,0,1,${Math.max(2, Math.round(size / 14))},0,2,${Math.round(w * 0.07)},${Math.round(w * 0.07)},${Math.round((h * bottom) / 100)},-1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
${cues.map(c => `Dialogue: 0,${t(c.start)},${t(c.end)},C,,0,0,0,,${mixed(c.text)}`).join('\n')}
`;
}

export const loudness = (I, m) => `loudnorm=I=${I}:TP=-1.5:LRA=11${m ? `:measured_I=${m.input_i}:measured_LRA=${m.input_lra}:measured_TP=${m.input_tp}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true:print_format=summary` : ':print_format=json'}`;
export function readLoudness(stderr) {
  const i = stderr.lastIndexOf('{'), j = stderr.lastIndexOf('}');
  try { const m = JSON.parse(stderr.slice(i, j + 1)); return ['input_i', 'input_tp', 'input_lra', 'input_thresh', 'target_offset'].every(k => Number.isFinite(Number(m[k]))) ? m : null; } catch { return null; }
}

// Returns steps: { args, cwd?, measure? }. A step after a measuring step is a function of its result.
export function plan(job, files, o, info = () => ({}), tmp = '<temporary folder>') {
  const out = o.out, [f] = files;
  const has = x => info(x).audio !== false;
  switch (job) {
    case 'cut': {
      if (!o.keep) throw new Error('cut needs --keep');
      const k = parseKeep(o.keep), a = has(f);
      const parts = k.map(([s, e], i) => `[0:v]trim=${s}:${e},setpts=PTS-STARTPTS[v${i}]${a ? `;[0:a]atrim=${s}:${e},asetpts=PTS-STARTPTS[a${i}]` : ''}`).join(';');
      return [{ args: ['-i', f, '-filter_complex', `${parts};${k.map((_, i) => `[v${i}]${a ? `[a${i}]` : ''}`).join('')}concat=n=${k.length}:v=1:a=${a ? 1 : 0}[v]${a ? '[a]' : ''}`, '-map', '[v]', ...(a ? ['-map', '[a]', ...A] : []), ...V, ...CLEAN, out] }];
    }
    case 'vertical': {
      const x = number(o, 'focus', 0, 100, 50) / 100;
      const vf = o.fit ? BLUR : `scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920:(iw-1080)*${x}:(ih-1920)/2,setsar=1,fps=30,format=yuv420p`;
      return [{ args: ['-i', f, '-filter_complex', `[0:v]${vf}[v]`, '-map', '[v]', '-map', '0:a?', ...A, ...V, ...CLEAN, out] }];
    }
    case 'stills': {
      const s = number(o, 'each', 0.5, 20, 3);
      return [{ args: [...files.flatMap(i => ['-loop', '1', '-framerate', '30', '-t', String(s), '-i', i]), '-filter_complex', `${files.map((_, i) => `[${i}:v]${FRAME}[v${i}]`).join(';')};${files.map((_, i) => `[v${i}]`).join('')}concat=n=${files.length}:v=1:a=0[v]`, '-map', '[v]', ...V, ...CLEAN, out] }];
    }
    case 'join': {
      if (files.length < 2) throw new Error('join needs two clips or more');
      const silent = files.map(x => !has(x));
      const fc = files.map((x, i) => `[${i}:v]${FRAME}[v${i}];${silent[i] ? `anullsrc=r=48000:cl=stereo,atrim=0:${info(x).seconds}` : `[${i}:a]aresample=48000,aformat=channel_layouts=stereo`}[a${i}]`).join(';');
      return [{ args: [...files.flatMap(i => ['-i', i]), '-filter_complex', `${fc};${files.map((_, i) => `[v${i}][a${i}]`).join('')}concat=n=${files.length}:v=1:a=1[v][a]`, '-map', '[v]', '-map', '[a]', ...A, ...V, ...CLEAN, out] }];
    }
    case 'burn':
      if (!o.captions) throw new Error('burn needs --captions');
      return [{ cwd: tmp, args: ['-i', f, '-vf', 'ass=captions.ass', '-map', '0:v', '-map', '0:a?', '-c:a', 'copy', ...V, ...CLEAN, out] }];
    case 'voice': {
      const I = number(o, 'loudness', -30, -9, -16), clean = 'highpass=f=80,afftdn=nr=12:nf=-40:tn=1';
      return [{ measure: true, args: ['-i', f, '-map', '0:a', '-af', `${clean},${loudness(I)}`, '-f', 'null', '-'] }, m => ({ args: ['-i', f, '-map', '0:a', '-af', `${clean},${loudness(I, m)}`, '-ar', '48000', '-c:a', 'pcm_s16le', ...CLEAN, out] })];
    }
    case 'sound': {
      if (!o.voice && !o.music) throw new Error('sound needs --voice, --music or both');
      const I = number(o, 'loudness', -30, -9, -16), db = number(o, 'music-db', -60, 0, -20), len = info(f).seconds;
      const inputs = ['-i', f, ...(o.voice ? ['-i', o.voice] : []), ...(o.music ? ['-stream_loop', '-1', '-i', o.music] : [])];
      const fit = 'aresample=48000,aformat=channel_layouts=stereo', mus = o.voice ? 2 : 1;
      const mix = o.voice && o.music
        ? `[1:a]${fit},apad,asplit[v1][v2];[${mus}:a]${fit},volume=${db}dB[m];[m][v2]sidechaincompress=threshold=0.03:ratio=6:attack=80:release=500[d];[v1][d]amix=inputs=2:duration=longest:normalize=0`
        : o.voice ? `[1:a]${fit},apad` : `[1:a]${fit},volume=${db}dB`;
      const T = ['-t', String(len)];
      return [{ measure: true, args: [...inputs, '-filter_complex', `${mix},atrim=0:${len},${loudness(I)}[a]`, '-map', '[a]', ...T, '-f', 'null', '-'] },
        m => ({ args: [...inputs, '-filter_complex', `${mix},atrim=0:${len},${loudness(I, m)}[a]`, '-map', '0:v', '-map', '[a]', ...T, '-c:v', 'copy', ...A, '-movflags', '+faststart', ...CLEAN, out] })];
    }
    case 'thumb': return [{ args: ['-ss', String(toSeconds(o.at ?? '0')), '-i', f, '-frames:v', '1', ...CLEAN, out] }];
    case 'photo': {
      const b = number(o, 'bright', -30, 30, 0), vf = [];
      if (o.ratio) { const m = /^(\d{1,2}):(\d{1,2})$/.exec(o.ratio); if (!m || !+m[1] || !+m[2]) throw new Error('--ratio must look like 4:5'); vf.push(`crop='min(iw,ih*${m[1]}/${m[2]})':'min(ih,iw*${m[2]}/${m[1]})'`); }
      if (o.grey) vf.push('greyedge=difford=0:minknorm=1');
      if (b) vf.push(`eq=gamma=${(1 + b / 50).toFixed(2)}`);
      if (!vf.length) throw new Error('photo needs --ratio, --bright or --grey');
      return [{ args: ['-i', f, '-vf', vf.join(','), '-frames:v', '1', ...CLEAN, out] }];
    }
    case 'cutout':
      if (!/^0x[0-9a-f]{6}$/i.test(o.key ?? '')) throw new Error('cutout needs --key, the background colour as 0xRRGGBB');
      return [{ args: ['-i', f, '-vf', `format=rgba,colorkey=${o.key}:${number(o, 'near', 1, 60, 12) / 100}:0.05`, '-frames:v', '1', ...CLEAN, out] }];
    case 'transcribe': {
      if (!o.model) throw new Error('transcribe needs --model, a ggml Whisper file you downloaded yourself');
      if (!/^[a-z]{2,4}$/.test(o.language ?? 'ar')) throw new Error('--language must be a code such as ar or en');
      const name = basename(o.model);
      if (/[\s:'\\,;[\]=]/.test(name)) throw new Error('rename the model file: letters, digits, dots and dashes only');
      return [{ cwd: dirname(resolve(o.model)), capture: true, args: ['-i', f, '-vn', '-af', `aresample=16000,aformat=channel_layouts=mono,whisper=model=${name}:language=${o.language ?? 'ar'}:format=srt:queue=20:destination=-`, '-f', 'null', '-'] }];
    }
    default: throw new Error(`unknown job "${job}". See --help.`);
  }
}

const show = (exe, s) => `${s.cwd ? `(in ${s.cwd}) ` : ''}${[exe, ...s.args].map(a => (/[\s;[\]()*']/.test(a) ? `"${a}"` : a)).join(' ')}`;

function probe(exe, file) {
  const r = spawnSync(exe, ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file], { encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status !== 0) throw new Error(`cannot read ${file}: ${(r.stderr || '').trim().slice(0, 200)}`);
  const d = JSON.parse(r.stdout), v = d.streams.find(s => s.codec_type === 'video' && !s.disposition?.attached_pic), a = d.streams.find(s => s.codec_type === 'audio');
  const turn = Math.abs(Number(v?.side_data_list?.find(s => s.rotation !== undefined)?.rotation ?? 0)) % 180 === 90;
  return { seconds: Number(d.format.duration) || 0, audio: !!a, video: !!v, w: turn ? v.height : v?.width, h: turn ? v.width : v?.height, turned: turn, codec: v?.codec_name, fps: v?.avg_frame_rate, tags: { ...d.format.tags, ...v?.tags } };
}

async function main(argv) {
  if (!argv.length || argv.includes('--help')) { console.log(HELP); return argv.length ? 0 : 2; }
  const o = parseArgs(argv, FLAGS), [job, ...names] = o._;
  const files = names.map(n => resolve(n));
  if (!files.length) throw new Error('give a file');
  for (const k of ['captions', 'voice', 'music', 'model']) if (o[k]) o[k] = resolve(o[k]);
  for (const f of [...files, o.captions, o.voice, o.music, o.model].filter(Boolean)) if (!existsSync(f) || !statSync(f).isFile()) throw new Error(`no such file: ${f}`);
  if (!['join', 'stills'].includes(job) && files.length > 1) throw new Error(`${job} takes one file`);
  const ff = onPath(['ffmpeg']), fp = onPath(['ffprobe']);
  if (!ff || !fp) throw new Error('ffmpeg and ffprobe are not on the PATH. This script does not install them; see references/free-tools.md in the visual skill.');
  const info = f => probe(fp, f);
  if (job === 'probe') {
    const i = info(files[0]), leads = [];
    console.log(`${i.video ? `${i.w}x${i.h} ${i.codec} ${i.fps} fps${i.turned ? ', stored turned' : ''}, ` : ''}${i.seconds.toFixed(1)} s, ${i.audio ? 'has sound' : 'no sound'}`);
    if (i.video && Math.abs(i.w / i.h - 9 / 16) > 0.01) leads.push(`CC-42 not 9:16 (${(i.w / i.h).toFixed(2)})`);
    if (Object.keys(i.tags).some(k => /location|gps/i.test(k))) leads.push('CC-32 the file carries a location');
    if (i.audio) {
      const m = readLoudness(spawnSync(ff, ['-hide_banner', '-nostdin', '-i', files[0], '-map', '0:a:0', '-af', loudness(-16), '-f', 'null', '-'], { encoding: 'utf8' }).stderr);
      console.log(m ? `loudness ${m.input_i} LUFS, true peak ${m.input_tp} dBTP, range ${m.input_lra} LU` : 'loudness could not be measured (silent?)');
      if (!m) leads.push('CC-42 sound track is silent'); else if (Number(m.input_tp) > -1) leads.push(`CC-42 peak ${m.input_tp} dBTP may distort`);
    }
    leads.forEach(l => console.log(l));
    return leads.length ? 1 : 0;
  }
  if (!o.out) throw new Error('give --out');
  o.out = resolve(o.out);
  const want = { voice: ['.wav'], thumb: ['.png'], photo: ['.png'], cutout: ['.png'], transcribe: ['.srt'] }[job] ?? ['.mp4'];
  if (!want.includes(extname(o.out).toLowerCase())) throw new Error(`--out for ${job} must end in ${want.join(' or ')}`);
  if (existsSync(o.out)) throw new Error(`already exists, choose a new name: ${o.out}`);
  let cues;
  const first = files[0] && !['stills'].includes(job) ? info(files[0]) : {};
  if (job === 'burn') {
    if (!o.captions) throw new Error('burn needs --captions');
    cues = parseCaptions(readFileSync(o.captions, 'utf8'));
    if (cues.problems.length || !cues.cues.length) throw new Error(`fix the captions first with check-captions.mjs: ${cues.problems[0]?.[2] ?? 'no captions found'}`);
  }
  const tmp = o.run && job === 'burn' ? mkdtempSync(join(tmpdir(), 'cc-video-')) : undefined;
  try {
    const steps = plan(job, files, o, info, tmp);
    if (tmp) writeFileSync(join(tmp, 'captions.ass'), toAss(cues.cues, { font: o.font, latin: o.latin, scale: number(o, 'latin-scale', 30, 200, 75), size: number(o, 'text', 20, 300, first.h > first.w ? 110 : 80), bottom: number(o, 'bottom', 0, 90, first.h > first.w ? 36 : 6), w: first.w, h: first.h }));
    let measured = null;
    for (const [n, step] of steps.entries()) {
      const s = typeof step === 'function' ? step(measured ?? Object.fromEntries(['input_i', 'input_tp', 'input_lra', 'input_thresh', 'target_offset'].map(k => [k, '<measured>']))) : step;
      console.log(`${n + 1}. ${show(ff, s)}`);
      if (!o.run) continue;
      const r = spawnSync(ff, ['-hide_banner', '-nostdin', '-n', ...s.args], { cwd: s.cwd, encoding: 'utf8', maxBuffer: 1 << 28 });
      if (r.error || r.status !== 0) { console.error(`FFmpeg failed:\n${(r.error?.message ?? r.stderr).trim().split('\n').slice(-6).join('\n')}`); return 3; }
      if (s.measure) { measured = readLoudness(r.stderr); if (!measured) { console.error('The sound could not be measured. Is it silent?'); return 3; } }
      if (s.capture) { if (!r.stdout.trim()) { console.error('Nothing was recognised.'); return 3; } writeFileSync(o.out, r.stdout, { flag: 'wx' }); }
      // A caption font that is missing is replaced silently; libass says so only in its log.
      if (job === 'burn') for (const l of new Set(r.stderr.match(/fontselect:.*/g) ?? [])) console.log(`font ${l.slice(12)}`);
    }
    if (!o.run) { console.log('Nothing done yet. Add --run.'); return 0; }
    console.log(`Wrote ${o.out}\n${want[0] === '.png' ? 'Now open it and look at it.' : want[0] === '.wav' ? 'Now listen to all of it.' : want[0] === '.srt' ? 'Now correct it.' : 'Now watch it from start to end, once with sound and once without.'}`);
    if (job === 'transcribe') console.log('CC-41 machine transcript: correct every line against the sound before using it.');
    return 0;
  } finally { if (tmp) rmSync(tmp, { recursive: true, force: true }); }
}
const self = process.argv[1] && resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase();
if (self) main(process.argv.slice(2)).then(c => (process.exitCode = c), e => { console.error(`error: ${e.message}`); process.exitCode = 2; });
