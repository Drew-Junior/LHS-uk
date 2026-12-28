import json,re,pathlib as L
f=L.Path('src/content/site.json');d=json.loads(f.read_text())
for x in d['explore']:
    if x['name']=='Sustainability News Africa': x['url']='https://www.sustainabilitynewsafrica.com/'
    if x['name']=='Leaps and Heights Services Limited': x.update(name='Leaps & Heights Foundation',url='https://www.leapsandheightsfoundation.com/')
f.write_text(json.dumps(d,indent=2,ensure_ascii=False))
B=L.Path('src/layouts/Base.astro');s=B.read_text()
def ed(a,b):
    global s;assert a in s,a;s=s.replace(a,b)
ed("seen=true,hover=false,prev=0;const tilt=.3;","seen=true,prev=0,tilt=.3,last:{x:number;y:number}|null=null;")
ed("globe.clientWidth*.43","globe.clientWidth*.4")
ed("globe.onpointerenter=()=>hover=true;globe.onpointerleave=()=>hover=false;","""globe.onpointermove=e=>{if(last){angle+=(e.clientX-last.x)*.008;tilt=Math.max(-1.2,Math.min(1.2,tilt-(e.clientY-last.y)*.006));draw()}last={x:e.clientX,y:e.clientY}};
 globe.onpointerleave=globe.onpointercancel=globe.onpointerup=()=>{last=null};""")
ed("seen&&!hover&&!still.matches","seen&&!still.matches")
i=s.rindex('</style>')
s=s[:i]+'''.flags{touch-action:pan-y;cursor:grab;user-select:none}.flags img{width:2.4rem;height:1.6rem;pointer-events:none}
.impact dt{text-align:center}.impact dd{max-width:11rem;text-align:justify;text-align-last:center}
@media(min-width:64rem){.impact{column-gap:1.5rem;padding-right:2rem!important}.impact>.flags{width:clamp(15rem,30vw,26rem);margin-block:-3rem}.impact dl{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:2.5rem .5rem}.impact dl>div{width:auto;grid-column:span 2}.impact dl>div:nth-child(5){grid-column:2/span 2}}
@media(max-width:63.99rem){.impact>.flags{width:min(90vw,22rem);margin-top:2rem}}
header nav>a,header nav summary{padding-bottom:.35rem;background:linear-gradient(#1896c5,#1896c5) 0 100%/0 1.5px no-repeat;transition:background-size .35s ease,color .2s}header nav>a:hover,header nav summary:hover,header nav>a:focus-visible,header nav summary:focus-visible{background-size:100% 1.5px}
main a:not(.btn),footer a,nav div a{border-radius:.3rem;transition:background-color .25s,box-shadow .25s,color .25s,transform .2s}
main a:not(.btn):hover,main a:not(.btn):focus-visible,nav div a:hover,nav div a:focus-visible{background-color:#1896c526;box-shadow:0 0 0 .35rem #1896c526}
footer a:hover,footer a:focus-visible{color:#8fd9f2;background-color:#ffffff24;box-shadow:0 0 0 .35rem #ffffff24}
.btn:hover,.give:hover{filter:brightness(1.2)}
'''+s[i:]
B.write_text(s)
