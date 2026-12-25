"""KMS 快樂小鎮 조각 퍼즐을 아이폰과 같은 WebKit 엔진으로 열어, 그림 49가지 × 5단계를 화면 그림으로 남기고 숫자로 검사한다."""
import json, os, sys, io
from playwright.sync_api import sync_playwright
from PIL import Image

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
VIEWS = [("inapp", 390, 664), ("safari", 390, 844)]
report = {}
with sync_playwright() as p:
    br = p.webkit.launch()
    for name, w, h in VIEWS:
        ctx = br.new_context(viewport={"width": w, "height": h}, device_scale_factor=2, is_mobile=True, has_touch=True)
        pg = ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto("http://127.0.0.1:8000/kitchen/index.html")
        pg.wait_for_timeout(800)
        pg.evaluate("D.lang='ko';refreshAll();")
        n = pg.evaluate("PZSUB.length")
        sheets = []
        for i in range(n):
            row = []
            for lv in range(1, 6):
                pg.evaluate(f"SES={{pl:'puzzle',lv:{lv},round:1,queue:['0','{i}'],base:2,rounds:2,requeued:[],qwrong:0,wrong:0,learned:1}};window.__img=null;openPuzzle();")
                pg.wait_for_function("pz&&pz.ps&&pz.els.length>0", timeout=8000)
                pg.wait_for_timeout(150)
                m = pg.evaluate("""()=>{const P=document.querySelector('#pzl>div:last-child')||null;const pr=pzPlay.getBoundingClientRect();const S0=pr.width/360;
                  const rs=pz.els.map(e=>{const r=e.getBoundingClientRect();return [(r.left-pr.left)/S0,(r.top-pr.top)/S0,r.width/S0,r.height/S0];});
                  let ov=0;for(let a=0;a<rs.length;a++)for(let b=a+1;b<rs.length;b++){const A=rs[a],B=rs[b];const ix=Math.min(A[0]+A[2],B[0]+B[2])-Math.max(A[0],B[0]),iy=Math.min(A[1]+A[3],B[1]+B[3])-Math.max(A[1],B[1]);if(ix>2&&iy>2)ov++;}
                  const out=rs.filter(r=>r[0]<-1||r[1]<pz.BY+200||r[0]+r[2]>361||r[1]+r[3]>588).length;
                  const tip=document.querySelector('#pzl .instr').getBoundingClientRect();const tipB=(tip.bottom-pr.top)/S0;
                  const canv=pz.els.every(e=>e.querySelector('canvas'));
                  const minS=Math.min(...rs.map(r=>Math.min(r[2],r[3])));
                  return {n:pz.ps.length,sc:pz.sc,ov,out,tipBottom:tipB,boardTop:pz.BY-8,canvas:canv,minSide:minS};}""")
                a = pg.screenshot()
                pg.evaluate("for(let k=0;k<pz.ps.length;k++)pzAuto(k)")
                pg.wait_for_timeout(120)
                b = pg.screenshot()
                report[f"{name}:{i}:{lv}"] = m
                for img in (a, b):
                    im = Image.open(io.BytesIO(img)).convert("RGB")
                    row.append(im.resize((im.width // 4, im.height // 4)))
            sheet = Image.new("RGB", (sum(x.width + 4 for x in row), row[0].height), "white")
            x = 0
            for im in row:
                sheet.paste(im, (x, 0)); x += im.width + 4
            sheet.save(os.path.join(OUT, f"{name}_{i:02d}.png"))
        report[f"{name}:errors"] = errs
        ctx.close()
    br.close()
json.dump(report, open(os.path.join(OUT, "report.json"), "w"), indent=0)
bad = {k: v for k, v in report.items() if isinstance(v, dict) and (v["ov"] or v["out"] or not v["canvas"] or v["tipBottom"] > v["boardTop"] or v["minSide"] < 28)}
print("checked", len(report), "problems", len(bad))
for k, v in list(bad.items())[:40]:
    print(k, v)
