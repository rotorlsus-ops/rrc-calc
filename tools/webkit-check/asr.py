"""만든 음성 파일을 받아쓰기(Whisper)로 들어 보고, 원래 문장과 얼마나 같은지 점검."""
import json, random, re, sys, os
from faster_whisper import WhisperModel
import opencc
cc = opencc.OpenCC('s2t')
m = WhisperModel('small', device='cpu', compute_type='int8')
def norm(s, lg):
    s = s.lower()
    if lg == 'zh':
        s = cc.convert(s)
        return re.sub(r'[^\u4e00-\u9fff0-9]', '', s)
    return re.sub(r'[^a-z0-9 ]', '', s).split()
def ed(a, b):
    d = list(range(len(b) + 1))
    for i in range(1, len(a) + 1):
        p, d[0] = d[0], i
        for j in range(1, len(b) + 1):
            p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] != b[j - 1]))
    return d[len(b)]
out = {}
for lg in ['zh', 'en', 'ko']:
    P = json.load(open(f'kitchen/{lg}/phrases.json', encoding='utf-8'))
    have = [h for h in P if os.path.exists(f'kitchen/{lg}/{h}.mp3')]
    random.seed(7); smp = random.sample(have, min(40, len(have)))
    errs = 0; tot = 0; bad = []
    for h in smp:
        segs, _ = m.transcribe(f'kitchen/{lg}/{h}.mp3', language=lg, beam_size=1)
        heard = ''.join(s.text for s in segs)
        a, b = norm(P[h], lg), norm(heard, lg)
        e = ed(a, b); errs += e; tot += max(1, len(a))
        if e > max(1, len(a) * 0.34): bad.append([P[h], heard.strip()])
    out[lg] = {'sample': len(smp), 'error_rate': round(errs / tot, 3), 'bad': bad[:12]}
    print(lg, json.dumps(out[lg], ensure_ascii=False), flush=True)
