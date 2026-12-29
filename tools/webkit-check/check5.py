import sys,json,time
from playwright.sync_api import sync_playwright
OUT=sys.argv[1];URL='https://rotorlsus-ops.github.io/rrc-calc/kitchen/'
res={}
with sync_playwright() as p:
  for name,bt,vp in [('iphone','webkit',{'width':390,'height':844}),('tablet','chromium',{'width':800,'height':1280})]:
    r={'errors':[]};b=getattr(p,bt).launch();ctx=b.new_context(viewport=vp,device_scale_factor=2);pg=ctx.new_page()
    pg.on('pageerror',lambda e:r['errors'].append(str(e)[:200]))
    tot=[0];pg.on('response',lambda resp:tot.__setitem__(0,tot[0]+int(resp.headers.get('content-length','0') or 0)))
    t0=time.time()
    for i in range(30):
      pg.goto(URL+'?t='+str(int(time.time())),wait_until='load')
      if pg.evaluate("typeof IMGS!=='undefined'&&!!IMGS.bear"):break
      time.sleep(20)
    r['load_s']=round(time.time()-t0,1);r['has_imgs']=pg.evaluate("typeof IMGS!=='undefined'?Object.keys(IMGS).length:0")
    pg.wait_for_timeout(3000);pg.screenshot(path=f'{OUT}/{name}_live_title.png')
    r['bytes_online_first']=tot[0]
    ok=pg.evaluate("navigator.serviceWorker?navigator.serviceWorker.ready.then(()=>true):false");pg.wait_for_timeout(9000)
    r['sw']=ok;r['cached']=pg.evaluate("caches.open('kms-kitchen-v16').then(c=>c.keys()).then(k=>k.length).catch(e=>-1)")
    ctx.set_offline(True)
    try:
      pg.reload(wait_until='load');pg.wait_for_timeout(2500)
      r['offline_title']=pg.evaluate("document.body.innerText.slice(0,40)")
      r['offline_img']=pg.evaluate("fetch('img/bear.webp?v='+IMGV).then(x=>x.ok).catch(e=>'fail '+e)")
      pg.evaluate("goMap&&goMap()") if pg.evaluate("typeof goMap==='function'") else None
      pg.wait_for_timeout(800);pg.evaluate("D.mast={};D.rev={};startLevel('zoo',1)");pg.wait_for_timeout(1500)
      r['offline_imgs_drawn']=pg.evaluate("Array.from(document.querySelectorAll('image')).filter(i=>i.getBBox().width>0).length")
      pg.screenshot(path=f'{OUT}/{name}_offline_zoo.png')
    except Exception as e:r['offline_err']=str(e)[:200]
    res[name]=r;b.close()
print(json.dumps(res,ensure_ascii=False,indent=1))
