// A schematic atlas drawn from coarse, hand-plotted coastlines.
// City positions use the same latitudes and longitudes as the Python rule.
function drawRoute(canvas, start, finish, from, to) {
  const land = [
    // North America, Greenland and islands
    '-168,66 -159,71 -146,71 -138,69 -128,70 -114,68 -109,68 -100,72 -97,68 -89,69 -87,64 -94,62 -94,58 -90,56 -85,55 -82,55 -80,51 -78,52 -79,55 -76,57 -78,62 -72,63 -69,59 -65,60 -62,56 -57,54 -55,52 -60,51 -65,50 -69,48 -64,49 -64,47 -66,46 -64,45 -61,47 -60,46 -65,43 -64,45 -67,45 -70,43 -70,42 -69,41 -72,41 -74,40.6 -74.5,39.5 -76,38 -75.5,36 -75.5,35 -79,33 -81,31 -81,29 -80,26 -81,25 -83,27 -83,29 -86,30 -89,30 -90,29 -93,30 -97,27 -97,23 -96,19 -92,18 -90,21 -87,21 -88,18 -85,16 -83,15 -83,11 -80,9 -77,9 -78,7 -83,8 -87,12 -91,14 -96,16 -102,18 -106,22 -110,28 -114,31 -110,23 -113,24 -117,32 -123,38 -124,46 -124,50 -130,54 -135,58 -142,60 -151,59 -163,55 -160,59 -167,63 -163,65',
    '-73,78 -60,82 -38,84 -17,81 -20,77 -13,74 -21,70 -25,68 -33,67 -41,63 -44,60 -47,60 -51,63 -54,67 -51,70 -56,72 -58,76 -68,77',
    '-59,48 -57,51 -55,50 -52,47 -54,47 -56,48 -57,47',
    '-83,73 -76,73 -67,70 -62,67 -66,65 -64,62 -70,63 -75,66 -79,68 -86,69',
    '-24,66 -21,66 -18,66.5 -15,66 -13,65 -16,63.5 -20,63.5 -23,64.5',
    '-85,22 -83,23 -80,23 -77,22 -74,20 -78,20 -81,22',
    '-74,19 -71,20 -68,19 -70,18 -74,18',
    // South America
    '-78,8 -75,11 -72,12 -70,11 -66,10 -62,11 -60,8 -57,6 -51,4 -50,0 -46,-1 -42,-3 -36,-5 -35,-9 -39,-16 -41,-22 -48,-25 -49,-29 -53,-33 -58,-35 -57,-38 -62,-40 -65,-46 -68,-50 -65,-55 -72,-55 -76,-50 -74,-43 -73,-35 -70,-29 -70,-19 -76,-13 -80,-6 -81,0 -78,3',
    // Europe and Asia
    '-9.4,37 -9.5,43 -7,43.6 -3,43.4 -1,43.5 -1.5,46 0,47 -4.8,48 -4.5,48.7 -2,48.6 -1.9,49.7 0.2,49.5 1.5,50 3.3,51.4 5,53.4 7,53.6 8.6,54 8,56 9,57 10.6,57.7 10.6,55 13,54 16,54.6 19.5,54.4 21,55 21,57 24,57 23,59 29,60 24,60 21,60 21,63 25,65.5 22,65.7 19,63 17,61 19,59.4 16,58 16,56 13,55.3 12,56 11,58 10,59 8,58 5,58.8 5,62 8,63.5 14,66 18,69 25,71 32,69.5 41,67 39,65 34,66 37,63 41,65 45,67 54,68 64,69 70,73 73,72 77,68 83,73 100,77 110,75 115,72 126,73 139,71 150,72 164,70 179,68 179,62 165,60 159,53 156,51 157,59 146,59 140,54 136,53 140,47 132,43 129,41 129,35 126,34 126,38 124,40 121,39 119,37 122,37 120,35 122,30 118,24 111,21 109,22 106,20 109,13 106,9 102,12 100,14 100,9 104,2 101,3 98,10 96,16 91,22 88,22 85,19 81,16 79,10 77,8 74,14 72,20 69,22 67,24 61,25 57,25 54,27 49,30 47,29 51,25 55,25 57,26 59,23 55,17 49,15 43,13 41,17 39,21 35,28 34,28 35,33 36,36 33,36 30,36 29,37 26,37 27,40 29,41 27,42 28,44 30,46 33,45 35,44.5 37,46 39,44 42,42 37,41 32,42 29,41 26,40 24,41 23,40 24,38 22,36 21,37 21,39 19.2,41.9 18,42.5 15,44 13,45.7 12.4,45 13.5,43 15,42 18.4,40.2 17,40 16,38 15,38 16,40 13,41 11,43 9,44.3 7.5,43.8 5.5,43.3 3.3,43 3,41.9 0,40.5 -0.5,38.9 -0.2,38 -2,36.7 -5.5,36 -6,36.2 -7,37',
    '-6,50 -4,51 -5,52 -4,53 -3,53.5 -3,55 -6,56 -5,58.6 -3,58.5 -4,57.5 -1.7,57.5 -3,56 -1.4,55 0.2,54 0,53 1.7,52.7 1.2,51.8 0,51.4 1.4,51 -1.5,50.7 -3.8,50.3',
    '-10,51.5 -10.4,53 -9,54.5 -7.5,55.4 -5.5,55 -6,53 -6.4,52 -9,51.3',
    '8,41.3 9.6,41 9.5,39 8.5,39','12,38 15.3,38 15,36.8',
    '137,35 140,39 142,41 141,36 136,34 131,32 133,35',
    '130,31 132,33 130,34 129,32','141,45 145,44 144,42 141,42',
    // Africa and Oceania
    '-17,21 -14,26 -10,29 -9,32 -6,36 -3,35 1,36.5 7,37 11,37 10,34 12,33 15,32.5 19,30.3 20,32 22,33 26,31.5 30,31 32,31.5 33,28 35,23 37,21 39,16 43,12 46,11 51,12 49,7 45,2 41,-2 40,-7 41,-13 38,-17 35,-19 35,-23 32,-26 30,-31 25,-34 19,-35 16,-30 13,-20 12,-15 13,-11 12,-6 9,-1 9,4 6,5 5,6 1,6 -5,5 -8,4 -11,6 -14,10 -17,14 -16,18',
    '49,-12 50,-16 47,-25 44,-25 44,-17',
    '113,-22 116,-20 122,-18 128,-15 132,-12 137,-13 140,-17 143,-11 146,-17 151,-23 154,-28 150,-36 145,-39 141,-38 136,-34 132,-31 125,-32 119,-35 115,-34',
    '95,5 102,2 106,-6 104,-6 100,-2','108,2 116,7 119,4 117,-4 113,-4 109,-2',
    '105,-6 113,-7 115,-9 107,-8','120,18 123,18 124,11 120,13',
    '132,-1 140,-2 149,-6 151,-10 141,-8 137,-4',
    '173,-34 178,-38 175,-41 172,-39','173,-41 174,-43 168,-47 166,-45'
  ];
  const lakes=['-92,47 -89,49 -85,48 -84,47 -88,46','-88,46 -86,45 -86,42 -87,42',
    '-84,46 -80,46 -82,43 -84,44','-83,42 -79,43 -80,42 -83,41',
    '46,46 51,47 53,42 53,37 49,37 49,41','28,43 32,45 37,45 41,42 35,41 29,41'];
  const w=canvas.clientWidth, h=canvas.clientHeight;
  if (!w || !h) return;
  const scale=Math.min(2.5,window.devicePixelRatio||1);
  canvas.width=w*scale; canvas.height=h*scale;
  const ctx=canvas.getContext('2d');
  ctx.scale(scale,scale);
  const [a,b]=start, [c,d]=finish;
  const dx=((d-b+540)%360)-180;
  const lon=b+dx/2, lat=(a+c)/2+8;
  const unit=Math.min(w/Math.max(158,Math.abs(dx)+64), (h-96)/Math.max(15,Math.abs(a-c)));
  const x=lng=>w/2+(lng-lon)*unit, y=v=>h/2+(lat-v)*unit;
  const p=[x(b),y(a)], q=[x(b+dx),y(c)];
  const mask=document.createElement('canvas');
  mask.width=Math.ceil(w);mask.height=Math.ceil(h);
  const brush=mask.getContext('2d');
  function shape(points) {
    for(let offset of [-360,0,360]){
      brush.beginPath();
      for(const pos of points.split(' ')){
        const [lng,v]=pos.split(',').map(Number);
        brush.lineTo(x(lng+offset),y(v));
      }
      brush.closePath();brush.fill();
    }
  }
  land.forEach(shape);brush.globalCompositeOperation='destination-out';lakes.forEach(shape);
  const img=brush.getImageData(0,0,mask.width,mask.height).data;
  const glow=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w*.64);
  glow.addColorStop(0,'#15232a');glow.addColorStop(1,'#0d141c');
  ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
  const pitch=w>500?4.3:3.5;
  for(let j=2; j<h; j+=pitch) for(let i=2; i<w; i+=pitch){
    const inside=img[(Math.floor(j)*mask.width+Math.floor(i))*4+3]>90;
    ctx.fillStyle=inside?'#496270':'#213038';
    ctx.beginPath();ctx.arc(i,j,inside?pitch*.288:.54,0,Math.PI*2);ctx.fill();
  }
  ctx.strokeStyle='#a2d6ea13';ctx.lineWidth=1;ctx.beginPath();
  for(let i=0;i<w;i+=pitch*14){ctx.moveTo(i,0);ctx.lineTo(i,h);}
  for(let i=0;i<h;i+=pitch*14){ctx.moveTo(0,i);ctx.lineTo(w,i);}
  ctx.stroke();
  const control=[w/2,Math.max(-h*.42,Math.min(p[1],q[1])-h*.84)];
  if (Math.abs(p[0]-q[0])<100) control[0]+=w*.37;
  ctx.beginPath();ctx.moveTo(...p);ctx.quadraticCurveTo(...control,...q);
  ctx.strokeStyle='#c4fa78';ctx.lineWidth=2;ctx.shadowColor='#c6fe7299';ctx.shadowBlur=8;ctx.stroke();
  ctx.shadowBlur=0;
  const mx=(p[0]+control[0]*2+q[0])/4,my=(p[1]+control[1]*2+q[1])/4;
  ctx.save();ctx.translate(mx,my);ctx.rotate(Math.atan2(q[1]-p[1],q[0]-p[0]));
  ctx.fillStyle='#d2ff90';ctx.beginPath();ctx.moveTo(7,0);ctx.lineTo(-6,-5.5);ctx.lineTo(-3,0);ctx.lineTo(-6,5.5);ctx.fill();ctx.restore();
  function mark(point, city, isEnd) {
    const [px,py]=point;
    ctx.fillStyle='#c5fa7035';ctx.strokeStyle='#c5fa7088';ctx.lineWidth=1;
    ctx.beginPath();ctx.arc(px,py,12,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.arc(px,py,5.2,0,Math.PI*2);ctx.fillStyle='#cdff88';ctx.fill();
    ctx.strokeStyle='#10181c';ctx.lineWidth=2;ctx.stroke();
    ctx.font='bold 12px Lens, sans-serif';
    const size=ctx.measureText(city).width+20;
    const tight=Math.abs(p[0]-q[0])<105;
    const bias=tight ? (isEnd?1:-1) * (size/2+2) : 0;
    const left=Math.max(3,Math.min(w-size-3,px-size/2+bias));
    const top=py+45>h?py-42:py+16;
    ctx.fillStyle='#0b1016ed';ctx.strokeStyle='#617479';ctx.lineWidth=.9;
    ctx.beginPath();ctx.roundRect(left,top,size,25,5);ctx.fill();ctx.stroke();
    ctx.textAlign='center';ctx.fillStyle='#f2f8fd';ctx.fillText(city,left+size/2,top+16.5);
  }
  mark(p,from,false); mark(q,to,true);
}
