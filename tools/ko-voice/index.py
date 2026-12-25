"""kitchen/ko/index.json: {해시: 길이(초)} — 게임이 어떤 음성 파일이 있는지 알게."""
import json, os, subprocess, sys
d = sys.argv[1]
idx = {}
for f in sorted(os.listdir(d)):
    if f.endswith('.mp3'):
        r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', os.path.join(d, f)], capture_output=True, text=True)
        try:
            idx[f[:-4]] = round(float(r.stdout.strip()), 2)
        except ValueError:
            pass
json.dump(idx, open(os.path.join(d, 'index.json'), 'w'), separators=(',', ':'))
print('index', len(idx))
