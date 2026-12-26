"""KMS 快樂小鎮 중국어·영어 음성 파일 만들기 (MeloTTS, MIT 라이선스).
아이폰은 기기 음성(speechSynthesis)이 막히는 일이 있어, 한국어처럼 미리 만든 mp3 를 튼다.
phrases.json 의 {해시: 문장} 중 아직 mp3 가 없는 것만 만든다.
사용: python synth.py <zh|en> <phrases.json> <출력 폴더> <몇 번째 조각> <조각 수>"""
import json, os, re, subprocess, sys

def zh_read(t, cc):
    t = t.replace('KMS', 'K M S').replace('×', '乘').replace('＋', '加').replace('+', '加')
    t = re.sub(r'\s*[=＝]\s*[?？]', '等於多少？', t).replace('=', '等於').replace('＝', '等於').replace('→', '，')
    t = re.sub(r'(\d+):(\d\d)', lambda m: m.group(1) + '點' + (m.group(2).lstrip('0') or '') + ('分' if m.group(2) != '00' else ''), t)
    t = re.sub(r'[\u3105-\u312f\u02c7\u02ca\u02cb\u02d9]', '', t)  # 注音符號는 읽지 않음 (글자 놀이는 例字로 말함)
    t = t.replace('…', '，').replace('~', '').replace('、', '，')
    t = cc.convert(t)
    t = re.sub(r'[^\u4e00-\u9fffA-Za-z0-9，。！？、：,.!?: ]', '', t)
    t = re.sub(r'[「」『』《》“”"\'()（）\[\]]', '', t)
    return re.sub(r'\s+', ' ', t).strip()

ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
TENS = 'x x twenty thirty forty fifty sixty seventy eighty ninety'.split()
def en_num(n):
    n = int(n)
    if n < 20: return ONES[n]
    if n < 100: return TENS[n // 10] + ('' if n % 10 == 0 else ' ' + ONES[n % 10])
    if n < 1000: return ONES[n // 100] + ' hundred' + ('' if n % 100 == 0 else ' ' + en_num(n % 100))
    return str(n)

def en_read(t):
    t = t.replace('KMS', 'K M S').replace('×', ' times ').replace('+', ' plus ')
    t = re.sub(r'\s*=\s*\?', ' equals what?', t).replace('=', ' equals ').replace('→', ', ')
    t = re.sub(r'\$(\d+)', r'\1 dollars', t)
    t = t.replace('…', ', ').replace('~', '')
    t = re.sub(r'(\d+):(\d\d)', lambda m: en_num(m.group(1)) + ' ' + (en_num(m.group(2)) if m.group(2) != '00' else "o'clock"), t)
    t = re.sub(r'\b0(\d)\b', lambda m: 'oh ' + ONES[int(m.group(1))], t)
    t = re.sub(r'\d+', lambda m: en_num(m.group(0)), t)
    t = re.sub(r'[^\x20-\x7e]', ' ', t)
    return re.sub(r'\s+', ' ', t).strip()

def norm_loud(wav):
    """소리 크기를 한국어 음성 파일과 비슷하게 (MeloTTS 중국어는 아주 작게 나온다)."""
    import numpy as np, soundfile as sf
    x, sr = sf.read(wav)
    pk = float(np.abs(x).max()); rm = float(np.sqrt((x ** 2).mean()))
    if pk > 1e-4:
        sf.write(wav, np.clip(x * min(0.62 / pk, 0.13 / max(rm, 1e-6)), -0.98, 0.98), sr)

def is_short(lang, t):
    """한두 글자(영어는 한 낱말)만 있는 말: 혼자 주면 빈 소리나 잘린 소리가 나온다."""
    if lang == 'zh':
        return len(re.sub(r'[^\u4e00-\u9fff0-9×=+]', '', t)) <= 2
    return len(re.findall(r'[A-Za-z0-9]+', t)) == 1 and len(t.strip(' .!?')) <= 4

def middle_one(wav, out):
    """세 번 말한 소리에서 가운데 한 번만 남긴다. 첫 번째는 소리가 작게 먹히는 일이 있어서 가운데를 쓴다.
    1/3, 2/3 근처에서 가장 조용한 곳을 찾아 자른다."""
    import numpy as np, soundfile as sf
    x, sr = sf.read(wav)
    if x.ndim > 1:
        x = x.mean(axis=1)
    fr = int(sr * 0.02)
    n = len(x) // fr
    if n < 12:
        sf.write(out, x, sr); return
    rms = np.sqrt(np.convolve((x[:n * fr].reshape(n, fr) ** 2).mean(axis=1), np.ones(3) / 3, mode='same'))
    def quiet(lo, hi):
        lo, hi = int(n * lo), max(int(n * lo) + 1, int(n * hi))
        return lo + int(np.argmin(rms[lo:hi]))
    # 문장 사이 쉼은 낱말 사이 쉼보다 길다: 조용한 구간 중 가장 긴 두 개 사이가 가운데 한 번
    sil = rms < rms.max() * 0.05
    runs, i = [], 0
    while i < n:
        if sil[i]:
            j = i
            while j < n and sil[j]:
                j += 1
            if 0.12 * n < (i + j) / 2 < 0.88 * n:
                runs.append((j - i, i, j))
            i = j
        else:
            i += 1
    if len(runs) >= 2:
        two = sorted(sorted(runs, reverse=True)[:2], key=lambda r: r[1])
        c1, c2 = two[0][2], two[1][1]
    else:
        c1, c2 = quiet(0.2, 0.46), quiet(0.54, 0.8)
    # 가운데 토막 앞뒤의 조용한 부분(작은 숨소리 포함)은 소리 크기에 맞춰 잘라 낸다
    seg = rms[c1:c2 + 1]
    loud = np.where(seg > seg.max() * 0.08)[0]
    if len(loud):
        c1, c2 = c1 + max(0, loud[0] - 2), c1 + min(len(seg) - 1, loud[-1] + 2)
    sf.write(out, x[c1 * fr:(c2 + 1) * fr], sr)

def main():
    lang, src, outdir, part, parts = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5])
    os.makedirs(outdir, exist_ok=True)
    phrases = json.load(open(src, encoding='utf-8'))
    force = os.environ.get('FORCE') == '1'  # 다시 만들기 (말 빠르기를 바꿨을 때)
    todo = [(h, t) for h, t in sorted(phrases.items()) if force or not os.path.exists(os.path.join(outdir, h + '.mp3'))]
    todo = todo[part::parts]
    print(lang, 'to make', len(todo), flush=True)
    if not todo:
        return
    from melo.api import TTS
    if lang == 'zh':
        import opencc
        cc = opencc.OpenCC('t2s')
        model = TTS(language='ZH', device='cpu'); spk = model.hps.data.spk2id['ZH']; speed = 0.68
    else:
        model = TTS(language='EN', device='cpu'); spk = model.hps.data.spk2id['EN-US']; speed = 0.76
    for i, (h, t) in enumerate(todo):
        wav = '/tmp/' + h + '.wav'
        text = zh_read(t, cc) if lang == 'zh' else en_read(t)
        if not text or not re.search(r'[\u4e00-\u9fffA-Za-z0-9]', text):
            continue
        if lang == 'zh' and not re.search(r'[。！？，.!?]$', text):
            text += '。'
        short = is_short(lang, t)  # 한두 글자: 반복해서 자르면 여러 번 들어가서, 혼자 천천히 말하게 하고 끝을 살살 자른다
        try:
            model.tts_to_file(text, spk, wav, speed=speed * (0.8 if short else 1), quiet=True)
        except Exception as e:  # 한 문장이 안 돼도 나머지는 계속
            print('fail', h, t, e, flush=True)
            continue
        mp3 = os.path.join(outdir, h + '.mp3')
        norm_loud(wav)
        trim = '-55dB' if short else '-45dB'
        for af in ('silenceremove=start_periods=1:start_threshold=%s,areverse,silenceremove=start_periods=1:start_threshold=%s,areverse,' % (trim, trim), ''):
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-af', af + 'asetrate=44100*1.04,aresample=44100',
                            '-ac', '1', '-b:a', '40k', mp3], check=True)
            r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp3], capture_output=True, text=True)
            try:
                ok = float(r.stdout.strip()) >= 0.15
            except ValueError:
                ok = False
            if ok:  # 소리 자르기가 전부 지워 버리면 자르지 않고 다시
                break
        else:
            os.remove(mp3)  # 빈 소리: 파일을 두지 않으면 게임이 폰 음성으로 말한다
            print('empty', h, t, flush=True)
        os.remove(wav)
        if i % 50 == 0:
            print(i, '/', len(todo), t, '->', text, flush=True)

if __name__ == '__main__':
    main()
