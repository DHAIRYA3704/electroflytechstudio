/* Electrofly Circuit Studio — realistic drawings for parts that have no ready-made element.
   Each part: w, h (px), pins [{name,x,y}], svg() → SVG markup. 9.6 px = 0.1" header pitch. */
(function(){
'use strict';
const P=9.6;
const hdr=(x,y,n,dir='v')=>{let s='';for(let i=0;i<n;i++){const X=dir==='v'?x:x+i*P,Y=dir==='v'?y+i*P:y;s+=`<rect x="${X-3.4}" y="${Y-3.4}" width="6.8" height="6.8" rx=".8" fill="#1b1b1b"/><rect x="${X-1.3}" y="${Y-1.3}" width="2.6" height="2.6" fill="#d9b44a"/>`}return s};
const holeRing=(x,y)=>`<circle cx="${x}" cy="${y}" r="3.1" fill="#e8c35a" stroke="#a8862e" stroke-width=".6"/><circle cx="${x}" cy="${y}" r="1.3" fill="#2a2a2a"/>`;
const screwT=(x,y,n,w=13,dir='v')=>{let s='';for(let i=0;i<n;i++){const X=dir==='v'?x:x+i*w,Y=dir==='v'?y+i*w:y;s+=`<rect x="${X-6.5}" y="${Y-6.5}" width="13" height="13" rx="1.5" fill="#1f6fd1" stroke="#16509a" stroke-width=".8"/><circle cx="${X}" cy="${Y}" r="4.3" fill="#c7ccd3" stroke="#7d848e" stroke-width=".7"/><path d="M${X-3} ${Y}h6M${X} ${Y-3}v6" stroke="#5d636c" stroke-width="1.1"/>`}return s};
const txt=(x,y,t,sz=5.5,fill='#fff',anc='middle',w='600')=>`<text x="${x}" y="${y}" font-size="${sz}" fill="${fill}" font-family="Arial,Helvetica,sans-serif" font-weight="${w}" text-anchor="${anc}">${t}</text>`;
const pcb=(w,h,c1,c2,id)=>`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect x=".5" y=".5" width="${w-1}" height="${h-1}" rx="4" fill="url(#${id})" stroke="#0004"/>`;
const smd=(x,y,w=5,h=2.6,c='#2b2b2b')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/><rect x="${x-1}" y="${y}" width="1.2" height="${h}" fill="#cfd3d8"/><rect x="${x+w-.2}" y="${y}" width="1.2" height="${h}" fill="#cfd3d8"/>`;
const ledSmd=(x,y,cls,col='#ff3b30')=>`<rect x="${x-3}" y="${y-1.8}" width="6" height="3.6" rx=".6" fill="#f1e9e4"/><rect class="${cls}" x="${x-2}" y="${y-1.2}" width="4" height="2.4" rx=".5" fill="#6b2a25" data-on="${col}"/>`;
const mount=(x,y)=>`<circle cx="${x}" cy="${y}" r="3.4" fill="#f3f3f3" stroke="#b9b9b9" stroke-width=".8"/>`;

const PARTS={};

/* ---------- 1-channel 5 V relay module ---------- */
PARTS.relay={w:132,h:74,pins:[{name:'IN',x:8,y:23},{name:'VCC',x:8,y:32.6},{name:'GND',x:8,y:42.2},{name:'NO',x:122,y:16},{name:'COM',x:122,y:37},{name:'NC',x:122,y:58}],
 svg(){const w=132,h=74;return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">${pcb(w,h,'#1e66c8','#174f9d','rlg')}
  ${mount(6,7)}${mount(6,67)}${mount(104,7)}${mount(104,67)}
  ${hdr(8,23,3)}${txt(15.5,25,'IN',5,'#fff','start')}${txt(15.5,34.6,'VCC',5,'#fff','start')}${txt(15.5,44.2,'GND',5,'#fff','start')}
  <defs><linearGradient id="rcube" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2d7ff0"/><stop offset="1" stop-color="#1650b8"/></linearGradient></defs>
  <rect x="40" y="10" width="56" height="54" rx="2.5" fill="url(#rcube)" stroke="#0e3b86"/><rect x="40" y="10" width="56" height="6" rx="2" fill="#ffffff22"/>
  ${txt(68,26,'SONGLE',6.2,'#fff')}${txt(68,35,'SRD-05VDC-SL-C',4.3,'#e8f0ff','middle','500')}${txt(68,43,'10A 250VAC',4,'#e8f0ff','middle','400')}${txt(68,49.5,'10A 30VDC',4,'#e8f0ff','middle','400')}
  ${ledSmd(26,58,'ef-led1','#ff3b30')}${txt(26,68,'IN',4,'#dfe9ff')}${smd(22,12)}${smd(22,18,5,2.6,'#3a3a3a')}
  <rect x="28" y="30" width="8" height="10" rx="1" fill="#222"/>${txt(32,47,'Q1',3.5,'#cfe0ff')}
  ${screwT(122,16,1)}${screwT(122,37,1)}${screwT(122,58,1)}<rect x="113" y="7" width="18" height="60" rx="2" fill="none" stroke="#0e3b86" stroke-width=".8"/>
  ${txt(108,18,'NO',4.6,'#fff','end')}${txt(108,39,'COM',4.6,'#fff','end')}${txt(108,60,'NC',4.6,'#fff','end')}
 </svg>`}};

/* ---------- DC hobby motor (130 size) with spinning hub ---------- */
PARTS.motor={w:122,h:66,pins:[{name:'M1',x:8,y:22},{name:'M2',x:8,y:44}],
 svg(){const w=122,h=66;return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg"><defs>
  <linearGradient id="mcan" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9edf1"/><stop offset=".35" stop-color="#b9c0c8"/><stop offset=".7" stop-color="#8d959e"/><stop offset="1" stop-color="#c8cdd3"/></linearGradient>
  <linearGradient id="mcap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3a3a"/><stop offset=".5" stop-color="#151515"/><stop offset="1" stop-color="#333"/></linearGradient></defs>
  <rect x="14" y="8" width="20" height="50" rx="4" fill="url(#mcap)"/>
  <rect x="2" y="18" width="14" height="8" rx="1.2" fill="#d7b65a" stroke="#9c7f2a" stroke-width=".7"/><rect x="2" y="40" width="14" height="8" rx="1.2" fill="#d7b65a" stroke="#9c7f2a" stroke-width=".7"/>
  <circle cx="8" cy="22" r="1.6" fill="#555"/><circle cx="8" cy="44" r="1.6" fill="#555"/>
  <rect x="30" y="5" width="58" height="56" rx="10" fill="url(#mcan)" stroke="#6f767e" stroke-width=".8"/><rect x="30" y="12" width="58" height="5" fill="#ffffff55"/>
  ${txt(59,36,'DC 3–6V',6,'#4b5259')}${txt(10,14,'+',7,'#c62828')}${txt(10,60,'−',8,'#222')}
  <rect x="88" y="27" width="10" height="12" rx="2" fill="#9aa1a8"/><rect x="96" y="31" width="6" height="4" fill="#d9dde1"/>
  <g class="ef-spin" style="transform-origin:108px 33px"><circle cx="108" cy="33" r="13" fill="#f4c20d" stroke="#b68e00" stroke-width="1.2"/><circle cx="108" cy="33" r="4.2" fill="#fff" stroke="#b68e00"/>
   <rect x="106.6" y="20.5" width="2.8" height="9" fill="#b68e00"/><rect x="106.6" y="36.5" width="2.8" height="9" fill="#b68e00"/><rect x="95.5" y="31.6" width="9" height="2.8" fill="#b68e00"/><rect x="111.5" y="31.6" width="9" height="2.8" fill="#b68e00"/></g>
 </svg>`}};

/* ---------- L298N dual H-bridge motor driver ---------- */
PARTS.l298n={w:150,h:150,pins:[{name:'OUT1',x:9,y:52},{name:'OUT2',x:9,y:66},{name:'OUT3',x:141,y:52},{name:'OUT4',x:141,y:66},
  {name:'12V',x:48,y:141},{name:'GND',x:62,y:141},{name:'5V',x:76,y:141},
  {name:'ENA',x:89,y:132},{name:'IN1',x:98.6,y:132},{name:'IN2',x:108.2,y:132},{name:'IN3',x:117.8,y:132},{name:'IN4',x:127.4,y:132},{name:'ENB',x:137,y:132}],
 svg(){const w=150,h=150;let fins='';for(let i=0;i<9;i++)fins+=`<rect x="${44+i*7}" y="8" width="4.4" height="44" rx="1" fill="#2b2b2b"/>`;
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">${pcb(w,h,'#c4242b','#9e1b21','lg298')}
  ${mount(6,6)}${mount(144,6)}${mount(6,144)}${mount(144,144)}
  <rect x="40" y="6" width="70" height="48" rx="2" fill="#1a1a1a"/>${fins}<rect x="52" y="54" width="46" height="16" rx="1.5" fill="#111"/>${txt(75,64.5,'L298N',6,'#cfcfcf')}
  ${screwT(9,52,2,14)}${screwT(141,52,2,14)}${txt(20,54,'OUT1',4.4,'#fff','start')}${txt(20,68,'OUT2',4.4,'#fff','start')}${txt(130,54,'OUT3',4.4,'#fff','end')}${txt(130,68,'OUT4',4.4,'#fff','end')}
  ${screwT(48,141,3,14,'h')}${txt(48,129,'12V',4.6)}${txt(62,129,'GND',4.6)}${txt(76,129,'5V',4.6)}
  ${hdr(89,132,6,'h')}${['ENA','IN1','IN2','IN3','IN4','ENB'].map((n,i)=>txt(89+i*P,122,n,3.6)).join('')}
  <rect x="84.4" y="127.8" width="9.4" height="8.6" rx="1" fill="#111" opacity=".85"/><rect x="132.2" y="127.8" width="9.4" height="8.6" rx="1" fill="#111" opacity=".85"/>
  ${txt(89,146,'jumper',3.2,'#ffd7d7')}${txt(137,146,'jumper',3.2,'#ffd7d7')}
  <rect x="14" y="84" width="26" height="26" rx="13" fill="#1f1f1f"/><rect x="18" y="88" width="18" height="18" rx="9" fill="#333"/>${txt(27,118,'470µF',4.2,'#ffe1e1')}
  <rect x="112" y="84" width="20" height="14" rx="1.5" fill="#202020"/>${txt(122,93,'78M05',3.6,'#bbb')}
  ${ledSmd(40,80,'ef-led1','#ff3b30')}${txt(40,90,'PWR',3.6,'#ffe1e1')}
 </svg>`}};

/* ---------- batteries ---------- */
PARTS.bat9={w:70,h:112,pins:[{name:'+',x:22,y:8},{name:'-',x:48,y:8}],
 svg(){const w=70,h=112;return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="b9" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#101010"/><stop offset=".45" stop-color="#3a3a3a"/><stop offset="1" stop-color="#0d0d0d"/></linearGradient></defs>
  <rect x="6" y="14" width="58" height="96" rx="5" fill="url(#b9)"/><rect x="6" y="14" width="58" height="22" rx="5" fill="#d9b44a"/><rect x="6" y="30" width="58" height="6" fill="#b8932f"/>
  <circle cx="22" cy="10" r="6" fill="#c9ced6" stroke="#80868f"/><circle cx="22" cy="10" r="3" fill="#9aa0a8"/><polygon points="42,4 54,4 56,10 54,16 42,16 40,10" fill="#c9ced6" stroke="#80868f"/>
  ${txt(35,64,'9V',18,'#d9b44a','middle','800')}${txt(35,80,'ALKALINE',6,'#bdbdbd')}${txt(22,28,'+',8,'#7a1010','middle','800')}${txt(48,28,'−',9,'#222','middle','800')}
 </svg>`}};
PARTS.bat4={w:150,h:84,pins:[{name:'+',x:143,y:24},{name:'-',x:143,y:62}],
 svg(){const w=150,h=84;let cells='';for(let i=0;i<4;i++){const y=6+i*18.5;cells+=`<rect x="10" y="${y}" width="112" height="16" rx="8" fill="#e7e7e7"/><rect x="10" y="${y}" width="80" height="16" rx="8" fill="#2e7d32"/><rect x="118" y="${y+5}" width="6" height="6" rx="1" fill="#cfcfcf"/>${txt(50,y+11,'AA 1.5V',6.2,'#fff','middle','700')}`}
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg"><rect x="2" y="2" width="128" height="80" rx="5" fill="#1d1d1d"/>${cells}
  <path d="M128 24 C134 24 136 24 143 24" stroke="#d32f2f" stroke-width="3" fill="none"/><path d="M128 62 C134 62 136 62 143 62" stroke="#212121" stroke-width="3" fill="none"/>
  <circle cx="143" cy="24" r="3" fill="#d32f2f"/><circle cx="143" cy="62" r="3" fill="#333"/>${txt(136,18,'+',7,'#d32f2f')}${txt(136,74,'−',8,'#ddd')}
 </svg>`}};

/* ---------- soil moisture sensor (fork probe + comparator board) ---------- */
PARTS.soil={w:118,h:150,pins:[{name:'VCC',x:44.6,y:8},{name:'GND',x:54.2,y:8},{name:'DO',x:63.8,y:8},{name:'AO',x:73.4,y:8}],
 svg(){const w=118,h=150;return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
  <rect x="26" y="2" width="66" height="44" rx="3" fill="#1f5fbf" stroke="#174a95"/>${hdr(44.6,8,4,'h')}${['VCC','GND','DO','AO'].map((n,i)=>txt(44.6+i*P,18,n,3.8)).join('')}
  <rect x="34" y="24" width="12" height="12" rx="1" fill="#2a63c7" stroke="#cfd8e8" stroke-width=".6"/><circle cx="40" cy="30" r="3.6" fill="#e9eef6"/><path d="M38 30h4" stroke="#555"/>
  <rect x="52" y="24" width="14" height="10" rx="1" fill="#151515"/>${txt(59,31,'LM393',3.2,'#bbb')}${ledSmd(76,26,'ef-led1','#ff3b30')}${ledSmd(76,36,'ef-led2','#22c55e')}
  ${txt(59,43,'Soil Moisture',4.2,'#dfe9ff')}
  <defs><linearGradient id="fork" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c9a227"/><stop offset=".5" stop-color="#f1d97a"/><stop offset="1" stop-color="#b08a1c"/></linearGradient></defs>
  <rect x="30" y="54" width="58" height="22" rx="3" fill="#174a95"/><rect x="36" y="70" width="14" height="76" rx="6" fill="url(#fork)"/><rect x="68" y="70" width="14" height="76" rx="6" fill="url(#fork)"/>
  <rect x="38" y="76" width="10" height="56" rx="4" fill="#0d3d86" opacity=".35"/><rect x="70" y="76" width="10" height="56" rx="4" fill="#0d3d86" opacity=".35"/>
  <path d="M59 46 L59 54" stroke="#222" stroke-width="2.5"/>${txt(59,66,'YL-69',4.4,'#dfe9ff')}
 </svg>`}};

/* ---------- IR obstacle avoidance sensor (FC-51) ---------- */
PARTS.irobs={w:124,h:56,pins:[{name:'OUT',x:8,y:18.4},{name:'GND',x:8,y:28},{name:'VCC',x:8,y:37.6}],
 svg(){const w=124,h=56;return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">${pcb(102,h,'#1e62c4','#174d9c','iog')}
  ${hdr(8,18.4,3)}${txt(15,20.6,'OUT',4.4,'#fff','start')}${txt(15,30.2,'GND',4.4,'#fff','start')}${txt(15,39.8,'VCC',4.4,'#fff','start')}
  <rect x="38" y="16" width="14" height="10" rx="1" fill="#151515"/>${txt(45,23,'LM393',3,'#bbb')}<rect x="38" y="31" width="12" height="12" rx="1" fill="#2a63c7" stroke="#cfd8e8" stroke-width=".6"/><circle cx="44" cy="37" r="3.6" fill="#e9eef6"/>
  ${ledSmd(62,14,'ef-led1','#ff3b30')}${ledSmd(62,42,'ef-led2','#22c55e')}${txt(62,24,'PWR',3.2,'#dfe9ff')}${txt(62,52,'OBS',3.2,'#dfe9ff')}
  <rect x="96" y="10" width="20" height="14" rx="7" fill="#d9e1ea"/><circle cx="118" cy="17" r="6.5" fill="#cfd8e3" stroke="#8c99a8"/><circle cx="118" cy="17" r="4" fill="#f5f7fa" opacity=".9"/>
  <rect x="96" y="32" width="20" height="14" rx="7" fill="#222"/><circle cx="118" cy="39" r="6.5" fill="#111" stroke="#555"/><circle cx="116.5" cy="37.5" r="2" fill="#666"/>
  ${txt(82,20,'TX',3.8,'#dfe9ff')}${txt(82,42,'RX',3.8,'#dfe9ff')}
 </svg>`}};

/* ---------- TTP223 capacitive touch sensor ---------- */
PARTS.touch={w:70,h:66,pins:[{name:'SIG',x:25.4,y:58},{name:'VCC',x:35,y:58},{name:'GND',x:44.6,y:58}],
 svg(){const w=70,h=66;return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">${pcb(w,h,'#d62f36','#ae1f26','tcg')}
  <circle class="ef-pad" cx="35" cy="26" r="17" fill="#e9c46a" stroke="#a8862e" stroke-width="1.2"/><circle cx="35" cy="26" r="11" fill="none" stroke="#c49b33" stroke-width="1"/>${txt(35,29,'TOUCH',5.2,'#7a5a10','middle','800')}
  ${hdr(25.4,58,3,'h')}${txt(25.4,50,'I/O',3.8)}${txt(35,50,'VCC',3.8)}${txt(44.6,50,'GND',3.8)}${ledSmd(60,8,'ef-led1','#ff3b30')}
 </svg>`}};

/* ---------- water level sensor ---------- */
PARTS.water={w:66,h:150,pins:[{name:'S',x:23.4,y:142},{name:'+',x:33,y:142},{name:'-',x:42.6,y:142}],
 svg(){const w=66,h=150;let tr='';for(let i=0;i<10;i++){tr+=`<rect x="${10+i*4.8}" y="6" width="2.4" height="${i%2?96:104}" fill="#e8c35a"/>`}
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">${pcb(w,h,'#d62f36','#ae1f26','wlg')}${tr}
  <rect class="ef-water" x="4" y="110" width="58" height="0" fill="#3aa0ff" opacity=".45"/>
  ${ledSmd(14,122,'ef-led1','#ff3b30')}<rect x="38" y="116" width="12" height="9" rx="1" fill="#111"/>${hdr(23.4,142,3,'h')}${txt(23.4,134,'S',4.2)}${txt(33,134,'+',5)}${txt(42.6,134,'−',5)}
 </svg>`}};

/* ---------- KY-018 style sound module? use wokwi. LM35 temperature (TO-92) ---------- */
PARTS.lm35={w:40,h:70,pins:[{name:'VCC',x:10.4,y:64},{name:'OUT',x:20,y:64},{name:'GND',x:29.6,y:64}],
 svg(){const w=40,h=70;return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
  <path d="M6 30 L6 10 Q20 -2 34 10 L34 30 Z" fill="#1b1b1b"/><rect x="6" y="22" width="28" height="12" fill="#262626"/>${txt(20,22,'LM35',6,'#c9c9c9')}
  <rect x="9.4" y="34" width="2" height="30" fill="#b8bdc4"/><rect x="19" y="34" width="2" height="30" fill="#b8bdc4"/><rect x="28.6" y="34" width="2" height="30" fill="#b8bdc4"/>
 </svg>`}};

/* ---------- Raspberry Pi Pico ---------- */
const PICO_TOP=['GP0','GP1','GND.1','GP2','GP3','GP4','GP5','GND.2','GP6','GP7','GP8','GP9','GND.3','GP10','GP11','GP12','GP13','GND.4','GP14','GP15'];
const PICO_BOT=['VBUS','VSYS','GND.5','3V3_EN','3V3','ADC_VREF','GP28','AGND','GP27','GP26','RUN','GP22','GND.6','GP21','GP20','GP19','GP18','GND.7','GP17','GP16'];
PARTS.pico={w:214,h:92,pins:[...PICO_TOP.map((n,i)=>({name:n,x:16+i*P*2/2*1+i*0,y:7})).map((p,i)=>({name:p.name,x:16+i*P,y:7})),...PICO_BOT.map((n,i)=>({name:n,x:16+i*P,y:85}))],
 svg(){const w=214,h=92;let pads='';PARTS.pico.pins.forEach(p=>{pads+=`<path d="M${p.x-3.6} ${p.y<40?0:h} v${p.y<40?9:-9} a3.6 3.6 0 0 0 7.2 0 v${p.y<40?-9:9}z" fill="#e9c35a"/><circle cx="${p.x}" cy="${p.y}" r="1.6" fill="#1a1a1a"/>`;const l=p.name.replace(/\.\d$/,'').replace('3V3_EN','EN').replace('ADC_VREF','VREF');pads+=txt(p.x,p.y<40?17:h-12,l,3.1,'#ffffff','middle','500')});
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="picog" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f8a3b"/><stop offset="1" stop-color="#16692c"/></linearGradient></defs>
  <rect x="0" y="0" width="${w}" height="${h}" rx="4" fill="url(#picog)"/>${pads}
  <rect x="-6" y="34" width="22" height="24" rx="2" fill="#c5cad1" stroke="#8a9099"/><rect x="-2" y="39" width="12" height="14" rx="1" fill="#9aa1aa"/>
  <rect x="88" y="28" width="38" height="38" rx="2" fill="#151515"/>${txt(107,44,'RP2040',5.2,'#d9d9d9')}${txt(107,51,'Raspberry Pi',3.4,'#9a9a9a','middle','400')}
  <rect x="140" y="34" width="22" height="22" rx="1.5" fill="#1b1b1b"/><rect x="32" y="56" width="14" height="12" rx="1.5" fill="#f3f3f3" stroke="#bbb"/>${txt(39,74,'BOOTSEL',3,'#e8ffe9')}
  <rect class="ef-led1" x="30" y="30" width="7" height="4" rx="1" fill="#5d6b5f" data-on="#3dff6a"/>${txt(33.5,28,'LED',3,'#e8ffe9')}
  ${txt(186,50,'Pico',9,'#e8ffe9','middle','800')}<circle cx="198" cy="20" r="3" fill="#145c26"/><circle cx="198" cy="72" r="3" fill="#145c26"/>
 </svg>`}};

window.EFPARTS=PARTS;
})();
