"""스타일 점검: 아이폰(WebKit)·태블릿(Chromium)에서 첫 화면·지도·각 놀이 1단계 화면 그림."""
import json, os, sys, io
from playwright.sync_api import sync_playwright
from PIL import Image
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
LANG = sys.argv[2] if len(sys.argv) > 2 else "zh"
VIEWS = [("iphone", "webkit", 390, 844), ("tablet", "chromium", 800, 1280)]
rep = {}
with sync_playwright() as p:
    for vname, eng, w, h in VIEWS:
        b = getattr(p, eng).launch()
        ctx = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=2, is_mobile=True, has_touch=True)
        pg = ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        pg.goto("http://127.0.0.1:8000/kitchen/index.html"); pg.wait_for_timeout(1200)
        thumbs = []
        def shot(tag, full=False):
            png = pg.screenshot(); im = Image.open(io.BytesIO(png)).convert("RGB")
            if full: im.save(os.path.join(OUT, f"{vname}_{tag}.png"))
            thumbs.append((tag, im.resize((im.width // 3, im.height // 3))))
        pg.evaluate(f"D.lang='{LANG}';save();refreshAll();goTitle()"); pg.wait_for_timeout(500); shot("title", True)
        pg.evaluate("openMap()"); pg.wait_for_timeout(500); shot("map", True)
        pg.evaluate("openLevels('market')"); pg.wait_for_timeout(300); shot("levels", True)
        for pl in pg.evaluate("PORDER"):
            pg.evaluate(f"D.mast={{}};D.rev={{}};startLevel('{pl}',1)"); pg.wait_for_timeout(1200)
            if pg.evaluate("!!document.querySelector('.scr.on .learntag')"):
                shot(f"{pl}-learn", True)
                pg.evaluate("(()=>{const b=[...document.querySelectorAll('.scr.on .btn')].find(e=>/跳過|Skip|건너뛰기|開始|Start|시작/.test(e.textContent));if(b)b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));})()")
                pg.wait_for_timeout(900)
            pg.wait_for_timeout(1300); shot(pl, True)
        for dish,v in [('tea','mango'),('chicken','chili'),('tanghulu','tomato')]:
            pg.evaluate(f"show('stall');cust={{a:ANIMALS[0],want:'{dish}',vr:'{v}',mode:'pic',st:'order',wrong:0}};drawBubble()"); pg.wait_for_timeout(700); shot(f"order-{dish}", True)
            pg.evaluate(f"startCook('{dish}')"); pg.wait_for_timeout(900)
            if dish=='chicken':
                pg.evaluate("ks.order='chili';si=RECIPES.chicken.findIndex(s=>String(s.t).indexOf('Sprinkle')>=0);runStep()")
            pg.wait_for_timeout(5200); shot(f"cook-{dish}", True)
        pg.evaluate("cust=null;startCook('tea')"); pg.wait_for_timeout(900); shot("kitchen", True)
        pg.evaluate("SES={pl:'market',lv:1,round:0,queue:[],base:1,rounds:1,requeued:[],qwrong:{},wrong:0,got:[]};try{levelDone()}catch(e){console.log(e)}"); pg.wait_for_timeout(900); shot("clear", True)
        pg.evaluate("/*pzforce*/SES={pl:'puzzle',lv:2,round:0,queue:[String(PZSUB.findIndex(p=>p[1]==='bear'))],base:1,rounds:1,requeued:[],qwrong:{},wrong:0,got:[]};try{openPuzzle()}catch(e){console.log(e)}"); pg.wait_for_timeout(2500); shot("puzzle-bear", True)
        pg.evaluate("openBook()"); pg.wait_for_timeout(300); shot("book", True)
        pg.evaluate("openFeedback()"); pg.wait_for_timeout(200); shot("feedback", True); pg.evaluate("fbClose()")
        tw, th = thumbs[0][1].size; cols = 8
        sheet = Image.new("RGB", (cols * (tw + 4), ((len(thumbs) + cols - 1) // cols) * (th + 4)), "white")
        for k, (t, im) in enumerate(thumbs): sheet.paste(im, ((k % cols) * (tw + 4), (k // cols) * (th + 4)))
        sheet.save(os.path.join(OUT, f"sheet_{vname}.png"))
        rep[vname] = {"errors": errs, "shots": [t for t, _ in thumbs]}
        b.close()
print(json.dumps(rep, ensure_ascii=False))
