# Random use of the wall, checked against a separate scorer fed the points read back from the drawn lead. fuzz.py page.html|url [seeds] [browser]
import sys, random, re
from playwright.sync_api import sync_playwright
u=sys.argv[1]; u=u if '://' in u else 'file://'+u; n=int(sys.argv[2]); br=sys.argv[3] if len(sys.argv)>3 else 'chromium'
D=lambda s:f'{s[0]}–{s[1]}'
def race(pts,i,to,by,cap=10**9): # one game of points from index i: (winner or None, score, next index)
    s=[0,0]
    while i<len(pts):
        s[0 if pts[i] else 1]+=1; i+=1; m=max(s)
        if (m>=to and abs(s[0]-s[1])>=by) or m>=cap: return (s[0]>s[1]),s,i
    return None,s,i
def tennis(pts,best,noad=False,last=None):
    need=best//2+1; won=[0,0]; sets=[]; i=0
    while True:
        g=[0,0]; dec=won[0]==won[1]==need-1
        if dec and last=='mtb':
            w,s,i=race(pts,i,10,2)
            if w is None: return None,sets,D(s),i
            sets.append(D(s)); won[0 if w else 1]+=1; return won[0]>won[1],sets,'',i
        while True:
            tb=g==[6,6]
            w,s,i=race(pts,i,(10 if dec and best==5 else 7) if tb else 4, 2 if tb or not noad else 1)
            if w is None:
                a,b=s
                if tb: t=D(s)
                elif noad: t='–'.join('0 15 30 40'.split()[x] for x in s)
                elif a>=3 and b>=3: t='deuce' if a==b else 'Ad–40' if a>b else '40–Ad'
                else: t='–'.join('0 15 30 40'.split()[x] for x in s)
                return None,sets,f'{D(g)}  {t}',i
            g[0 if w else 1]+=1
            if tb or (max(g)>=6 and abs(g[0]-g[1])>=2): break
        sets.append(D(g)+(f'({min(s)})' if tb else '')); won[0 if g[0]>g[1] else 1]+=1
        if max(won)==need: return won[0]>won[1],sets,'',i
def rally(pts,best,to,cap=10**9,last=None):
    need=best//2+1; won=[0,0]; sets=[]; i=0
    while max(won)<need:
        dec=won[0]==won[1]==need-1; w,s,i=race(pts,i,last if dec and last else to,2,cap)
        if w is None: return None,sets,D(s),i
        sets.append(D(s)); won[0 if w else 1]+=1
    return won[0]>won[1],sets,'',i
def lead(pts):
    s=[0,0]
    for i,p in enumerate(pts):
        s[0 if p else 1]+=1
        if abs(s[0]-s[1])==16: return s[0]>s[1],[],'',i+1
    return None,[],D(s),len(pts)
FM=[lambda p:tennis(p,5),lambda p:tennis(p,3),lambda p:tennis(p,3,True,'mtb'),lambda p:rally(p,5,25,last=15),lambda p:rally(p,7,11),lambda p:rally(p,3,21,30),lambda p:rally(p,3,15,21),lead]
READ="""()=>({pl:document.querySelector('.walk polyline').getAttribute('points').trim().split(' ').map(s=>s.split(',').map(Number)),flags:[...document.querySelectorAll('.walk .flag')].map(f=>[+f.querySelector('text').textContent,f.classList.contains('ana'),+f.querySelector('line').getAttribute('x1')]),
 b:[...document.querySelectorAll('.board')].map(e=>({s:e.querySelector('.sets').textContent,n:e.querySelector('.now').textContent,e:e.querySelector('.end').textContent,t:e.querySelector('.tally').textContent,c:e.className,w:e.querySelector('.bar i').style.width})),say:document.querySelector('.say').textContent,sub:document.querySelector('.sub').textContent,one:document.querySelector('[data-a=one]').textContent,v:+document.querySelector('#wall input').value})"""
bad=0;mid=0;ends=0
with sync_playwright() as P:
    b=getattr(P,br).launch()
    for seed in range(n):
        R=random.Random(seed); g=b.new_page(viewport=dict(width=R.choice([320,390,800,1280]),height=900),reduced_motion=R.choice(['reduce','no-preference','no-preference'])); errs=[]; g.on('pageerror',lambda e:errs.append(str(e))); g.goto(u); g.wait_for_timeout(300); log=[]; tally=None; T=0
        tl=[[0,0,0,0] for _ in range(8)]
        def fail(*x):
            global bad; bad+=1; print('FAIL',seed,x,log[-5:])
        def check():
            global mid,ends
            S=g.evaluate(READ); ys=[p[1] for p in S['pl']]; pts=[b<a for a,b in zip(ys,ys[1:])]; res=[f(pts) for f in FM]; over=all(r[0] is not None for r in res); mid+=not over; ends+=over
            for i,(r,d) in enumerate(zip(res,S['b'])):
                st=d['s'].replace('⁠','').split(); now=d['n']
                if st!=r[1]: fail('sets',i+1,st,r[1])
                if r[0] is None:
                    if now!=r[2]: fail('now',i+1,now,r[2])
                    if 'ana' in d['c'].split() or 'bea' in d['c'].split() or d['e'].strip(): fail('early end',i+1)
                else:
                    a=sum(pts[:r[3]]); c=r[3]-a; up=(a<c)==r[0] and a!=c
                    if now!=('ANA' if r[0] else 'BEA'): fail('winner',i+1,now)
                    if d['e'].replace('⁠','')!=f'after {r[3]} points, {a}–{c}'+('. Fewer points!' if up else ''): fail('end',i+1,d['e'],r[3],a,c)
                    if ('upset' in d['c'])!=up: fail('upset')
                    f=[f for f in S['flags'] if f[0]==i+1]
                    if len(f)!=1 or f[0][1]!=r[0] or abs(f[0][2]-S['pl'][r[3]][0])>.1: fail('flag',i+1,f)
            if over and len(pts)!=max(r[3] for r in res): fail('went on too long')
            return S,res,over,pts
        for step in range(14):
            a=R.choice(['one']*5+['many','edge','edge','mid','mid','width']); log.append(a)
            if a=='edge':
                g.locator('#wall input').fill(str(R.randrange(50,59))); tl=[[0,0,0,0] for _ in range(8)]; S,res,over,pts=check()
                if pts or S['say']!='Same points. Who won?' or any(x['t'].strip() for x in S['b']): fail('edge does not reset')
            elif a=='width': g.set_viewport_size(dict(width=R.choice([320,390,800,1280]),height=900)); g.wait_for_timeout(100); check()
            elif a=='many':
                if not g.is_enabled('[data-a=many]'): continue
                g.click('[data-a=many]')
                if R.random()<.3: g.click('[data-a=one]',force=True)
                if R.random()<.25:
                    g.wait_for_timeout(120); g.locator('#wall input').fill('57'); g.wait_for_timeout(300); tl=[[0,0,0,0] for _ in range(8)]; S,res,over,pts=check()
                    if pts and tl[0][0]==0: fail('thousand not cancelled')
                    continue
                g.wait_for_selector('.say:text("A thousand matches, eight")',timeout=60000); S,res,over,pts=check(); p=S['v']/100
                for i,d in enumerate(S['b']):
                    m=re.match(r'(Right|Ana won) (\d+) of (\d+) \(in theory ([\d.]+)%\), (\d+) points a match\. Fewer points won it (\d+) times',d['t'])
                    if not m or m[3]!='1000' or (m[1]=='Ana won')!=(S['v']==50): fail('tally',d['t']); continue
                    if abs(int(m[2])/10-float(m[4]))>6.5: fail('rate vs exact',i+1,d['t'])
                    if abs(float(d['w'][:-1])-int(m[2])/10)>.1: fail('bar')
                    if i==7 and int(m[6]): fail('lead by 16 won with fewer points')
                    tl[i]=[1000,int(m[2]),int(m[6]),None]
            elif a=='mid' and g.is_enabled('[data-a=many]'):
                g.wait_for_timeout(550); g.click('[data-a=one]'); g.wait_for_timeout(R.choice([100,600,1500,3000])); S,res,over,pts=check()
                if over!=(S['one']=='Play a match'): fail('button',over,S['one'])
                if R.random()<.3: g.locator('#wall input').fill('52'); tl=[[0,0,0,0] for _ in range(8)]; S,res,over,pts=check(); (pts and fail('no reset')); continue
                if not over:
                    before=pts; g.evaluate("document.querySelector('[data-a=one]').textContent[0]=='S'&&document.querySelector('[data-a=one]').click()"); S,res,over,pts=check()
                    if not over or pts[:len(before)]!=before: fail('skip changed the points')
                a='one'
            elif a=='one':
                if not g.is_enabled('[data-a=many]'): continue
                g.wait_for_timeout(550); g.click('[data-a=one]')
                g.wait_for_timeout(30); 
                
                if R.random()<.3: g.wait_for_function("()=>{const b=document.querySelector('[data-a=one]');if(b.textContent!='Play a match')return false;matchMedia('(prefers-reduced-motion: reduce)').matches||b.click();return true}",timeout=60000); g.wait_for_timeout(40)
                elif g.inner_text('[data-a=one]')=='Skip to the end': g.evaluate("document.querySelector('[data-a=one]').click()")
                S,res,over,pts=check()
                if not over: fail('not over')
            if a=='one':
                k=sum(r[0] for r in res); W='None One Two Three Four Five Six Seven Eight'.split(); few=0
                for i,r in enumerate(res):
                    x=sum(pts[:r[3]]); f=(x<r[3]-x)==r[0] and 2*x!=r[3]; few+=f; tl[i][0]+=1; tl[i][1]+=r[0]; tl[i][2]+=f
                    t=S['b'][i]['t']; m=re.match(r'(?:Right|Ana won) (\d+) of (\d+) .* won it (\d+) times',t)
                    if tl[i][0]>1 and (not m or [int(m[2]),int(m[1]),int(m[3])]!=tl[i][:3]): fail('running tally',t,tl[i])
                want='Eight boards, one winner: Ana.' if k==8 else 'Eight boards, one winner: Bea.' if k==0 else f"{W[k]} say{'s' if k==1 else ''} Ana, {W[8-k].lower()} say{'s' if k==7 else ''} Bea."
                if S['say']!=want: fail('say',S['say'],want)
                e=[r[3] for r in res]
                if f'took {min(e)}, the slowest {max(e)}.' not in S['sub'] or ('won fewer points' in S['sub'])!=(few>0): fail('sub',S['sub'])
            if errs: fail(errs[:2]); errs.clear()
            if g.evaluate('document.documentElement.scrollWidth>innerWidth'): fail('overflow')
        g.close()
print(br,'mid-match checks',mid,'finished',ends,'failures',bad)
