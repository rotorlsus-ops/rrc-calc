"""KMS 快樂小鎮 전체 화면 점검: 13곳 × 모든 단계 × 中/EN/한, 아이폰(WebKit)·갤럭시 폴드/태블릿(Chromium) 크기로
화면 그림을 남기고, 글씨 넘침·화면 밖으로 나간 요소·스크립트 오류를 숫자로 센다."""
import json, os, sys, io
from playwright.sync_api import sync_playwright
from PIL import Image

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
VIEWS = [("iphone_inapp", "webkit", 390, 664, True), ("iphone_safari", "webkit", 390, 844, True),
         ("fold_cover", "chromium", 412, 960, True), ("fold_open", "chromium", 840, 760, True), ("tablet", "chromium", 800, 1280, True)]
MEASURE = """()=>{const app=document.getElementById('app').getBoundingClientRect();const scr=document.querySelector('.scr.on');const bad=[];
 const sel='.instr,.opt,.bubble,.narr,.tipbox,.wl,.btn,.pilltag,.lvb,.listcard,.receipt,.eqbox,.ltwo,.ltw,.round,.tab,.fbchip,.mopt';
 for(const r of [scr,document.getElementById('ov')]){if(!r||(r.id==='ov'&&r.style.display!=='block'))continue;
  for(const e of r.querySelectorAll(sel)){const st=getComputedStyle(e);if(st.display==='none'||st.visibility==='hidden'||!e.offsetParent&&st.position!=='fixed')continue;
   const b=e.getBoundingClientRect();if(b.width<4||b.height<4)continue;const txt=(e.textContent||'').trim().slice(0,30);
   if(e.scrollWidth>e.clientWidth+3||e.scrollHeight>e.clientHeight+3){/* 안 보이는 넘침만 문제로 */const kids=[...e.querySelectorAll('*')].filter(k=>{const kb=k.getBoundingClientRect();return kb.width>0&&(kb.right>b.right+3||kb.bottom>b.bottom+3||kb.left<b.left-3||kb.top<b.top-3)&&k.textContent.trim();});
     if(kids.length)bad.push(['overflow',e.className.split(' ').slice(0,2).join('.'),txt]);}
   if(b.right>app.right+2||b.left<app.left-2||b.bottom>app.bottom+2||b.top<app.top-2)bad.push(['outside',e.className.split(' ').slice(0,2).join('.'),txt]);}}
 return {cur,bad:bad.slice(0,8)};}"""
report = {}
with sync_playwright() as p:
    engines = {"webkit": p.webkit.launch(), "chromium": p.chromium.launch()}
    for vname, eng, w, h, mob in VIEWS:
        ctx = engines[eng].new_context(viewport={"width": w, "height": h}, device_scale_factor=2, is_mobile=(eng != "webkit" or True) if eng != "chromium" else True, has_touch=True)
        pg = ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        pg.goto("http://127.0.0.1:8000/kitchen/index.html")
        pg.wait_for_timeout(900)
        places = pg.evaluate("PORDER")
        for lang in ["zh", "en", "ko"]:
            thumbs = []
            def shot(tag):
                m = pg.evaluate(MEASURE)
                report[f"{vname}:{lang}:{tag}"] = m
                im = Image.open(io.BytesIO(pg.screenshot())).convert("RGB")
                thumbs.append(im.resize((im.width // 5, im.height // 5)))
            pg.evaluate(f"D.lang='{lang}';save();refreshAll();goTitle()")
            pg.wait_for_timeout(300); shot("title")
            pg.evaluate("openMap()"); pg.wait_for_timeout(300); shot("map")
            pg.evaluate("openBook()"); pg.wait_for_timeout(300); shot("book")
            pg.evaluate("openFeedback()"); pg.wait_for_timeout(200); shot("feedback-gate")
            pg.evaluate("fbForm()"); pg.wait_for_timeout(200); shot("feedback-form")
            pg.evaluate("fbClose()")
            for pl in places:
                nl = pg.evaluate(f"NLV('{pl}')")
                pg.evaluate(f"openLevels('{pl}')"); pg.wait_for_timeout(250); shot(f"{pl}-levels")
                for lv in range(1, nl + 1):
                    pg.evaluate(f"D.mast={{}};D.rev={{}};startLevel('{pl}',{lv})")
                    pg.wait_for_timeout(900)
                    if pg.evaluate("!!document.querySelector('.scr.on .learntag')"):
                        shot(f"{pl}{lv}-learn")
                        pg.evaluate("(()=>{const b=[...document.querySelectorAll('.scr.on .btn')].find(e=>/跳過|Skip|건너뛰기|開始|Start|시작/.test(e.textContent));if(b)b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));})()")
                        pg.wait_for_timeout(900)
                    pg.wait_for_timeout(1300)
                    shot(f"{pl}{lv}")
            cols = 10
            th = thumbs[0].height; tw = thumbs[0].width
            sheet = Image.new("RGB", (cols * (tw + 4), ((len(thumbs) + cols - 1) // cols) * (th + 4)), "white")
            for k, im in enumerate(thumbs):
                sheet.paste(im, ((k % cols) * (tw + 4), (k // cols) * (th + 4)))
            sheet.save(os.path.join(OUT, f"{vname}_{lang}.png"))
        report[f"{vname}:errors"] = errs
        ctx.close()
    for b in engines.values():
        b.close()
json.dump(report, open(os.path.join(OUT, "report.json"), "w"), ensure_ascii=False, indent=0)
probs = {k: v for k, v in report.items() if isinstance(v, dict) and v["bad"]}
print("screens", sum(1 for v in report.values() if isinstance(v, dict)), "with problems", len(probs))
for k, v in report.items():
    if k.endswith(":errors") and v:
        print(k, v[:5])
seen = {}
for k, v in probs.items():
    for b in v["bad"]:
        key = (k.split(":")[0], b[0], b[1], b[2])
        seen.setdefault(key, []).append(k.split(":", 1)[1])
for key, where in sorted(seen.items(), key=lambda x: -len(x[1]))[:80]:
    print(len(where), key, where[:4])
