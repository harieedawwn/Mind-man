"""Draws the pictures on the tool buttons and writes src/tools/art/<id>.js. Run: python3 tools/tool-art.py
Rules of the set (docs/DESIGN.md, Tool pictures): one thing or face of THIS game, filling the disc; torch light in hard bands behind it;
three tones with the light from the top left, a dark contour; read at 44 px. Box 100 x 100, the disc is the box."""
import math
INK='#0b0e13'
def pt(x,y): return f'{x:.1f} {y:.1f}'
def poly(ps): return 'M'+'L'.join(pt(*p) for p in ps)+'z'
def smooth(ps):
    n=len(ps); d='M'+pt(*ps[0])
    for i in range(n):
        p0,p1,p2,p3=ps[i-1],ps[i],ps[(i+1)%n],ps[(i+2)%n]
        c1=(p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6); c2=(p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6)
        d+=f'C{pt(*c1)} {pt(*c2)} {pt(*p2)}'
    return d+'z'
def pol(cx,cy,r,a): a=math.radians(a); return (cx+r*math.cos(a),cy+r*math.sin(a))
def crescent(cx,cy,r,a0,a1,w,bias=.5,k=0):
    """tapered at both ends, thickest at bias"""
    n=9; out=[];inn=[]
    for i in range(n+1):
        t=i/n; a=a0+(a1-a0)*t
        s=math.sin(math.pi*(t**(math.log(.5)/math.log(bias))))
        out.append(pol(cx,cy,r+w*s*.5,a)); inn.append(pol(cx,cy,r-w*s*.5,a))
    f=lambda L:'L'.join(pt(*p) for p in L)
    # quadratic smooth through points
    def curve(L):
        d=''
        for i in range(1,len(L)-1):
            m=((L[i][0]+L[i+1][0])/2,(L[i][1]+L[i+1][1])/2) if i<len(L)-2 else L[i+1]
            d+=f'Q{pt(*L[i])} {pt(*m)}'
        return d
    return 'M'+pt(*out[0])+curve(out)+curve([inn[-1]]+inn[::-1][1:])+'z'
def p(d,f,extra=''): return f'<path d="{d}" fill="{f}"{extra}/>'
def outline(d,w=6): return f'<path d="{d}" fill="{INK}" stroke="{INK}" stroke-width="{w}" stroke-linejoin="round"/>'
def bg(c0,c1,c2,cx=46,cy=44):
    # torch light in hard bands, as on the floors of the game; the edge is broken by hand
    def blob(r,s): return smooth([pol(cx+(50-cx)*r/50,cy+(50-cy)*r/50,r*(1+.045*math.sin(i*2.4+s)),i*30) for i in range(12)])
    return f'<circle cx="50" cy="50" r="50" fill="{c0}"/>'+p(blob(41,1),c1)+p(blob(27,3),c2)
A={}
def eye(x,y,w,h,r,f='#fff'): return f'<ellipse cx="{x}" cy="{y}" rx="{w}" ry="{h}" fill="{f}" transform="rotate({r} {x} {y})"/>'
# --- swap: one mask, half his and half a guard's, the halves slipping past each other
hoodL='M50 12C44 14 36 18 29 27C20 38 17 50 19 62C22 77 34 87 50 90z'
helmR='M50 14L68 17L80 27L82 50L78 58L74 78L62 88L50 90z'
A['swap']=bg('#1a1c2b','#2b2d45','#42456a',50,50)\
 +'<g transform="rotate(14 50 50)"><g transform="translate(-4 -7)">'+outline(hoodL,7)+p(hoodL,'#35a58c')+p('M50 12C44 14 36 18 29 27C20 38 17 50 19 62C20 67 22 71 25 75C24 62 25 48 32 37C38 28 45 24 50 22z','#8be0c4')+p('M50 31C38 34 30 44 30 57C30 69 38 77 50 78z',INK)+eye(41.500,56,5,10,-4)+p('M19 62C22 77 34 87 50 90V84C36 82 27 75 21 60z','#ffc22e')\
 +'</g><g transform="translate(4 7)">'+outline(helmR,7)+p(helmR,'#a65a3c')+p('M68 17L80 27L82 50L78 58L74 78L62 88L66 60L70 40z','#6d3327')+p('M50 14L68 17L70 24L50 22z','#f0b48a')+p('M50 40L76 36L74 50L50 55z',INK)+p('M50 44.500L71 41L70 46.500L50 50z','#ff6a33')+p('M50 46L63 44L62.500 46.300L50 48.500z','#ffd9a0')+p('M55 63h4v18h-4zM64 61h4v16h-4z',INK)\
 +'</g>'+p('M47.500 -8L52.500 -8L51.500 50L52.500 108L47.500 108L48.500 50z',INK)+p('M49 -5L51 -5L50.600 50L51 105L49 105L49.400 50z','#ffffff')+'</g>'
# --- barrier: the slab
rows=[(20,[(16,52),(52,84)]),(41,[(13,34),(34,66),(66,87)]),(62,[(15,48),(48,85)])]
s='';tone=[['#e9cfa2','#cfa878'],['#c99f70','#dcb988','#a87d58'],['#b58a62','#8f6748']]
shape='M17 21L30 17L50 20L69 16L84 21L85 40L88 43L87 63L86 84L14 84L12 62L13 42L16 40z'
s+=outline(shape,7)
for (y,bl),ts in zip(rows,tone):
    for (a,b),t in zip(bl,ts):
        top=y-(2 if y==20 else 0)
        d=f'M{a+1.6} {top+2.5}L{a+4} {top}L{b-3} {top+(.8 if a<50 else -1)}L{b-1.5} {top+3}L{b-1.8} {y+17}L{b-4} {y+19.3}L{a+3} {y+19.3}L{a+1.6} {y+17}z'
        s+=p(d,t)+p(f'M{a+4} {y+19.3}L{b-4} {y+19.3}L{b-1.8} {y+17}L{b-1.5} {top+3}L{b-6} {y+13.5}z','#000',' opacity=".22"')+p(f'M{a+1.6} {top+2.5}L{a+4} {top}L{b-3} {top+(.8 if a<50 else -1)}L{b-7} {top+4.2}L{a+5} {top+4.2}L{a+4.6} {y+12}L{a+1.6} {y+15}z','#fff4d6',' opacity=".55"')
s+=p('M60 41L55 51L60 55L54 62L57 62L64 54.500L59 50.500L63 41z',INK)
A['barrier']=bg('#2a1d17','#46301f','#6b4a2a')+s
# --- anchor: a spike in the floor, his ribbon on it
sp='M44 36L56 36L58 47L50 88L42 47z'
rib='M54 33C66 24 74 38 92 25C89 35 87 40 90 49C77 57 68 43 55 47z'
A['anchor']=bg('#14222c','#1d3a45','#2a5a60')+p('M50 74C72 74 86 78 86 84C86 91 70 95 50 95C30 95 14 91 14 84C14 78 28 74 50 74z','#0e1a22')+p('M50 79C63 79 72 81 72 85C72 89 62 91 50 91C38 91 28 89 28 85C28 81 37 79 50 79z','#ffc22e')+p('M50 82.500C57 82.500 61 83.500 61 85.500C61 87.500 56 88.500 50 88.500C44 88.500 39 87.500 39 85.500C39 83.500 43 82.500 50 82.500z','#fff0b0')\
 +outline(rib)+p(rib,'#2f9d86')+p('M54 41C66 38 76 52 89.500 45L90 49C77 57 68 43 55 47z','#1b6558')+p('M56 33.500C67 27 75 40 90.500 28L89.500 31.500C76 43 67 31 56 37z','#8be0c4')\
 +outline(sp)+outline('M50 7a13 13 0 1 1-.1 0z',5)+f'<path fill-rule="evenodd" d="M50 7a13 13 0 1 1-.1 0zM50 14a6 6 0 1 0 .1 0z" fill="#ffc22e"/><path d="M50 7a13 13 0 0 1 0 26v-7a6 6 0 0 0 0-12z" fill="#b9791a"/><circle cx="50" cy="20" r="6" fill="{INK}"/>'+p(sp,'#dfe6e4')+p('M50 36L56 36L58 47L50 88z','#7f929b')+p('M41 34H59V40H41z','#ffc22e')+p('M50 34H59V40H50z','#b9791a')
# --- decoy: he, and the shape that runs on in his place
hood='M74 9C70 10 62 8 53 11C39 15 27 27 23 43C20 56 22 66 26 73L74 73C79 62 80 50 76 39C73 30 68 24 63 20C67 18 72 15 74 9z'
face='M50 33C63 32 71 43 71 55C71 66 62 73 50 73C38 73 29 66 29 55C29 43 37 34 50 33z'
cape='M26 70L74 70C80 78 86 92 88 125L12 125C14 92 20 78 26 70z'
def shade(dx,c,c2,e): return f'<g transform="translate({dx} 2)">{p(cape,c)}{p(hood,c)}{p(face,c2)}{eye(42,54,4.5,8.5,-3,e)}{eye(60,54,4.5,8.5,3,e)}</g>'
A['decoy']=bg('#0f2226','#153336','#1d4746')+'<g transform="translate(8 6) scale(.84)">'+shade(40,'#1f5a54','#163f3e','#3a8a7f')+shade(22,'#2f8577','#1b4f4b','#7fd6c2')\
 +'<g transform="translate(-6 0)">'+outline(cape,8)+p(cape,'#2a8673')+p('M50 72H74C80 78 86 92 88 125H60z','#1a5b50')+outline(hood,8)+p(hood,'#35a58c')+p('M63 20C68 24 73 30 76 39C80 50 79 62 74 73H64C72 62 74 48 67 38C62 31 58 26 52 22C60 21 70 17 74 9C72 15 67 18 63 20z','#1d6a5d')+p('M74 9C70 10 62 8 53 11C39 15 27 27 23 43C20 56 22 66 26 73H29C25 58 27 42 38 31C45 24 52 17 60 14C66 12 71 12 74 9z','#8be0c4')+p(face,INK)+eye(41,54,5.6,10.5,-4)+eye(60,54,5.6,10.5,4)+p('M22 74C30 80 40 82 50 82C60 82 70 80 78 74L82 82C72 89 61 91 50 91C39 91 28 89 18 82z','#ffc22e')+p('M50 82C60 82 70 80 78 74L82 82C72 89 61 91 50 91z','#b9791a')+'</g></g>'
# --- tether: a chain pulled tight across the whole button
def oval(cx,cy,rx,ry,r,w,c,l,dk):
    o=f'M{cx-rx} {cy-ry+rx}A{rx} {rx} 0 0 1 {cx+rx} {cy-ry+rx}V{cy+ry-rx}A{rx} {rx} 0 0 1 {cx-rx} {cy+ry-rx}z'
    i=rx-w; h=f'M{cx-i} {cy-ry+rx}A{i} {i} 0 0 1 {cx+i} {cy-ry+rx}V{cy+ry-rx}A{i} {i} 0 0 1 {cx-i} {cy+ry-rx}z'
    return (o,h)
def link(cy,c,l,dk):
    o,h=oval(50,cy,17,27,0,8.5,0,0,0)
    s=f'<path fill-rule="evenodd" d="{o}{h}" fill="{INK}" stroke="{INK}" stroke-width="6"/><path fill-rule="evenodd" d="{o}{h}" fill="{c}"/>'
    s+=f'<path d="M50 {cy-27}A17 17 0 0 1 67 {cy-10}V{cy+10}A17 17 0 0 1 50 {cy+27}V{cy+18.5}A8.5 8.5 0 0 0 58.5 {cy+10}V{cy-10}A8.5 8.5 0 0 0 50 {cy-18.5}z" fill="{dk}"/>'
    s+=p(crescent(50,cy-10,14.6,-185,-75,4,.55),l)+f'<path d="M34.500 {cy-9}h3.500V{cy+12}l-3.500 -3z" fill="{l}"/>'
    return s
def side(y0,y1,c,l,dk):
    d=f'M44 {y0+6}Q44 {y0} 50 {y0}Q56 {y0} 56 {y0+6}V{y1-6}Q56 {y1} 50 {y1}Q44 {y1} 44 {y1-6}z'
    return outline(d)+p(d,c)+f'<path d="M50 {y0}Q56 {y0} 56 {y0+6}V{y1-6}Q56 {y1} 50 {y1}z" fill="{dk}"/><path d="M45.300 {y0+6}h2.500V{y1-8}h-2.500z" fill="{l}"/>'
A['tether']=bg('#1d1a2b','#2e2945','#463e66')+'<g transform="rotate(42 50 50)">'+link(-10,'#8d93ab','#d5daea','#545a75')+link(110,'#8d93ab','#d5daea','#545a75')+link(50,'#ffc22e','#fff0b0','#b9791a')+side(5,33,'#8d93ab','#d5daea','#545a75')+side(67,95,'#8d93ab','#d5daea','#545a75')+'</g>'
# --- push: air thrown forward
def wave(r,w,c,l,a):
    # a thick bow: round outside, hollow inside, sharp at both ends
    X,Y=18,82; mid=-45
    o0,o1=pol(X,Y,r,mid-a),pol(X,Y,r,mid+a); tip=pol(X,Y,r+w*.9,mid); t2=pol(X,Y,r+w*.25,mid)
    def arc(R0,R1): 
        c1=pol(X,Y,R1*1.0,mid-a*.55); c2=pol(X,Y,R1*1.0,mid+a*.55); return c1,c2
    k=1.13
    f=lambda R:(pol(X,Y,R*k,mid-a*.5),pol(X,Y,R*k,mid+a*.5))
    a1,a2=f(r+w); b1,b2=f(r)
    d=f'M{pt(*o0)}C{pt(*a1)} {pt(*a2)} {pt(*o1)}C{pt(*b2)} {pt(*b1)} {pt(*o0)}z'
    m1,m2=f(r+w*.55)
    h=f'M{pt(*o0)}C{pt(*a1)} {pt(*a2)} {pt(*o1)}C{pt(*m2)} {pt(*m1)} {pt(*o0)}z'
    return outline(d)+p(d,c)+p(h,l)
def shard(x,y,sz,r,c,l): 
    return f'<g transform="translate({x} {y}) rotate({r}) scale({sz})">'+outline('M-6 5L0 -8L7 3L2 7z',4)+p('M-6 5L0 -8L7 3L2 7z',c)+p('M-6 5L0 -8L1 2z',l)+'</g>'
A['push']=bg('#12243a','#1a3b5a','#27597e',34,66)+wave(16,15,'#cfeefa','#ffffff',72)+wave(36,18,'#5fb4d8','#c4effc',66)+wave(60,22,'#2f7ba6','#7fcbe8',56)+shard(75,58,1,40,'#cfa878','#f3deb2')+shard(38,27,1.15,-10,'#cfa878','#f3deb2')+shard(59,40,.7,100,'#cfa878','#f3deb2')
# --- ping: a bell in full swing
bell='M50 15C64 15 70 27 71 42C72 54 76 60 83 67L80 74H20L17 67C24 60 28 54 29 42C30 27 36 15 50 15z'
A['ping']=bg('#2b1d10','#4d3212','#7a5116')+p(crescent(50,46,43,-32,28,7),'#fff0b0')+p(crescent(50,46,43,150,205,7),'#fff0b0')+'<g transform="translate(-1 1) rotate(-24 50 45) translate(9 8) scale(.82)">'+outline('M47 73a10 10 0 1 0 14 0z')+p('M46 71a11 11 0 1 0 17 4z','#fff0b0')+outline('M50 3a8 8 0 1 1-.1 0z',6)+p('M50 3a8 8 0 1 1-.1 0z','#b9791a')+outline(bell,8)+p(bell,'#ffc22e')+p('M56 15.500C65 18 70 28 71 42C72 54 76 60 83 67L80 74H56C62 66 63 56 62 42C61.500 30 60 21 56 15.500z','#b9791a')+p('M41 19C35 24 34 33 33.500 43C33 54 30 60 25 66H32C38 60 39 52 39.500 43C40 33 40 25 44 18z','#fff0b0')+p('M17 67L20 74H80L83 67z','#8a5510')+'</g>'
# --- stasis: a guard's eye shut in ice
big='M50 5L69 27L73 62L56 93L38 90L27 60L33 25z'
A['stasis']=bg('#142036','#1f3558','#325487')+outline('M22 34L31 52L33 82L22 86L12 66z')+p('M22 34L31 52L33 82L22 86L12 66z','#7fb8e0')+p('M22 34L12 66L22 86L23 60z','#cdeeff')+outline('M80 40L89 62L80 84L68 84L70 58z')+p('M80 40L89 62L80 84L68 84L70 58z','#4f86bd')+p('M80 40L70 58L68 84L78 62z','#8fc7ea')\
 +outline(big,7)+p(big,'#8fd0f2')+p('M50 5L33 25L27 60L41 55L45 28z','#e8fbff')+p('M50 5L69 27L58 32L45 28z','#bfe9fb')+p('M69 27L73 62L60 60L58 32z','#5a9fd2')+p('M73 62L56 93L52 68L60 60z','#3a73ad')+p('M27 60L38 90L56 93L52 68L41 55z','#6fb4de')\
 +p('M36 44L50 38L65 46L63 57L50 63L38 56z','#12203a')+p('M39 48L62 51L59 56L43 54z','#ff6a33')+p('M44 50L56 51.500L54 54L46 53z','#ffd9a0')
# --- focus: his eye, and time in it
ey='M5 52C18 28 34 19 52 19C70 19 85 30 95 47C84 70 68 81 50 81C31 81 15 71 5 52z'
A['focus']=bg('#0f2226','#163a3c','#1f5552')+outline(ey,7)+p(ey,'#f7fbf6')+p('M5 52C18 28 34 19 52 19C70 19 85 30 95 47C83 36 68 30 52 30C34 30 18 38 5 52z','#a9c9c4')+f'<circle cx="51" cy="51" r="25" fill="{INK}"/><circle cx="51" cy="51" r="22" fill="#2f9d86"/>'+p('M51 29a22 22 0 0 1 0 44a26 26 0 0 0 0-44z','#1b6558')+''.join(p(poly([pol(51,51,21,a-5),pol(51,51,21,a+5),pol(51,51,15,a)]),'#8be0c4') for a in(0,90,180))+f'<circle cx="51" cy="51" r="11" fill="{INK}"/>'+p('M47.500 55L51 24L54.500 55z','#ffc22e')+p('M51 24L54.500 55H51z','#b9791a')+p('M47 48L66 57L49 54z','#ffc22e')+f'<circle cx="51" cy="52" r="4.500" fill="#fff0b0"/><circle cx="40" cy="39" r="4" fill="#fff"/>'
# --- home: coin, the three chests, his den, the way out. They live in src/ui/art
UI={'focus','coin','crate','strongbox','reliquary','den','job','vault','office','forge','bigjob'}
def ell(x,y,a,b,f): return f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" fill="{f}"/>'
# coin: struck with his own mask, the edge clipped by thieves before him
rim='M50 8L64 10L78 18L89 32L92 50L88 68L77 82L70 80L62 90L50 92L34 89L20 80L11 67L8 50L12 32L23 18L36 10z'
A['coin']=outline(rim,7)+p(rim,'#ffc22e')+p('M89 32L92 50L88 68L77 82L70 80L62 90L50 92L34 89L20 80L30 78L46 82L62 77L76 64L82 48L80 34z','#b9791a')+p('M12 32L23 18L36 10L50 8L64 10L60 15L46 15L32 21L20 33L16 48L8 50z','#fff0b0')\
 +p('M50 22C46 24 38 28 33 35C27 43 26 54 29 63C33 72 41 77 50 78C59 77 67 72 71 63C74 54 73 43 67 35C62 28 54 24 50 22z','#8a5510')+p('M50 38C41 39 36 46 36 55C36 64 42 70 50 70C58 70 64 64 64 55C64 46 59 39 50 38z',INK)+eye(44,55,3.6,7.5,-4,'#fff6cf')+eye(56,55,3.6,7.5,4,'#fff6cf')
# crate: planks pulled round something by a rope, the knot in front
cr='M10 38L22 22L82 20L92 36L90 82L12 84z'
A['crate']=bg('#241a12','#3d2a18','#5d4022')+outline(cr,7)+p(cr,'#9a6434')+p('M10 38L22 22L82 20L92 36z','#d09a58')+p('M10 38L92 36L91 41L10 43z','#5d3819')+p('M11 57L91 55L91 59L11 61z','#5d3819')+p('M72 37L92 36L90 82L74 82z','#6e4321')+p('M14 45L68 44L68 47L14 49z','#c98d4e')+p('M28 21L38 21L30 38L31 84L21 84L20 38z','#e6cc92')+p('M31 38L31 84L27 84L26 38z','#a88650')\
 +p('M10 62L92 60L92 70L11 72z','#e6cc92')+p('M11 68L92 66L92 70L11 72z','#a88650')+outline('M52 52C62 48 72 56 70 66C68 78 52 82 45 73C38 64 42 55 52 52z',5)+p('M52 52C62 48 72 56 70 66C68 78 52 82 45 73C38 64 42 55 52 52z','#e6cc92')+p('M46 66C52 72 62 70 69 61C70 74 58 80 49 76z','#a88650')+p('M53 80L46 95L52 96L59 81zM62 78L70 92L75 89L67 75z','#e6cc92')
# strongbox: iron, and one lock that looks back
sb='M8 34L18 22L84 21L93 33L92 84L9 85z'
lock=smooth([pol(50,57,25,a) for a in range(0,360,30)])
A['strongbox']=bg('#171b22','#262d38','#3a4553')+outline(sb,7)+p(sb,'#59626f')+p('M8 34L18 22L84 21L93 33z','#929dab')+p('M8 34L93 33L93 39L8 40z','#2a3038')+p('M76 39L93 39L92 84L78 84z','#383f4a')+''.join(p(f'M{x} {y}h9v9h-9z','#c79a4a')+p(f'M{x} {y}h9v3h-9z','#ffe09a') for x,y in((13,44),(13,71),(78,44),(78,71)))\
 +outline(lock,6)+p(lock,'#c79a4a')+p(crescent(50,57,22,150,300,6),'#ffe9ae')+p(crescent(50,57,22,-30,120,6),'#7d5520')+f'<circle cx="50" cy="57" r="16" fill="{INK}"/>'+p('M50 44L55 57L52 71L48 71L45 57z','#ffc22e')+p('M50 44L55 57L52 71z','#b9791a')
# reliquary: a gilded house, somebody is home
hs='M20 46L50 8L80 46L78 86L22 86z'
A['reliquary']=bg('#1f1530','#33224d','#52377a')+outline(hs,7)+outline('M12 86H88V94H12z',5)+p(hs,'#e0ad45')+p('M50 8L80 46L78 86L62 86L62 46z','#a9741f')+p('M14 47L50 5L86 47L78 50L50 18L22 50z','#ffe09a')+p('M50 5L86 47L78 50L50 18z','#c58a2b')+p('M12 86H88V94H12z','#c79a4a')+p('M12 86H88V89H12z','#ffe9ae')\
 +p('M36 82V56C36 46 42 40 50 40C58 40 64 46 64 56V82z',INK)+eye(44,60,3.8,8,-3,'#fff0b0')+eye(56,60,3.8,8,3,'#fff0b0')+p('M47 82V72H53V82z','#e0ad45')
# den: the hole in the vault wall, a candle in it
A['den']=bg('#1b1c28','#2b2c3e','#3f4058')+outline('M14 92V48C14 24 30 10 50 10C70 10 86 24 86 48V92z',7)+p('M14 92V48C14 24 30 10 50 10C70 10 86 24 86 48V92z','#8a8078')+p('M50 10C70 10 86 24 86 48V92H72V50C72 34 62 24 50 24z','#4f4a4c')+p('M14 48C14 24 30 10 50 10V16C34 16 22 30 21 50V70H14z','#c9bdae')+p('M28 92V52C28 36 38 27 50 27C62 27 72 36 72 52V92z','#3a1c0c')+p('M34 92V58C34 46 41 38 50 38C59 38 66 46 66 58V92z','#8a4312')+p('M40 92V66C40 57 44 51 50 51C56 51 60 57 60 66V92z','#d98322')\
 +outline('M44 74H56V94H44z',4)+p('M44 74H56V94H44z','#f3e6c4')+p('M51 74H56V94H51z','#b9a27a')+p('M50 48C57 58 57 64 55 68C53 72 47 72 45 68C43 64 44 58 50 48z','#ffc22e')+p('M50 58C53 63 53 66 52 68C51 70 49 70 48 68C47 66 47 63 50 58z','#fff6cf')
# job: the vault door, ajar, his way in
A['job']=bg('#14222c','#1d3a45','#2a5a60')+outline('M20 90V14H80V90z',7)+p('M20 90V14H80V90z','#0b0e13')+p('M58 90V22L80 14V90z','#c9efe6')+p('M20 90V14L60 24V84z','#5b6673')+p('M20 14L60 24V29L26 20V89L20 90z','#a9b6c4')+p('M52 22L60 24V84L52 86z','#333b46')+f'<circle cx="40" cy="54" r="13" fill="{INK}"/><circle cx="40" cy="54" r="10.500" fill="#ffc22e"/>'+p(crescent(40,54,8,-40,110,4),'#b9791a')+p('M37.500 40h5v28h-5zM26 51.500h28v5H26z','#ffe9ae')+f'<circle cx="40" cy="54" r="4" fill="{INK}"/>'
# places, for the map table. vault: the round door of stone and gold, a torch each side
A['vault']=bg('#241812','#4a2c18','#7a4720')+outline('M50 12a40 40 0 1 1-.1 0z',7)+p('M50 12a40 40 0 1 1-.1 0z','#8a8078')+p('M50 12a40 40 0 0 1 0 80a48 48 0 0 0 0-80z','#4f4a4c')+p(crescent(50,52,36,150,275,7),'#c9bdae')\
 +''.join(p(poly([pol(50,52,38,a-6),pol(50,52,38,a+6),pol(50,52,30,a+5),pol(50,52,30,a-5)]),'#c79a4a') for a in range(0,360,45))+outline('M50 27a25 25 0 1 1-.1 0z',4)+p('M50 27a25 25 0 1 1-.1 0z','#c79a4a')+p('M50 27a25 25 0 0 1 0 50a34 34 0 0 0 0-50z','#7d5520')\
 +f'<circle cx="50" cy="52" r="17" fill="{INK}"/>'+p('M50 38C55 38 58 42 58 46C58 49 56 51 54 53L58 67H42L46 53C44 51 42 49 42 46C42 42 45 38 50 38z','#ffb347')+p('M50 38C55 38 58 42 58 46C58 49 56 51 54 53L58 67H52C54 56 53 46 50 38z','#d8661e')
# office: a tower at night, one window awake, and somebody in it
tw='M27 100V22L50 10L76 22V100z'
A['office']=bg('#0f1a2c','#1a2c48','#294468')+p('M80 12a11 11 0 1 0 8 18a14 14 0 0 1-8-18z','#e6f2ff')+p('M4 100V56H24V100zM80 100V46H98V100z','#16243a')+outline(tw,7)+p(tw,'#5a7690')+p('M50 10L76 22V100H50z','#2f4358')+p('M27 22L50 10V15L31 25V100H27z','#a9c6da')\
 +''.join(p(f'M{x} {y}h9v9h-9z','#1a2838') for y in(28,43,73,88) for x in(33,59))+p('M59 73h9v9h-9zM33 43h9v9h-9z','#ffd27a')+outline('M31 56h40v13H31z',3)+p('M31 56h40v13H31z','#ffd27a')+p('M46 69c-1-8 2-11 5-12c3 1 6 4 5 12z',INK)+eye(49.500,64,1.200,2.600,0)+eye(53,64,1.200,2.600,0)
# forge: the crucible tips, and what it pours is gold
A['forge']=bg('#250d0a','#541a10','#9a3216')+p('M22 100C24 84 40 78 58 80C80 82 92 90 94 100z','#ff8f33')+p('M36 100C40 90 52 86 62 88C74 90 80 94 82 100z','#ffe09a')+outline('M42 52L52 60C49 70 51 80 54 90L44 90C42 78 40 64 42 52z',5)+p('M40 50L54 60C50 70 51 80 54 92L42 92C40 78 37 62 40 50z','#ffc22e')+p('M41 52L46 56C43 68 45 80 46 92L42 92C40 78 38 64 41 52z','#fff0b0')\
 +'<g transform="rotate(-32 60 36)">'+outline('M34 20H88L82 54C80 62 74 66 61 66C48 66 42 62 40 54z',7)+p('M34 20H88L82 54C80 62 74 66 61 66C48 66 42 62 40 54z','#59565e')+p('M66 20H88L82 54C80 62 74 66 61 66C72 56 74 36 66 20z','#2c2a30')+p('M39 27L46 27L50 58L44 56z','#a09ca6')+outline('M30 14H92V24H30z',4)+p('M30 14H92V24H30z','#8b8791')+p('M34 16H88V22H34z','#ffc22e')+p('M36 38H85L84 44H37z','#a65f3a')+'</g>'
# bigjob: a crown too heavy for its cushion, one eye in it
cr2='M12 78L8 28L30 48L50 14L70 48L92 28L88 78C76 86 24 86 12 78z'
A['bigjob']=bg('#1f1530','#33224d','#52377a',50,56)+outline(cr2,7)+p(cr2,'#ffc22e')+p('M50 14L70 48L92 28L88 78C82 82 70 84 60 84C70 70 66 40 50 14z','#b9791a')+p('M12 78L8 28L14 34L18 74C22 78 28 80 32 82C24 82 16 81 12 78z','#fff0b0')+p('M14 66C30 74 70 74 86 66L87 76C74 84 26 84 13 76z','#8a5510')\
 +p('M50 40C60 46 64 54 62 62C54 66 46 66 38 62C36 54 40 46 50 40z',INK)+eye(50,54,3.600,8,0)
if __name__ == '__main__':
    import os
    src = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src')
    for k, d in A.items():
        here = os.path.join(src, 'ui' if k in UI else 'tools', 'art')  # these are no tools
        os.makedirs(here, exist_ok=True)
        open(os.path.join(here, k + '.js'), 'w').write(f"// Drawn by tools/tool-art.py: change it there.\nexport default '<g class=\"art\">{d}</g>';\n")
    print(len(A), 'pictures')
