"""아이폰(WebKit, 아이폰 UA)에서 중국어·영어 말이 음성 파일로 나오는지 점검."""
import json, sys, random
from playwright.sync_api import sync_playwright
UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1"
out = {}
with sync_playwright() as p:
    b = p.webkit.launch()
    ctx = b.new_context(viewport={"width": 390, "height": 844}, user_agent=UA, has_touch=True, is_mobile=True, device_scale_factor=2)
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.goto("http://127.0.0.1:8000/kitchen/index.html"); pg.wait_for_timeout(1200)
    pg.touchscreen.tap(195, 600); pg.mouse.click(195, 600); pg.wait_for_timeout(500)
    out["env"] = pg.evaluate("({ios:IOS,ac:!!AC&&AC.state,ss:'speechSynthesis' in window})")
    pg.evaluate("""window.__k=0;window.__d=0;window.__ok=0;window.__fail=0;const _ks=koSpeak;koSpeak=function(hs,g,f){__k++;return _ks(hs,g,()=>{__fail++;if(f)f();});};
      const _ds=devSpeak;devSpeak=function(){__d++;return _ds.apply(this,arguments);};D.sound=true;""")
    for lg in ["zh", "en"]:
        pg.evaluate(f"D.lang='{lg}';clLoadIdx('{lg}')"); pg.wait_for_timeout(2500)
        P = json.load(open(f"kitchen/{lg}/phrases.json", encoding="utf-8"))
        random.seed(1); sample = random.sample(list(P.values()), 25)
        res = {"idx": pg.evaluate(f"CLIDX.{lg}?Object.keys(CLIDX.{lg}).length:0")}
        pg.evaluate("__k=0;__d=0;__fail=0")
        played = 0
        for t in sample:
            pg.evaluate("t=>{stopSpeak();spUntil=0;say(t);}", t); pg.wait_for_timeout(900)
            played += pg.evaluate("koSrc.length>0?1:0")
        res.update(pg.evaluate("({file:__k,device:__d,fail:__fail})")); res["sources_started"] = played; res["of"] = len(sample)
        # 실제 놀이: 시장 1단계 들어가서 첫 말
        pg.evaluate("__k=0;__d=0;stopSpeak();openMap()"); pg.wait_for_timeout(800)
        pg.evaluate("try{openLevels('market')}catch(e){}"); pg.wait_for_timeout(600)
        pg.evaluate("try{startLevel('market',1)}catch(e){}"); pg.wait_for_timeout(3500)
        res["game"] = pg.evaluate("({file:__k,device:__d,scr:cur})")
        out[lg] = res
    out["errors"] = errs[:10]
    b.close()
print(json.dumps(out, ensure_ascii=False, indent=1))
