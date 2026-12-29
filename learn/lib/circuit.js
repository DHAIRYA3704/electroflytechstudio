/* Electrofly Learn Lab — circuit simulator UI. Runs the real compiled lesson firmware on an emulated ATmega328P. */
(function(){
const A=window.EFAVR,EFL=window.EFL,$=s=>document.querySelector(s);
const SW=780,SH=470;
let FW=null,les=null,u=null,running=false,raf=0,lastT=0,els={},ctl={},audio=null,osc=null,gain=null,dec=null,serBuf='',simMs=0,perfAcc=[0,0];

/* ---------- realistic custom part drawings (SVG) ---------- */
const scr=(x,y)=>`<circle cx="${x}" cy="${y}" r="3.2" fill="#c9ced6" stroke="#8a9099" stroke-width=".6"/><path d="M${x-2} ${y}h4M${x} ${y-2}v4" stroke="#6b7079" stroke-width=".9"/>`;
const hdr=(pins,x0,y,dx=10)=>pins.map((p,i)=>`<rect x="${x0+i*dx-3}" y="${y-3}" width="6" height="6" fill="#1a1a1a"/><rect x="${x0+i*dx-1}" y="${y-1}" width="2" height="2" fill="#e0c068"/><text x="${x0+i*dx}" y="${y-6}" font-size="5.5" fill="#fff" text-anchor="middle" font-family="Arial" font-weight="700">${p}</text>`).join('');
const P={
l298n:{w:150,h:158,pins:['ENA','IN1','IN2','IN3','IN4','ENB'].map((n,i)=>({name:n,x:42+i*13,y:150})).concat([{name:'12V',x:55,y:16},{name:'GND',x:75,y:16},{name:'5V',x:95,y:16},{name:'OUT1',x:10,y:60},{name:'OUT2',x:10,y:80},{name:'OUT3',x:140,y:60},{name:'OUT4',x:140,y:80}]),
 svg:()=>`<rect x="2" y="2" width="146" height="152" rx="6" fill="#c8102e"/><rect x="2" y="2" width="146" height="152" rx="6" fill="none" stroke="#8d0b20" stroke-width="2"/>
 <rect x="48" y="34" width="54" height="72" fill="#1b1b1b" rx="2"/>${[...Array(9)].map((_,i)=>`<rect x="${50+i*6}" y="36" width="3.4" height="68" fill="#2e2e2e"/>`).join('')}<text x="75" y="116" fill="#fff" font-size="7" text-anchor="middle" font-family="Arial" font-weight="700">L298N</text>
 ${[[3,48],[3,72]].map(([x,y])=>`<rect x="${x}" y="${y}" width="16" height="24" rx="1" fill="#1f5fd1"/>${scr(x+8,y+6)}${scr(x+8,y+18)}`).join('')}${[[131,48],[131,72]].map(([x,y])=>`<rect x="${x}" y="${y}" width="16" height="24" rx="1" fill="#1f5fd1"/>${scr(x+8,y+6)}${scr(x+8,y+18)}`).join('')}
 <rect x="45" y="4" width="60" height="16" rx="1" fill="#1f5fd1"/>${scr(55,12)}${scr(75,12)}${scr(95,12)}<text x="55" y="27" font-size="5.5" fill="#fff" text-anchor="middle" font-family="Arial">12V</text><text x="75" y="27" font-size="5.5" fill="#fff" text-anchor="middle" font-family="Arial">GND</text><text x="95" y="27" font-size="5.5" fill="#fff" text-anchor="middle" font-family="Arial">5V</text>
 <circle cx="28" cy="125" r="8" fill="#111"/><circle cx="28" cy="125" r="7" fill="#1d1d1d" stroke="#555"/><circle cx="122" cy="125" r="8" fill="#111"/><circle cx="122" cy="125" r="7" fill="#1d1d1d" stroke="#555"/>
 <rect x="118" y="24" width="8" height="5" fill="#eee"/><circle id="pl" cx="130" cy="110" r="2.6" fill="#ff3030"/>
 <rect x="35" y="143" width="80" height="12" fill="#151515"/>${hdr(['ENA','IN1','IN2','IN3','IN4','ENB'],42,150,13)}`},
motor:{w:120,h:120,pins:[{name:'M+',x:6,y:52},{name:'M-',x:6,y:68}],
 svg:()=>`<rect x="6" y="44" width="58" height="32" rx="3" fill="#ffc02e" stroke="#d29a10"/><rect x="10" y="50" width="20" height="20" rx="2" fill="#e7a91a"/><rect x="-2" y="49" width="10" height="22" rx="5" fill="#c9ced6"/>
 <g id="spin" style="transform-origin:86px 60px"><circle cx="86" cy="60" r="32" fill="#1c1c1c"/><circle cx="86" cy="60" r="32" fill="none" stroke="#333" stroke-width="5" stroke-dasharray="3 3"/><circle cx="86" cy="60" r="18" fill="#ffc02e"/>${[0,60,120].map(a=>`<rect x="84" y="44" width="4" height="32" fill="#d29a10" transform="rotate(${a} 86 60)"/>`).join('')}<circle cx="86" cy="60" r="4" fill="#eee"/></g>`},
ir:{w:110,h:40,pins:[{name:'VCC',x:4,y:12},{name:'GND',x:4,y:20},{name:'OUT',x:4,y:28}],
 svg:s=>`<rect x="8" y="4" width="100" height="32" rx="3" fill="#1d3fa8"/><rect x="2" y="9" width="8" height="22" fill="#151515"/>${[12,20,28].map(y=>`<rect x="-2" y="${y-1}" width="8" height="2" fill="#e0c068"/>`).join('')}
 <text x="14" y="14" font-size="5" fill="#fff" font-family="Arial">VCC</text><text x="14" y="22" font-size="5" fill="#fff" font-family="Arial">GND</text><text x="14" y="30" font-size="5" fill="#fff" font-family="Arial">OUT</text>
 <rect x="34" y="12" width="12" height="12" fill="#2a62d9" stroke="#1a3f9a"/><circle cx="40" cy="18" r="3" fill="#ddd"/><circle id="dl" cx="56" cy="12" r="2.2" fill="${s&&s.on?'#30ff60':'#1d4d2a'}"/><circle cx="56" cy="26" r="2.2" fill="#ff3030"/><rect x="62" y="10" width="14" height="16" fill="#151515"/>
 <rect x="82" y="8" width="22" height="24" rx="2" fill="#111"/><circle cx="88" cy="20" r="4" fill="#5b7fa8"/><circle cx="98" cy="20" r="4" fill="#232323"/>`},
relay:{w:130,h:66,pins:[{name:'VCC',x:4,y:22},{name:'GND',x:4,y:32},{name:'IN',x:4,y:42},{name:'COM',x:124,y:33},{name:'NO',x:124,y:20}],
 svg:s=>`<rect x="8" y="4" width="118" height="58" rx="3" fill="#1f4fa0"/><rect x="2" y="17" width="8" height="30" fill="#151515"/>${[22,32,42].map(y=>`<rect x="-2" y="${y-1}" width="8" height="2" fill="#e0c068"/>`).join('')}
 <text x="13" y="24" font-size="5" fill="#fff" font-family="Arial">VCC</text><text x="13" y="34" font-size="5" fill="#fff" font-family="Arial">GND</text><text x="13" y="44" font-size="5" fill="#fff" font-family="Arial">IN</text>
 <rect x="40" y="10" width="52" height="44" rx="2" fill="#1d5fd8" stroke="#123f96"/><text x="66" y="28" font-size="6.5" fill="#fff" text-anchor="middle" font-family="Arial" font-weight="700">SRD-05VDC</text><text x="66" y="38" font-size="5" fill="#dfe9ff" text-anchor="middle" font-family="Arial">10A 250VAC</text><text x="66" y="46" font-size="5" fill="#dfe9ff" text-anchor="middle" font-family="Arial">10A 30VDC</text>
 <rect x="104" y="10" width="20" height="44" rx="1" fill="#2a8a3e"/>${scr(114,20)}${scr(114,33)}${scr(114,46)}<circle cx="28" cy="54" r="2.6" fill="${s&&s.on?'#ff3030':'#4a1515'}"/>`},
pump:{w:150,h:150,pins:[{name:'+',x:10,y:118},{name:'-',x:10,y:130}],
 svg:s=>`<path d="M60 40 Q60 10 100 14 L104 14" stroke="#cfe7ff" stroke-width="5" fill="none"/><rect x="74" y="60" width="70" height="80" rx="6" fill="#8b5a2b"/><rect x="70" y="56" width="78" height="10" rx="3" fill="#a56a32"/><path d="M109 56 C100 30 84 28 80 18 M109 56 C112 30 128 26 134 14 M109 56 C109 34 110 24 108 10" stroke="#2f9a4a" stroke-width="5" fill="none" stroke-linecap="round"/>
 <rect x="6" y="104" width="54" height="40" rx="4" fill="#9ec9f0" opacity=".55"/><rect x="20" y="96" width="26" height="40" rx="5" fill="#e8e8e8" stroke="#aaa"/><rect x="29" y="40" width="7" height="58" fill="#cfe7ff"/>
 ${s&&s.on?[0,1,2].map(i=>`<circle cx="${104+i*5}" cy="${24+((s.t*60+i*9)%30)}" r="2.2" fill="#4fa8ff"/>`).join(''):''}`},
soil:{w:44,h:150,pins:[{name:'VCC',x:12,y:4},{name:'GND',x:22,y:4},{name:'AOUT',x:32,y:4}],
 svg:()=>`<rect x="4" y="6" width="36" height="140" rx="3" fill="#141414"/><path d="M4 120 L22 146 L40 120" fill="#141414"/><rect x="10" y="20" width="24" height="16" fill="#222"/><text x="22" y="64" font-size="6" fill="#fff" text-anchor="middle" font-family="Arial" transform="rotate(-90 22 64)">Capacitive v1.2</text><path d="M10 80h24M10 90h24" stroke="#fff" stroke-width=".6"/>${[12,22,32].map(x=>`<rect x="${x-1}" y="0" width="2" height="7" fill="#e0c068"/>`).join('')}`},
uln:{w:100,h:96,pins:['IN1','IN2','IN3','IN4'].map((n,i)=>({name:n,x:4,y:24+i*10})).concat([{name:'+',x:4,y:74},{name:'-',x:4,y:84}]),
 svg:s=>`<rect x="8" y="4" width="88" height="88" rx="4" fill="#2f8a3a"/><rect x="2" y="18" width="8" height="40" fill="#151515"/>${[24,34,44,54,74,84].map(y=>`<rect x="-2" y="${y-1}" width="8" height="2" fill="#e0c068"/>`).join('')}
 ${['IN1','IN2','IN3','IN4'].map((n,i)=>`<text x="13" y="${26+i*10}" font-size="5" fill="#fff" font-family="Arial">${n}</text>`).join('')}<rect x="30" y="28" width="22" height="44" fill="#141414"/><text x="41" y="52" font-size="5" fill="#bbb" text-anchor="middle" font-family="Arial" transform="rotate(-90 41 52)">ULN2003</text>
 ${[0,1,2,3].map(i=>`<circle cx="66" cy="${24+i*12}" r="3.4" fill="${s&&s.c&&s.c[i]?'#ff3030':'#4a1515'}"/><text x="74" y="${26+i*12}" font-size="5" fill="#fff" font-family="Arial">${'ABCD'[i]}</text>`).join('')}<rect x="58" y="74" width="34" height="12" fill="#f2f2f2"/>`},
rc522:{w:150,h:104,pins:['SDA','SCK','MOSI','MISO','IRQ','GND','RST','3.3V'].map((n,i)=>({name:n,x:6,y:14+i*11})),
 svg:()=>`<rect x="12" y="2" width="136" height="100" rx="4" fill="#1f4fa0"/>${[0,1,2,3].map(i=>`<rect x="${60+i*6}" y="${10+i*6}" width="${80-i*12}" height="${84-i*12}" rx="4" fill="none" stroke="#d9b54a" stroke-width="2"/>`).join('')}<rect x="24" y="40" width="20" height="20" fill="#151515"/><rect x="26" y="70" width="12" height="6" fill="#c9ced6"/>
 <rect x="4" y="8" width="8" height="90" fill="#151515"/>${['SDA','SCK','MOSI','MISO','IRQ','GND','RST','3.3V'].map((n,i)=>`<rect x="0" y="${13+i*11}" width="8" height="2" fill="#e0c068"/><text x="15" y="${16+i*11}" font-size="5" fill="#fff" font-family="Arial">${n}</text>`).join('')}<text x="100" y="98" font-size="6" fill="#fff" font-family="Arial">RFID-RC522</text>`},
card:{w:96,h:62,pins:[],svg:()=>`<rect x="2" y="2" width="92" height="58" rx="6" fill="#f7f7f7" stroke="#bbb"/><rect x="10" y="12" width="20" height="16" rx="2" fill="#e0c068"/><text x="48" y="48" font-size="9" fill="#0b2559" text-anchor="middle" font-family="Arial" font-weight="700">ELECTROFLY</text><text x="48" y="56" font-size="5.5" fill="#666" text-anchor="middle" font-family="Arial">13.56 MHz · UID 4A 1F 9C 2B</text>`},
panel:{w:110,h:60,pins:[],svg:()=>`<g id="pan" style="transform-origin:55px 52px"><rect x="5" y="10" width="100" height="40" rx="2" fill="#0e2a6b" stroke="#c7ccd3" stroke-width="2"/>${[1,2,3,4].map(i=>`<path d="M${5+i*20} 10v40" stroke="#c7d3e8" stroke-width=".8"/>`).join('')}<path d="M5 30h100" stroke="#c7d3e8" stroke-width=".8"/></g>`},
obstacle:{w:70,h:26,pins:[],svg:()=>`<rect x="2" y="2" width="66" height="22" rx="3" fill="#0b2559"/><text x="35" y="17" font-size="9" fill="#fff" text-anchor="middle" font-family="Arial">Object</text>`},
battery:{w:120,h:50,pins:[{name:'+',x:116,y:16},{name:'-',x:116,y:34}],svg:()=>`<rect x="2" y="2" width="110" height="46" rx="4" fill="#151515"/><rect x="8" y="7" width="96" height="16" rx="8" fill="#2a6fd6"/><rect x="8" y="27" width="96" height="16" rx="8" fill="#2a6fd6"/><text x="56" y="18" font-size="7" fill="#fff" text-anchor="middle" font-family="Arial">18650 3.7V</text><text x="56" y="38" font-size="7" fill="#fff" text-anchor="middle" font-family="Arial">18650 3.7V</text>`}
};
const RED='#e5332a',BLK='#222',YEL='#f2c21b',GRN='#18a04a',BLU='#2b6fe0',ORG='#ff8a1f',PUR='#8a4fd8',WHT='#ddd';

/* ---------- lesson circuits ---------- */
const LED=(id,x,y,color,flip)=>({id,t:'wokwi-led',x,y,a:{color}});
const RES=(id,x,y,v='220')=>({id,t:'wokwi-resistor',x,y,a:{value:v}});
const CIR={
1:{parts:[],note:'Watch the orange L LED on the board — it is wired to pin 13.'},
2:{parts:[RES('r1',380,96),RES('r2',470,96),RES('r3',560,96),LED('red',430,40,'red'),LED('yel',520,40,'yellow'),LED('grn',610,40,'green')],
 wires:[['uno:2','r1:1',RED],['r1:2','red:A',RED],['uno:3','r2:1',YEL],['r2:2','yel:A',YEL],['uno:4','r3:1',GRN],['r3:2','grn:A',GRN],['red:C','uno:GND.1',BLK],['yel:C','uno:GND.1',BLK],['grn:C','uno:GND.1',BLK]],
 tick(){els.red.value=u.high(2);els.yel.value=u.high(3);els.grn.value=u.high(4)}},
3:{parts:[{id:'b',t:'wokwi-pushbutton',x:450,y:50,a:{color:'red'}}],wires:[['uno:2','b:1.l',BLU],['b:2.r','uno:GND.1',BLK]],
 setup(){u.set(2,1);els.b.addEventListener('button-press',()=>u.set(2,0));els.b.addEventListener('button-release',()=>u.set(2,1))},note:'Click the red button. The board LED (pin 13) toggles.'},
4:{parts:[{id:'p',t:'wokwi-potentiometer',x:470,y:330,a:{value:'40'}}],wires:[['p:SIG','uno:A0',GRN],['p:VCC','uno:5V',RED],['p:GND','uno:GND.2',BLK]],
 tick(){u.analog(0,(+els.p.value||0)/100*5)},note:'Drag the knob and watch the values in the Serial monitor.'},
5:{parts:[RES('r',420,90),LED('l',480,30,'blue')],wires:[['uno:9','r:1',BLU],['r:2','l:A',BLU],['l:C','uno:GND.1',BLK]],
 setup(){ctl.d=new A.Duty(u,9)},tick(){const d=ctl.d.read();els.l.value=d>0.01;els.l.brightness=d}},
6:{parts:[{id:'bz',t:'wokwi-buzzer',x:460,y:30}],wires:[['uno:8','bz:2',ORG],['bz:1','uno:GND.1',BLK]],sound:8,note:'Press Sound on to hear the melody.'},
7:{parts:[{id:'ldr',t:'wokwi-photoresistor-sensor',x:440,y:330},RES('r',420,90),LED('l',480,30,'white')],
 wires:[['ldr:AO','uno:A0',GRN],['ldr:VCC','uno:5V',RED],['ldr:GND','uno:GND.2',BLK],['uno:9','r:1',BLU],['r:2','l:A',BLU],['l:C','uno:GND.1',BLK]],
 inputs:[['range','light','Room light',0,100,70,'%']],tick(){const v=ctl.light/100;u.analog(0,0.15+4.7*v);els.ldr.ledDO=v<0.3;els.l.value=u.high(9)}},
8:{parts:[{id:'dht',t:'wokwi-dht22',x:470,y:20}],wires:[['dht:SDA','uno:2',GRN],['dht:VCC','uno:5V',RED],['dht:GND','uno:GND.1',BLK]],
 inputs:[['range','temp','Temperature',0,50,28,'°C'],['range','hum','Humidity',20,90,60,'%']],setup(){A.dht(u,2,11,()=>({t:+ctl.temp,h:+ctl.hum}))}},
9:{parts:[{id:'us',t:'wokwi-hc-sr04',x:430,y:200},{id:'ob',c:'obstacle',x:450,y:40}],wires:[['us:TRIG','uno:9',YEL],['us:ECHO','uno:10',GRN],['us:VCC','uno:5V',RED],['us:GND','uno:GND.2',BLK]],
 inputs:[['range','dist','Object distance',2,400,42,'cm']],setup(){A.hcsr04(u,9,10,()=>+ctl.dist)},tick(){els.ob.style.top=(180-Math.min(400,ctl.dist)/400*170)+'px'}},
10:{parts:[{id:'sv',t:'wokwi-servo',x:440,y:40}],wires:[['sv:PWM','uno:9',ORG],['sv:V+','uno:5V',RED],['sv:GND','uno:GND.1',BLK]],
 setup(){ctl.p=new A.Pulse(u,9)},tick(){if(ctl.p.us)els.sv.angle=Math.max(0,Math.min(180,(ctl.p.us-544)/(2400-544)*180))}},
11:{parts:[{id:'drv',c:'l298n',x:400,y:200},{id:'m',c:'motor',x:600,y:210},{id:'bat',c:'battery',x:400,y:40}],
 wires:[['uno:5','drv:ENA',WHT],['uno:7','drv:IN1',PUR],['uno:8','drv:IN2',BLU],['drv:OUT3','m:M+',RED],['drv:OUT4','m:M-',BLK],['bat:+','drv:12V',RED],['bat:-','drv:GND',BLK],['drv:GND','uno:GND.1',BLK]],
 setup(){ctl.en=new A.Duty(u,5);ctl.rot=0},tick(dt){const d=ctl.en.read(),dir=u.high(7)&&!u.high(8)?1:!u.high(7)&&u.high(8)?-1:0;ctl.rot+=dir*d*dt*900;els.m.querySelector('#spin').style.transform=`rotate(${ctl.rot}deg)`;els.drv.querySelector('#pl').setAttribute('fill',d>0&&dir?'#ff3030':'#4a1515')}},
12:{parts:[{id:'ir',c:'ir',x:450,y:60}],wires:[['ir:OUT','uno:2',GRN],['ir:VCC','uno:5V',RED],['ir:GND','uno:GND.2',BLK]],
 inputs:[['toggle','black','Surface under sensor',['White floor','Black line'],0]],tick(){const b=ctl.black==1;u.set(2,b);draw('ir',{on:!b})}},
13:{parts:[{id:'lcd',t:'wokwi-lcd1602',x:390,y:20,a:{pins:'i2c'}}],wires:[['lcd:SDA','uno:A4',BLU],['lcd:SCL','uno:A5',YEL],['lcd:VCC','uno:5V',RED],['lcd:GND','uno:GND.2',BLK]],
 setup(){ctl.lcd=A.lcdI2C(16,2);u.i2c[0x27]=ctl.lcd},tick(){if(ctl.lcd.st.dirty){ctl.lcd.st.dirty=false;els.lcd.characters=ctl.lcd.chars();els.lcd.backlight=ctl.lcd.st.backlight}}},
14:{parts:[{id:'ol',t:'wokwi-ssd1306',x:470,y:30}],wires:[['ol:DATA','uno:A4',BLU],['ol:CLK','uno:A5',YEL],['ol:VIN','uno:5V',RED],['ol:GND','uno:GND.2',BLK]],
 setup(){ctl.ol=A.ssd1306();u.i2c[0x3C]=ctl.ol},tick(){const o=ctl.ol;if(!o.st.dirty||!els.ol.imageData)return;o.st.dirty=false;const im=els.ol.imageData.data;for(let p=0;p<8;p++)for(let x=0;x<128;x++){const b=o.fb[p*128+x];for(let k=0;k<8;k++){const on=o.st.on&&(!!((b>>k)&1))!==o.st.invert,i=((p*8+k)*128+x)*4;im[i]=on?150:0;im[i+1]=on?230:0;im[i+2]=on?255:0;im[i+3]=255}}els.ol.redraw()}},
15:{parts:[{id:'pir',t:'wokwi-pir-motion-sensor',x:420,y:30},{id:'bz',t:'wokwi-buzzer',x:600,y:40}],wires:[['pir:OUT','uno:2',GRN],['pir:VCC','uno:5V',RED],['pir:GND','uno:GND.2',BLK],['uno:8','bz:2',ORG],['bz:1','uno:GND.1',BLK]],sound:8,
 inputs:[['button','walk','Walk past the sensor']],setup(){u.set(2,0);ctl.until=0},tick(){u.set(2,simMs<ctl.until)},on:{walk(){ctl.until=simMs+3000}}},
16:{parts:[{id:'soil',c:'soil',x:640,y:300},{id:'rl',c:'relay',x:400,y:40},{id:'pump',c:'pump',x:600,y:20}],wires:[['soil:AOUT','uno:A0',GRN],['soil:VCC','uno:5V',RED],['soil:GND','uno:GND.2',BLK],['uno:7','rl:IN',PUR],['rl:VCC','uno:5V',RED],['rl:GND','uno:GND.1',BLK],['rl:NO','pump:+',RED]],
 inputs:[['range','dry','Soil dryness',0,100,70,'%']],tick(){u.analog(0,(1.4+2.8*ctl.dry/100));const on=u.isOut(7)&&!u.high(7);draw('rl',{on});draw('pump',{on,t:simMs/1000})}},
17:{parts:[{id:'ring',t:'wokwi-led-ring',x:450,y:20,a:{pixels:'12'}}],wires:[['ring:DIN','uno:6',GRN],['ring:VCC','uno:5V',RED],['ring:GND','uno:GND.1',BLK]],
 setup(){ctl.px=A.neopixel(u,6,12)},tick(){ctl.px.forEach((c,i)=>els.ring.setPixel(i,{r:Math.min(1,c[0]/255*3),g:Math.min(1,c[1]/255*3),b:Math.min(1,c[2]/255*3)}))}},
18:{parts:[{id:'mpu',t:'wokwi-mpu6050',x:470,y:40}],wires:[['mpu:SDA','uno:A4',BLU],['mpu:SCL','uno:A5',YEL],['mpu:VCC','uno:5V',RED],['mpu:GND','uno:GND.2',BLK]],
 inputs:[['range','tx','Tilt left/right',-90,90,20,'°'],['range','ty','Tilt forward/back',-90,90,0,'°']],setup(){ctl.m=A.mpu6050();u.i2c[0x68]=ctl.m},
 tick(){const x=ctl.tx*Math.PI/180,y=ctl.ty*Math.PI/180;Object.assign(ctl.m.st,{ax:Math.sin(x),ay:Math.sin(y),az:Math.cos(x)*Math.cos(y)});els.mpu.style.transform=`perspective(300px) rotateY(${ctl.tx}deg) rotateX(${-ctl.ty}deg)`}},
19:{parts:[{id:'uln',c:'uln',x:400,y:40},{id:'st',t:'wokwi-stepper-motor',x:560,y:20,a:{size:'17'}}],wires:[['uno:8','uln:IN1',BLU],['uno:9','uln:IN2',PUR],['uno:10','uln:IN3',YEL],['uno:11','uln:IN4',ORG],['uln:+','uno:5V',RED],['uln:-','uno:GND.2',BLK]],
 setup(){ctl.s=A.stepper(u,[8,10,9,11])},tick(){els.st.angle=ctl.s.steps/2048*360;draw('uln',{c:[8,9,10,11].map(p=>u.high(p))})}},
20:{parts:[{id:'kp',t:'wokwi-membrane-keypad',x:400,y:10,s:.62},{id:'sv',t:'wokwi-servo',x:620,y:60}],wires:[['kp:R1','uno:9',YEL],['kp:R2','uno:8',YEL],['kp:R3','uno:7',YEL],['kp:R4','uno:6',YEL],['kp:C1','uno:5',GRN],['kp:C2','uno:4',GRN],['kp:C3','uno:3',GRN],['kp:C4','uno:2',GRN],['sv:PWM','uno:A0',ORG],['sv:V+','uno:5V',RED],['sv:GND','uno:GND.2',BLK]],
 setup(){ctl.k=A.keypad(u,[9,8,7,6],[5,4,3,2]);ctl.p=new A.Pulse(u,14);els.kp.addEventListener('button-press',e=>ctl.k.press(e.detail.row,e.detail.column));els.kp.addEventListener('button-release',e=>ctl.k.release(e.detail.row,e.detail.column))},
 tick(){if(ctl.p.us)els.sv.angle=(ctl.p.us-544)/(2400-544)*180},note:'Type 1 2 3 4 then # on the keypad to open the lock.'},
21:{parts:[{id:'rf',c:'rc522',x:420,y:200},{id:'cd',c:'card',x:640,y:60}],wires:[['rf:SDA','uno:10',YEL],['rf:SCK','uno:13',GRN],['rf:MOSI','uno:11',BLU],['rf:MISO','uno:12',PUR],['rf:RST','uno:9',WHT],['rf:GND','uno:GND.1',BLK],['rf:3.3V','uno:3.3V',RED]],
 inputs:[['button','tap','Tap the card on the reader']],setup(){ctl.c=A.rc522(u,10,[0x4A,0x1F,0x9C,0x2B]);ctl.until=0},
 tick(){const on=simMs<ctl.until;ctl.c.present=on;if(!on)ctl.c.halted=false;els.cd.style.left=(on?540:640)+'px';els.cd.style.top=(on?225:60)+'px'},on:{tap(){ctl.until=simMs+1500}}},
29:{parts:[{id:'l1',t:'wokwi-photoresistor-sensor',x:390,y:330},{id:'l2',t:'wokwi-photoresistor-sensor',x:560,y:330},{id:'sv',t:'wokwi-servo',x:470,y:120},{id:'pn',c:'panel',x:480,y:20}],
 wires:[['l1:AO','uno:A0',GRN],['l2:AO','uno:A1',BLU],['l1:VCC','uno:5V',RED],['l2:VCC','uno:5V',RED],['l1:GND','uno:GND.2',BLK],['l2:GND','uno:GND.2',BLK],['sv:PWM','uno:9',ORG],['sv:V+','uno:5V',RED],['sv:GND','uno:GND.1',BLK]],
 inputs:[['range','sun','Sun position',10,170,140,'°']],setup(){ctl.p=new A.Pulse(u,9)},
 tick(){const ang=ctl.p.us?(ctl.p.us-544)/(2400-544)*180:90;els.sv.angle=ang;const d=Math.max(-1,Math.min(1,(ctl.sun-ang)/40));u.analog(0,2.5+1.6*d);u.analog(1,2.5-1.6*d);els.pn.querySelector('#pan').style.transform=`rotate(${90-ang}deg)`;els.l1.ledDO=d>0.1;els.l2.ledDO=d<-0.1}},
25:{robot:'line2'},26:{robot:'avoid'},28:{robot:'pid'}
};

/* ---------- stage ---------- */
function draw(id,s){const p=P[els[id].dataset.c];els[id].innerHTML=`<svg width="${p.w}" height="${p.h}" viewBox="0 0 ${p.w} ${p.h}" overflow="visible">${p.svg(s)}</svg>`}
function pinPos(spec){const[id,name]=spec.split(':'),el=els[id];if(!el)return null;const info=el.pinInfo||[];const pi=info.find(p=>p.name===name);if(!pi)return null;const sc=+(el.dataset.s||1);return[el.offsetLeft+pi.x*sc,el.offsetTop+pi.y*sc,pi]}
function drawWires(){const svg=$('#ckWires');if(!svg)return;const c=CIR[les.id];if(!c.wires){svg.innerHTML='';return}
  svg.innerHTML=c.wires.map(([a,b,col])=>{const p=pinPos(a),q=pinPos(b);if(!p||!q)return'';const dyA=a.startsWith('uno:')?(p[1]<els.uno.offsetTop+60?-1:1):(p[1]>q[1]?-1:1);const dyB=b.startsWith('uno:')?(q[1]<els.uno.offsetTop+60?-1:1):(q[1]>p[1]?-1:1);const k=Math.max(30,Math.abs(p[1]-q[1])*.45);
   const d=`M${p[0]} ${p[1]} C${p[0]} ${p[1]+dyA*k} ${q[0]} ${q[1]+dyB*k} ${q[0]} ${q[1]}`;return`<path d="${d}" stroke="#0003" stroke-width="4.2" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${col}" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="${p[0]}" cy="${p[1]}" r="2.6" fill="${col}"/><circle cx="${q[0]}" cy="${q[1]}" r="2.6" fill="${col}"/>`}).join('')}
function fit(){const w=$('#ckStage');if(!w)return;const wr=w.parentElement,box=wr.clientWidth;const k=Math.max(0.6,Math.min(1.25,box/SW));w.style.transform=`scale(${k})`;wr.style.height=(SH*k+(SW*k>box+1?10:0))+'px';let z=wr.querySelector('.cksz');if(!z){z=document.createElement('div');z.className='cksz';z.style.cssText='height:1px;pointer-events:none';wr.appendChild(z)}z.style.width=(SW*k)+'px'}
function build(){
  const c=CIR[les.id],st=$('#ckStage');els={};ctl={};st.innerHTML='';
  if(c.robot){st.innerHTML='<canvas id="ckArena" width="900" height="900" style="position:absolute;left:150px;top:0;width:470px;height:470px;border-radius:18px"></canvas>';return}
  const mk=(id,tag,x,y,a={},sc=1)=>{const e=document.createElement(tag);for(const k in a)e.setAttribute(k,a[k]);e.style.cssText=`position:absolute;left:${x}px;top:${y}px;transform-origin:0 0;${sc!==1?`transform:scale(${sc})`:''}`;e.dataset.s=sc;st.appendChild(e);els[id]=e;return e};
  mk('uno','wokwi-arduino-uno',40,150).ledPower=true;
  const usb=document.createElement('div');usb.style.cssText='position:absolute;left:-46px;top:181px;width:92px;height:52px;pointer-events:none';
  usb.innerHTML='<svg width="92" height="52" viewBox="0 0 92 52"><rect x="0" y="22" width="30" height="8" rx="3" fill="#2a2a2a"/><path d="M28 14h10l6 4v16l-6 4H28z" fill="#1d1d1d"/><rect x="42" y="6" width="34" height="40" rx="4" fill="#2b2b2b"/><rect x="46" y="10" width="26" height="32" rx="2" fill="#3a3a3a"/><path d="M55 20l4-4 4 4m-4-4v20m-5-8l5 4 5-4" stroke="#7a7a7a" stroke-width="1.6" fill="none"/><rect x="76" y="11" width="16" height="30" fill="#c9ccd1"/><rect x="76" y="11" width="16" height="4" fill="#e3e5e8"/></svg>';st.insertBefore(usb,st.firstChild);
  for(const p of c.parts||[]){if(p.c){const e=mk(p.id,'div',p.x,p.y);e.dataset.c=p.c;e.pinInfo=P[p.c].pins;draw(p.id)}else mk(p.id,p.t,p.x,p.y,p.a,p.s||1)}
  const ws=document.createElementNS('http://www.w3.org/2000/svg','svg');ws.id='ckWires';ws.setAttribute('width',SW);ws.setAttribute('height',SH);ws.style.cssText='position:absolute;inset:0;pointer-events:none;overflow:visible';st.appendChild(ws);
  setTimeout(drawWires,60);setTimeout(drawWires,400);
}

/* ---------- robot arena (firmware drives the motors) ---------- */
const AR=300;let R=null;
function trackPts(){const t=[];for(let i=0;i<=240;i++){const a=i/240*Math.PI*2;t.push([150+112*Math.cos(a),150+78*Math.sin(a)+20*Math.sin(2*a)*Math.cos(a)])}return t}
const OBS=[[40,40,40,30],[220,50,36,46],[60,210,50,34],[215,215,40,40],[135,120,30,30]];
function robotSetup(kind){const tr=trackPts(),a0=Math.atan2(tr[1][1]-tr[0][1],tr[1][0]-tr[0][0]);
  R={kind,tr,x:tr[0][0],y:tr[0][1],a:a0,vl:0,vr:0,neck:90,trail:[]};if(kind==='avoid'){R.x=150;R.y=270;R.a=-Math.PI/2}
  ctl.L=new A.Duty(u,5);ctl.Rt=new A.Duty(u,6);
  if(kind==='avoid'){ctl.np=new A.Pulse(u,3);A.hcsr04(u,12,11,()=>R.dist)}}
function lineDist(px,py){let m=1e9;const t=R.tr;for(let i=0;i<t.length-1;i++){const[ax,ay]=t[i],[bx,by]=t[i+1],dx=bx-ax,dy=by-ay,q=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy)));m=Math.min(m,Math.hypot(px-ax-q*dx,py-ay-q*dy))}return m}
const blocked=(x,y)=>x<0||y<0||x>AR||y>AR||(R.kind==='avoid'&&OBS.some(([ox,oy,w,h])=>x>ox&&x<ox+w&&y>oy&&y<oy+h));
function sensorPt(fwd,lat){const c=Math.cos(R.a),s=Math.sin(R.a);return[R.x+c*fwd-s*lat,R.y+s*fwd+c*lat]}
function robotStep(dt){const sp=58,base=13;const dl=ctl.L.read(),dr=ctl.Rt.read();
  const dirL=u.high(7)&&!u.high(8)?1:!u.high(7)&&u.high(8)?-1:0,dirR=u.high(9)&&!u.high(10)?1:!u.high(9)&&u.high(10)?-1:0;
  const tl=dl*dirL*sp,tr=dr*dirR*sp;R.vl+=(tl-R.vl)*Math.min(1,dt*14);R.vr+=(tr-R.vr)*Math.min(1,dt*14);
  const v=(R.vl+R.vr)/2,w=(R.vl-R.vr)/base,nx=R.x+Math.cos(R.a)*v*dt,ny=R.y+Math.sin(R.a)*v*dt;R.a+=w*dt;
  if(!blocked(nx+Math.cos(R.a)*11,ny+Math.sin(R.a)*11)&&!blocked(nx,ny)){R.x=nx;R.y=ny}
  if(R.kind==='line2'){[[2,-1.8],[3,1.8]].forEach(([pin,lat])=>{const p=sensorPt(9,lat);u.set(pin,lineDist(p[0],p[1])<1.25)})}
  if(R.kind==='pid'){for(let i=0;i<5;i++){const p=sensorPt(9,(i-2)*1.2),d=lineDist(p[0],p[1]),cov=Math.max(0,Math.min(1,(1.3-d)/0.7));u.analog(i,4.7-4.3*cov)}}
  if(R.kind==='avoid'){if(ctl.np.us)R.neck=Math.max(0,Math.min(180,(ctl.np.us-544)/(2400-544)*180));const ang=R.a-(R.neck-90)*Math.PI/180,o=sensorPt(10,0);let d=0;for(;d<300;d+=.5)if(blocked(o[0]+Math.cos(ang)*d,o[1]+Math.sin(ang)*d))break;R.dist=d;R.ray=ang}}
function robotDraw(){const cv=$('#ckArena');if(!cv)return;const g=cv.getContext('2d'),k=cv.width/AR,dark=document.documentElement.dataset.theme==='dark'||(!document.documentElement.dataset.theme&&matchMedia('(prefers-color-scheme: dark)').matches);
  g.setTransform(1,0,0,1,0,0);g.fillStyle=dark?'#e9eef2':'#f4f6f2';g.fillRect(0,0,cv.width,cv.height);g.scale(k,k);
  g.strokeStyle='#dde3e8';g.lineWidth=.3;for(let i=0;i<=AR;i+=25){g.beginPath();g.moveTo(i,0);g.lineTo(i,AR);g.moveTo(0,i);g.lineTo(AR,i);g.stroke()}
  if(R.kind!=='avoid'){g.strokeStyle='#111';g.lineWidth=1.9;g.lineJoin='round';g.beginPath();R.tr.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()}
  else OBS.forEach(([x,y,w,h])=>{g.fillStyle='#0b2559';g.fillRect(x,y,w,h);g.fillStyle='#00a6e0';g.fillRect(x,y,w,2.5)});
  R.trail.push([R.x,R.y]);if(R.trail.length>400)R.trail.shift();g.strokeStyle='rgba(0,166,224,.35)';g.lineWidth=.8;g.beginPath();R.trail.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();
  g.save();g.translate(R.x,R.y);g.rotate(R.a);
  if(R.kind==='avoid'){const rel=-(R.neck-90)*Math.PI/180,d=Math.min(R.dist||0,200);g.save();g.translate(10,0);g.rotate(rel);g.fillStyle=d<30?'rgba(229,72,77,.28)':'rgba(0,166,224,.22)';g.beginPath();g.moveTo(0,0);g.lineTo(d,-d*.26);g.lineTo(d,d*.26);g.fill();g.fillStyle='#1f5fd1';g.fillRect(-1,-4.5,2.2,9);g.fillStyle='#d0d4da';g.beginPath();g.arc(1.6,-2.2,1.5,0,7);g.arc(1.6,2.2,1.5,0,7);g.fill();g.restore()}
  g.fillStyle='#1b1b1b';[[-7,-8.6],[3,-8.6],[-7,6.2],[3,6.2]].forEach(([x,y])=>{g.fillRect(x,y,6.5,2.4)});g.fillStyle='#ffc02e';[[-6,-6.4],[3,-6.4],[-6,4.2],[3,4.2]].forEach(([x,y])=>g.fillRect(x,y,4,2.2));
  g.fillStyle='rgba(127,216,245,.75)';g.beginPath();g.roundRect(-10,-6.2,20,12.4,2);g.fill();g.strokeStyle='#4aa9cc';g.lineWidth=.3;g.stroke();
  g.fillStyle='#00878f';g.fillRect(-6,-3.2,7,5.3);g.fillStyle='#111';g.fillRect(-4,-1.2,3,1.5);g.fillStyle='#c8102e';g.fillRect(2,-2.6,4.2,4.2);g.fillStyle='#151515';g.fillRect(2.8,-1.8,2.6,2.6);
  if(R.kind==='line2')[-1.8,1.8].forEach((lat,i)=>{const on=lineDist(...sensorPt(9,lat))<1.25;g.fillStyle='#1d3fa8';g.fillRect(7.5,lat-1,2.6,2);g.fillStyle=on?'#ff8a1f':'#9fb2d4';g.fillRect(9,lat-.6,1.2,1.2)});
  if(R.kind==='pid'){g.fillStyle='#141414';g.fillRect(7.6,-3.6,2.4,7.2);for(let i=0;i<5;i++){const p=sensorPt(9,(i-2)*1.2),on=lineDist(p[0],p[1])<1.2;g.fillStyle=on?'#ff8a1f':'#666';g.fillRect(8.6,(i-2)*1.2-.4,.9,.8)}}
  g.restore();g.fillStyle='#4e5f80';g.font='6px Archivo, sans-serif';g.fillText('3 × 3 m arena · grid 25 cm · robot driven by the lesson firmware',5,AR-5)}

/* ---------- inputs ---------- */
function inputs(){const c=CIR[les.id],box=$('#ckIn');const list=c.inputs||[];box.innerHTML=list.map(i=>{if(i[0]==='range'){ctl[i[1]]=i[5];return`<label class="ckr"><span>${i[2]} <b id="ckv-${i[1]}">${i[5]} ${i[6]}</b></span><input type="range" min="${i[3]}" max="${i[4]}" value="${i[5]}" data-in="${i[1]}" data-u="${i[6]}"></label>`}
  if(i[0]==='toggle'){ctl[i[1]]=i[4];return`<div class="ckr"><span>${i[2]}</span><div class="row">${i[3].map((t,k)=>`<button class="btn ${k==i[4]?'on':''}" data-tg="${i[1]}" data-v="${k}">${t}</button>`).join('')}</div></div>`}
  return`<button class="btn c" data-act="${i[1]}">${i[2]}</button>`}).join('')+(c.note?`<p class="note" style="margin:0;flex-basis:100%">${c.note}</p>`:'');box.style.display=box.innerHTML?'':'none'}
document.addEventListener('input',e=>{const t=e.target;if(t.dataset&&t.dataset.in){ctl[t.dataset.in]=+t.value;const b=document.getElementById('ckv-'+t.dataset.in);if(b)b.textContent=t.value+' '+t.dataset.u}});
document.addEventListener('click',e=>{const t=e.target.closest('[data-tg],[data-act]');if(!t||!les)return;if(t.dataset.tg){ctl[t.dataset.tg]=+t.dataset.v;t.parentElement.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===t))}if(t.dataset.act){const f=CIR[les.id].on&&CIR[les.id].on[t.dataset.act];f&&f()}});

/* ---------- run loop ---------- */
function boot(){cancelAnimationFrame(raf);const c=CIR[les.id];u=new A.Uno(FW['l'+String(les.id).padStart(2,'0')]);simMs=0;serBuf='';dec=new TextDecoder();const bytes=[];
  u.serial=ch=>{bytes.push(ch.charCodeAt(0));if(els.uno)els.uno.ledTX=true};ctl.bytes=bytes;
  if(c.robot){robotSetup(c.robot)}else{c.setup&&c.setup();if(c.sound)ctl.f=new A.Freq(u,c.sound);c.tick&&c.tick(0)}
  running=true;lastT=performance.now();runBtn(true);raf=requestAnimationFrame(loop)}
function runBtn(on){const b=$('#ckRun');if(!b)return;b.textContent=on?'Stop Simulation':'Start Simulation';b.classList.toggle('stop',on)}
function fmtT(ms){const t=Math.floor(ms/1000),h=Math.floor(t/3600),m=Math.floor(t/60)%60,x=t%60,z=n=>String(n).padStart(2,'0');return`Simulator time: ${z(h)}:${z(m)}:${z(x)}`}
let lastSec=-1;function showT(){const s=Math.floor(simMs/1000);if(s!==lastSec){lastSec=s;const e=$('#ckTime');if(e)e.textContent=fmtT(simMs)}}
function halt(){running=false;cancelAnimationFrame(raf);if(gain)gain.gain.value=0;runBtn(false)}
function stopSim(){halt();if(!les)return;simMs=0;lastSec=-1;showT();build();inputs();fit();preview();const sp=$('#ckSpd');if(sp)sp.textContent=''}
function preview(){const c=CIR[les.id];if(c.robot){try{u=new A.Uno(FW['l'+String(les.id).padStart(2,'0')]);robotSetup(c.robot);robotDraw()}catch(e){}}}
function loop(now){raf=requestAnimationFrame(loop);if(!running){lastT=now;return}const wall=Math.min(50,now-lastT);lastT=now;const c=CIR[les.id];const t0=performance.now();
  const sub=c.robot?2:4;let ms=wall;while(ms>0){const s=Math.min(sub,ms);u.run(Math.round(s*16000));simMs+=s;ms-=s;if(c.robot)robotStep(s/1000);else c.tick&&c.tick(s/1000);if(performance.now()-t0>28)break}
  perfAcc[0]+=wall-ms;perfAcc[1]+=wall;
  if(els.uno){els.uno.led13=u.high(13);if(els.uno.ledTX&&!ctl.bytes.length)els.uno.ledTX=false}
  if(ctl.bytes.length){serBuf+=dec.decode(new Uint8Array(ctl.bytes.splice(0)),{stream:true});if(serBuf.length>6000)serBuf=serBuf.slice(-4000);const s=$('#ckSer');s.textContent=serBuf;s.scrollTop=1e9}
  if(c.sound&&ctl.f){const on=ctl.f.active();if(els.bz)els.bz.hasSignal=on;if(gain){gain.gain.value=on?0.05:0;if(on)osc.frequency.value=ctl.f.hz}}
  if(c.robot)robotDraw();showT();
  if(perfAcc[1]>1000){$('#ckSpd').textContent=Math.round(perfAcc[0]/perfAcc[1]*100)+'% of real time · '+(simMs/1000).toFixed(1)+' s';perfAcc=[0,0]}}
function sound(on){try{if(on){audio=audio||new AudioContext();audio.resume();if(!osc){osc=audio.createOscillator();osc.type='square';gain=audio.createGain();gain.gain.value=0;osc.connect(gain).connect(audio.destination);osc.start()}}else if(gain)gain.gain.value=0;}catch(e){}}

/* ---------- code panel ---------- */
const KW=/\b(void|int|long|float|double|bool|boolean|char|byte|unsigned|const|uint8_t|uint16_t|uint32_t|if|else|for|while|do|return|switch|case|break|default|true|false|static|struct|class|new|String)\b/g;
const FN=/\b(setup|loop|pinMode|digitalWrite|digitalRead|analogWrite|analogRead|delay|delayMicroseconds|millis|micros|tone|noTone|pulseIn|map|constrain|Serial|begin|print|println|attach|write|show|setPixelColor|Color)\b/g;
function hl(line){const e=EFL.esc(line);let code=e,cm='';const i=e.indexOf('//');if(i>=0&&!/"[^"]*\/\/[^"]*"/.test(e.slice(0,i+2))){code=e.slice(0,i);cm=`<span class="c">${e.slice(i)}</span>`}
  if(/^\s*#/.test(code))return`<span class="p">${code}</span>${cm}`;
  const parts=code.split(/(&quot;.*?&quot;|"[^"]*")/);return parts.map((x,k)=>k%2?`<span class="s">${x}</span>`:x.replace(KW,'<span class="k">$1</span>').replace(FN,'<span class="t">$1</span>').replace(/\b(\d+(\.\d+)?|0x[0-9A-Fa-f]+|HIGH|LOW|OUTPUT|INPUT|INPUT_PULLUP|LED_BUILTIN|A[0-5])\b/g,'<span class="n">$1</span>')).join('')+cm}
function tcCode(src){return`<div class="tcc">${String(src).replace(/\t/g,'  ').split('\n').map(l=>`<div>${hl(l)||' '}</div>`).join('')}</div>`}

/* ---------- view ---------- */
const SIMS=()=>EFL.L.filter(l=>CIR[l.id]);
function open(id,auto){les=EFL.L.find(l=>l.id===id)||SIMS()[0];try{localStorage.setItem('efl_sim',les.id)}catch(e){}
  $('#ckPick').value=les.id;$('#ckTitle').textContent=les.t;$('#ckGoal').textContent=les.g;
  $('#ckCode').innerHTML=tcCode(les.c);$('#ckWire').innerHTML=`<ol class="steps">${les.w.map(s=>`<li>${EFL.esc(s)}</li>`).join('')}</ol>`;
  $('#ckSer').textContent='';serBuf='';halt();simMs=0;lastSec=-1;showT();build();inputs();fit();if(auto)boot();else preview()}
function init(){const v=$('#ckView');if(v.dataset.ready)return;v.dataset.ready=1;
  $('#ckPick').innerHTML=SIMS().map(l=>`<option value="${l.id}">${l.id}. ${EFL.esc(l.t)}</option>`).join('');
  $('#ckPick').onchange=e=>open(+e.target.value,false);
  $('#ckRun').onclick=()=>{if(running)stopSim();else{boot();sound(soundOn)}};
  $('#ckRst').onclick=()=>{$('#ckSer').textContent='';open(les.id,true);sound(soundOn)};
  $('#ckCodeBtn').onclick=()=>{const w=$('#ckWB'),off=w.classList.toggle('noside');$('#ckCodeBtn').setAttribute('aria-pressed',String(!off));fit();setTimeout(drawWires,50)};
  let soundOn=false;$('#ckSnd').onclick=()=>{soundOn=!soundOn;$('#ckSnd').classList.toggle('on',soundOn);$('#ckSnd').textContent=soundOn?'Sound on':'Sound off';sound(soundOn)};
  $('#ckClr').onclick=()=>{serBuf='';$('#ckSer').textContent=''};
  document.querySelectorAll('[data-ckt]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-ckt]').forEach(x=>x.classList.toggle('on',x===b));['ckCode','ckWire'].forEach(id=>$('#'+id).style.display=id===b.dataset.ckt?'':'none')});
  new ResizeObserver(fit).observe(v)}
window.EFSIM={ready:true,show(id){if(!FW)return;init();let pick=id||+(localStorage.getItem('efl_sim')||0)||SIMS()[0].id;if(!CIR[pick])pick=SIMS()[0].id;if(!les||les.id!==pick||!u||id)open(pick,!!id)},hide(){if(running)stopSim()},
  load(fw){FW=fw},has:id=>!!CIR[id],dbg:()=>R&&{x:R.x,y:R.y,a:R.a,vl:R.vl,vr:R.vr,d:R.dist}};
})();
