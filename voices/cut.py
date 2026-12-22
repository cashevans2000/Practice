"""Cuts one long recording into lines. python3 voices/cut.py <host> <recording> <json list of keys, in order>
Finds the N-1 longest silences, so the speaker can pause inside a line. Prints every line's length so odd ones stand out."""
import sys, json, subprocess, os, re
import numpy as np
host, src, keys = sys.argv[1], sys.argv[2], json.load(open(sys.argv[3])); R = 16000
raw = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-f', 's16le', '-ac', '1', '-ar', str(R), '-'], capture_output=True, check=True).stdout, np.int16) / 32768
hop = 160; n = len(raw) // hop; rms = np.sqrt((raw[:n * hop].reshape(n, hop) ** 2).mean(1)); on = rms > max(0.006, np.percentile(rms, 95) * 0.035)
idx = np.flatnonzero(on); first, last = idx[0], idx[-1]; gaps = []; g = None
for i in range(first, last + 1):
    if not on[i]: g = i if g is None else g
    elif g is not None: gaps.append((i - g, g, i)); g = None
gaps.sort(reverse=True); need = len(keys) - 1; use = sorted(gaps[:need], key=lambda x: x[1])
if need: print(f'shortest pause between lines {use and min(u[0] for u in use) / 100}s, longest pause inside a line {gaps[need][0] / 100 if len(gaps) > need else 0}s')
if len(use) < need: sys.exit('not enough pauses')
edges = [first] + [x for u in use for x in (u[1], u[2])] + [last + 1]; d = 'client/static/voices'; os.makedirs(d, exist_ok=True); p = d + '/index.json'
J = json.load(open(p)) if os.path.exists(p) else {'files': {}, 'clips': {}, 'text': {}}
J['files'][host] = host + '.mp3'
for k, key in enumerate(keys):
    a, b = max(0, edges[2 * k] / 100 - 0.05), min(len(raw) / R, edges[2 * k + 1] / 100 + 0.14); text = None
    if key.startswith('='): text, key = key[1:], f'{host}_{k}'
    J['clips'][key] = [host, round(a, 2), round(b - a, 2)]
    if text: J['text'][re.sub(r'\s+', ' ', re.sub(r'[^a-z0-9 ]+', '', text.lower())).strip()] = key
    print(f'{key:14} {b - a:5.2f}s  {text or ""}')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-ac', '1', '-ar', '44100', '-b:a', '80k', '-af', 'loudnorm=I=-15:TP=-1.5:LRA=9', f'{d}/{host}.mp3'], check=True); json.dump(J, open(p, 'w'), separators=(',', ':'))
