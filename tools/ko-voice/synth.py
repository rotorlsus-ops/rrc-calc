"""KMS 快樂小鎮 한국어 음성 파일 만들기 (MeloTTS, MIT 라이선스).
phrases.json 의 {해시: 문장} 중 아직 mp3 가 없는 것만 만든다.
사용: python synth.py <phrases.json> <출력 폴더> <몇 번째 조각> <조각 수>"""
import json, os, re, subprocess, sys

SINO = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구']
NATIVE1 = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉']
NATIVE10 = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔']
COUNTERS = '시|개|마리|병|번|통|모|봉지|살'

def sino(n):
    n = int(n)
    if n == 0:
        return '영'
    out = ''
    for unit, word in ((1000, '천'), (100, '백'), (10, '십')):
        d = n // unit
        if d:
            out += ('' if d == 1 else SINO[d]) + word
        n %= unit
    return out + SINO[n]

def native(n):
    n = int(n)
    if n >= 100:
        return sino(n)
    return NATIVE10[n // 10] + NATIVE1[n % 10]

def ko_read(t):
    t = t.replace('KMS', '케이엠에스').replace('×', ' 곱하기 ')
    t = re.sub(r'\s*=\s*\?', ' 는 얼마예요?', t).replace('=', ' 은 ').replace('→', ' ').replace('+', ' 더하기 ')
    t = re.sub(r'(\d+)\.(\d+)', lambda m: sino(m.group(1)) + ' 점 ' + ' '.join(SINO[int(c)] if c != '0' else '영' for c in m.group(2)), t)
    t = re.sub(r'(\d+)\s*(' + COUNTERS + ')', lambda m: native(m.group(1)) + ' ' + m.group(2), t)
    t = re.sub(r'\d+', lambda m: sino(m.group(0)), t)
    t = t.replace('~', '').replace('…', '')
    return re.sub(r'\s+', ' ', t).strip()

def main():
    src, outdir, part, parts = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
    os.makedirs(outdir, exist_ok=True)
    phrases = json.load(open(src, encoding='utf-8'))
    todo = [(h, t) for h, t in sorted(phrases.items()) if not os.path.exists(os.path.join(outdir, h + '.mp3'))]
    todo = todo[part::parts]
    print('to make', len(todo), flush=True)
    if not todo:
        return
    from melo.api import TTS
    model = TTS(language='KR', device='cpu')
    spk = model.hps.data.spk2id['KR']
    for i, (h, t) in enumerate(todo):
        wav = '/tmp/' + h + '.wav'
        text = ko_read(t)
        text = re.sub(r'[^가-힣0-9A-Za-z ,.!?\'"]', ' ', text).strip()
        if not re.search('[가-힣]', text):
            text = text + '.'
        try:
            model.tts_to_file(text, spk, wav, speed=0.92, quiet=True)
        except Exception as e:  # 한 문장이 안 돼도 나머지는 계속
            print('fail', h, t, e, flush=True)
            continue
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,asetrate=44100*1.04,aresample=44100',
                        '-ac', '1', '-b:a', '40k', os.path.join(outdir, h + '.mp3')], check=True)
        os.remove(wav)
        if i % 50 == 0:
            print(i, '/', len(todo), t, '->', text, flush=True)

if __name__ == '__main__':
    main()
