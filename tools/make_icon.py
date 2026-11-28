from PIL import Image, ImageDraw, ImageFilter, ImageFont
import math, os, random
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = 1024
img = Image.new('RGBA', (S, S), (0,0,0,0))
d = ImageDraw.Draw(img)
# background rounded square radial teal
bg = Image.new('RGBA',(S,S),(0,0,0,0))
bd = ImageDraw.Draw(bg)
for y in range(S):
    for_x = y / S
    # gradient dark teal / near black
    r = int(4 + 5*for_x)
    g = int(18 + 22*for_x)
    b = int(24 + 20*for_x)
    bd.line([(0,y),(S,y)], fill=(r,g,b,255))
# gold border inset
bd.rounded_rectangle([18,18,S-18,S-18], radius=180, outline=(228,184,90,255), width=18)
bd.rounded_rectangle([42,42,S-42,S-42], radius=158, outline=(90,60,24,255), width=8)
bg = bg.filter(ImageFilter.GaussianBlur(0.3))
img.alpha_composite(bg)
d = ImageDraw.Draw(img)
# waves bottom
for k in range(3):
    pts=[]
    for x in range(-20,S+20,8):
        y = 810 + k*42 + math.sin(x/88 + k*1.7)*20 + math.sin(x/33 + k)*7
        pts.append((x,y))
    pts += [(S+20,S),( -20,S)]
    alpha = 105 - k*26
    d.polygon(pts, fill=(20,120,120,alpha))
# outer ring
cx, cy, R = S//2, 455, 290
for i in range(R+40, R, -2):
    a = int(34 * (1-(i-R)/40))
    d.ellipse([cx-i,cy-i,cx+i,cy+i], outline=(74,230,220,a), width=2)
d.ellipse([cx-R-14,cy-R-14,cx+R+14,cy+R+14], outline=(232,190,96,255), width=13)
d.ellipse([cx-R+4,cy-R+4,cx+R-4,cy+R-4], outline=(255,225,154,235), width=4)
# dragon ball
for i in range(R, 0, -2):
    t = i / R
    rr = int(255 - 30*(1-t))
    gg = int(108 + 75*(1-t))
    bb = int(14 + 28*(1-t))
    d.ellipse([cx-i,cy-i,cx+i,cy+i], fill=(rr,gg,bb,255))
# highlight
hi = Image.new('RGBA',(S,S),(0,0,0,0))
hd = ImageDraw.Draw(hi)
hd.ellipse([cx-190,cy-210,cx-15,cy-55], fill=(255,245,210,90))
hi = hi.filter(ImageFilter.GaussianBlur(26))
img.alpha_composite(hi)
d = ImageDraw.Draw(img)
# stars 4
def star(dr, x, y, r, color):
    pts=[]
    for k in range(10):
        ang = -math.pi/2 + k*math.pi/5
        rad = r if k%2==0 else r*0.42
        pts.append((x+math.cos(ang)*rad, y+math.sin(ang)*rad))
    dr.polygon(pts, fill=color)
for (sx,sy,sr) in [(cx-100,cy-80,52),(cx+105,cy-35,44),(cx-38,cy+120,50),(cx+80,cy+142,32)]:
    star(d,sx,sy,sr,(178,18,24,255))
    star(d,sx,sy,sr*0.72,(255,214,112,255))
# small shine
d.ellipse([cx-175,cy-205,cx-105,cy-135], fill=(255,255,235,140))
# cloud curls
for sgn in (-1,1):
    for k in range(3):
        x = cx + sgn*(170+k*58)
        y = cy + 215 + math.sin(k)*15
        d.arc([x-40,y-30,x+40,y+30], 200, 520, fill=(102,235,220,150), width=6)
# Chinese seal-ish dragon char at top/bottom? Top banner
font_path = '/system/fonts/NotoSerifCJK-Regular.ttc'
font = ImageFont.truetype(font_path, 150)
txt = '龍'
bb = d.textbbox((0,0),txt,font=font)
tw, th = bb[2]-bb[0], bb[3]-bb[1]
# draw dark outline + gold
for ox in range(-3,4):
    for oy in range(-3,4):
        d.text(((S-tw)//2+ox, 58+oy), txt, font=font, fill=(18,8,2,255))
d.text(((S-tw)//2, 58), txt, font=font, fill=(240,201,112,255))
font2 = ImageFont.truetype('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc', 65)
txt2 = '東海龍珠'
bb2 = d.textbbox((0,0),txt2,font=font2)
d.text(((S-(bb2[2]-bb2[0]))//2, 955), txt2, font=font2, fill=(238,195,106,255))
# save
img.save(os.path.join(ROOT,'tools','icon-1024.png'))
for name,size in [('mdpi',48),('hdpi',72),('xhdpi',96),('xxhdpi',144),('xxxhdpi',192)]:
    out = img.resize((size,size), Image.LANCZOS)
    out.save(os.path.join(ROOT,'android','res',f'mipmap-{name}','ic_launcher.png'))
print('icons written')
