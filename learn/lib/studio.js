/* Electrofly Circuit Studio — build your own Arduino circuits, write code and simulate them. */
(function(){
'use strict';
const $=s=>document.querySelector(s),EFL=window.EFL||{},ARD=window.EFARDU;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const P=9.6; // 0.1" pitch in px

/* ================= BREADBOARD (custom part) ================= */
const BB={cols:30,rows:'abcdefghij'};
function bbGeom(){
  const x=c=>16+(c-1)*P;const y={};let yy=14;
  y.tn=yy;y.tp=yy+P;yy+=P*3.2;
  'abcde'.split('').forEach((r,i)=>y[r]=yy+i*P);yy=y.e+P*2;
  'fghij'.split('').forEach((r,i)=>y[r]=yy+i*P);yy=y.j+P*2.2;
  y.bn=yy;y.bp=yy+P;
  const w=x(30)+16,h=y.bp+14;const pins=[];
  for(let c=1;c<=30;c++){for(const r of BB.rows)pins.push({name:r+c,x:x(c),y:y[r]});
    if((c-1)%6!==5)for(const r of['tn','tp','bn','bp'])pins.push({name:r+c,x:x(c),y:y[r]})}
  return{w,h,x,y,pins}}
const BBG=bbGeom();
function bbSVG(){const g=BBG;let s=`<svg width="${g.w}" height="${g.h}" viewBox="0 0 ${g.w} ${g.h}" xmlns="http://www.w3.org/2000/svg">`;
  s+=`<rect x="0" y="0" width="${g.w}" height="${g.h}" rx="6" fill="#f2f0ea" stroke="#d6d2c6"/>`;
  s+=`<rect x="4" y="${g.y.e+P*.55}" width="${g.w-8}" height="${P*.9}" fill="#e4e0d4"/>`;
  const rail=(yn,yp)=>`<line x1="10" x2="${g.w-10}" y1="${yn-P*.62}" y2="${yn-P*.62}" stroke="#2f6fd6" stroke-width="1.2"/><line x1="10" x2="${g.w-10}" y1="${yp+P*.62}" y2="${yp+P*.62}" stroke="#d93a2b" stroke-width="1.2"/>`;
  s+=rail(g.y.tn,g.y.tp)+rail(g.y.bn,g.y.bp);
  s+=`<text x="7" y="${g.y.tn+2.5}" font-size="7" fill="#2f6fd6" font-family="Arial" text-anchor="middle">−</text><text x="7" y="${g.y.tp+2.5}" font-size="7" fill="#d93a2b" font-family="Arial" text-anchor="middle">+</text><text x="7" y="${g.y.bn+2.5}" font-size="7" fill="#2f6fd6" font-family="Arial" text-anchor="middle">−</text><text x="7" y="${g.y.bp+2.5}" font-size="7" fill="#d93a2b" font-family="Arial" text-anchor="middle">+</text>`;
  for(const p of g.pins)s+=`<rect x="${p.x-1.8}" y="${p.y-1.8}" width="3.6" height="3.6" rx=".6" fill="#3b3a36"/>`;
  for(let c=1;c<=30;c++)if(c===1||c%5===0){s+=`<text x="${g.x(c)}" y="${g.y.a-P*.75}" font-size="5.2" fill="#8d8a80" font-family="Arial" text-anchor="middle">${c}</text><text x="${g.x(c)}" y="${g.y.j+P*.95}" font-size="5.2" fill="#8d8a80" font-family="Arial" text-anchor="middle">${c}</text>`}
  for(const r of BB.rows)s+=`<text x="7.5" y="${g.y[r]+1.9}" font-size="5.2" fill="#8d8a80" font-family="Arial" text-anchor="middle">${r}</text><text x="${g.w-7.5}" y="${g.y[r]+1.9}" font-size="5.2" fill="#8d8a80" font-family="Arial" text-anchor="middle">${r}</text>`;
  return s+'</svg>'}
function bbNet(name){const m=name.match(/^(t[np]|b[np]|[a-j])(\d+)$/);if(!m)return name;const r=m[1],c=m[2];if(r.length===2)return'rail-'+r;return('abcde'.includes(r)?'top':'bot')+c}

/* ================= PART CATALOG ================= */
const CAT=[
 {k:'uno',n:'Arduino Uno R3',g:'Boards',el:'wokwi-arduino-uno',pre:'Arduino',board:'uno',d:'The classic 5 V microcontroller board (ATmega328P). Digital 0–13, analog A0–A5, PWM ~3 5 6 9 10 11.'},
 {k:'nano',n:'Arduino Nano',g:'Boards',el:'wokwi-arduino-nano',pre:'Nano',board:'nano',d:'Small 5 V board, same chip as the Uno. Digital D0–D13, analog A0–A7 (A6/A7 analog only).'},
 {k:'mega',n:'Arduino Mega 2560',g:'Boards',el:'wokwi-arduino-mega',pre:'Mega',board:'mega',d:'Big 5 V board with 54 digital pins, 16 analog inputs (A0–A15) and 15 PWM pins.'},
 {k:'esp32',n:'ESP32 DevKit V1',g:'Boards',el:'wokwi-esp32-devkit-v1',pre:'ESP32',board:'esp32',d:'3.3 V Wi-Fi + Bluetooth board. GPIO numbers (D2 = GPIO 2). Analog 0–4095. GPIO 34–39 are input only.'},
 {k:'pico',n:'Raspberry Pi Pico',g:'Boards',el:'svg',svg:'pico',pre:'Pico',board:'pico',d:'3.3 V RP2040 board (Arduino core). GP0–GP28, analog on GP26–GP28, LED on GP25.'},
 {k:'bb',n:'Breadboard',g:'Boards',el:'bb',pre:'Breadboard',d:'Half-size breadboard. Parts dropped on it connect through its strips.'},
 {k:'led',n:'LED',g:'Output',el:'wokwi-led',a:{color:'red'},pre:'LED',opt:{color:['red','green','yellow','blue','white','orange']},d:'Lights up when current flows from A (+, long leg) to C (−). Needs a resistor.'},
 {k:'rgb',n:'RGB LED',g:'Output',el:'wokwi-rgb-led',pre:'RGB',d:'Three LEDs in one: R, G, B and a common pin (COM).'},
 {k:'bar',n:'LED bar graph',g:'Output',el:'wokwi-led-bar-graph',a:{color:'lime'},pre:'Bar',d:'10 LEDs in one package. A = anodes, C = cathodes.'},
 {k:'buz',n:'Piezo buzzer',g:'Output',el:'wokwi-buzzer',pre:'Buzzer',d:'Plays sounds made with tone(). Pin 1 = −, pin 2 = +.'},
 {k:'servo',n:'Micro servo',g:'Output',el:'wokwi-servo',pre:'Servo',d:'Turns to an angle from 0° to 180°. Use the Servo library.'},
 {k:'ring',n:'NeoPixel ring',g:'Output',el:'wokwi-led-ring',a:{pixels:'12'},pre:'Ring',opt:{pixels:['8','12','16','24']},d:'Addressable RGB LEDs. Use Adafruit_NeoPixel.'},
 {k:'lcd',n:'LCD 16×2 (I2C)',g:'Displays',el:'wokwi-lcd1602',a:{pins:'i2c'},pre:'LCD',d:'Character display. SDA → A4, SCL → A5. Use LiquidCrystal_I2C.'},
 {k:'res',n:'Resistor',g:'Basic',el:'wokwi-resistor',a:{value:'220'},pre:'R',opt:{value:['100','220','330','1000','4700','10000']},d:'Limits current. Use 220 Ω for LEDs and 10 kΩ for button pull-downs.'},
 {k:'btn',n:'Pushbutton',g:'Input',el:'wokwi-pushbutton',a:{color:'red'},pre:'Button',opt:{color:['red','green','blue','yellow','black']},d:'Connects 1 ↔ 2 while pressed. Click it during the simulation.'},
 {k:'sw',n:'Slide switch',g:'Input',el:'wokwi-slide-switch',pre:'Switch',d:'The middle pin (2) connects to pin 1 or pin 3.'},
 {k:'pot',n:'Potentiometer',g:'Input',el:'wokwi-potentiometer',pre:'Pot',d:'Turn the knob during the simulation. SIG gives 0–5 V.'},
 {k:'joy',n:'Joystick',g:'Input',el:'wokwi-analog-joystick',pre:'Joystick',d:'Two potentiometers (VERT, HORZ) and a push switch (SEL).'},
 {k:'hc',n:'Ultrasonic HC-SR04',g:'Sensors',el:'wokwi-hc-sr04',pre:'Ultrasonic',d:'Measures distance with sound. Use pulseIn() on ECHO.'},
 {k:'ldr',n:'Light sensor (LDR)',g:'Sensors',el:'wokwi-photoresistor-sensor',pre:'LDR',d:'AO gives a voltage that rises in the dark; DO is a digital output.'},
 {k:'dht',n:'DHT22 temperature',g:'Sensors',el:'wokwi-dht22',pre:'DHT',d:'Temperature & humidity. Use the DHT library on the SDA pin.'},
 {k:'pir',n:'PIR motion sensor',g:'Sensors',el:'wokwi-pir-motion-sensor',pre:'PIR',d:'OUT goes HIGH when motion is detected.'},
 {k:'ntc',n:'NTC temperature',g:'Sensors',el:'wokwi-ntc-temperature-sensor',pre:'NTC',d:'Analog temperature sensor module on OUT.'},
 {k:'seg7',n:'7-segment display',g:'Displays',el:'wokwi-7segment',a:{color:'red',common:'cathode'},pre:'Seg',opt:{color:['red','green','blue','yellow','white'],common:['cathode','anode']},d:'Seven LED segments A–G plus DP. Common cathode: COM to GND. Use a 220 Ω resistor per segment.'},
 {k:'oled',n:'OLED 128×64 (I2C)',g:'Displays',el:'wokwi-ssd1306',pre:'OLED',d:'SSD1306 graphic display. DATA = SDA, CLK = SCL. Use Adafruit_SSD1306 with address 0x3C.'},
 {k:'lcd4',n:'LCD 20×4 (I2C)',g:'Displays',el:'wokwi-lcd2004',a:{pins:'i2c'},pre:'LCD',d:'Four-line character display on I2C. Use LiquidCrystal_I2C lcd(0x27, 20, 4).'},
 {k:'matrix',n:'NeoPixel matrix 8×8',g:'Displays',el:'wokwi-neopixel-matrix',a:{rows:'8',cols:'8'},pre:'Matrix',d:'64 addressable RGB LEDs (row by row). Use Adafruit_NeoPixel with 64 pixels.'},
 {k:'pixel',n:'Single NeoPixel',g:'Output',el:'wokwi-neopixel',pre:'Pixel',d:'One WS2812 RGB LED. DIN = data, VDD = 5 V, VSS = GND.'},
 {k:'relay',n:'Relay module (5 V)',g:'Output',el:'svg',svg:'relay',pre:'Relay',d:'IN HIGH switches COM to NO (and disconnects NC). Use it to switch a lamp, pump or motor.'},
 {k:'motor',n:'DC motor',g:'Motors',el:'svg',svg:'motor',pre:'Motor',d:'Spins when M1 and M2 have different voltages; reverse them to change direction. Drive it through a motor driver or relay.'},
 {k:'l298n',n:'L298N motor driver',g:'Motors',el:'svg',svg:'l298n',pre:'Driver',d:'Drives two DC motors. IN1/IN2 set motor A direction, ENA (PWM) sets speed. 12V = motor battery, GND shared with the board.'},
 {k:'stepper',n:'Stepper motor',g:'Motors',el:'wokwi-stepper-motor',a:{size:'17'},pre:'Stepper',d:'Moves in exact steps. Use the Stepper library with the four coil pins.'},
 {k:'bat9',n:'9 V battery',g:'Power',el:'svg',svg:'bat9',pre:'Battery',d:'9 V supply for motors and the L298N. + is the positive terminal.'},
 {k:'bat4',n:'4 × AA battery pack',g:'Power',el:'svg',svg:'bat4',pre:'Battery',d:'6 V supply for motors.'},
 {k:'keypad',n:'Keypad 4×4',g:'Input',el:'wokwi-membrane-keypad',pre:'Keypad',d:'16 keys on 8 wires (R1–R4, C1–C4). Use the Keypad library. Click keys during the simulation.'},
 {k:'enc',n:'Rotary encoder KY-040',g:'Input',el:'wokwi-ky-040',pre:'Encoder',d:'Turns in clicks: read CLK and DT; SW is a push button (LOW when pressed).'},
 {k:'spot',n:'Slide potentiometer',g:'Input',el:'wokwi-slide-potentiometer',a:{travelLength:'30'},pre:'Slider',d:'Slide it during the simulation. SIG gives 0 V … supply.'},
 {k:'tilt',n:'Tilt switch',g:'Input',el:'wokwi-tilt-switch',pre:'Tilt',d:'OUT goes HIGH when the module is tilted.'},
 {k:'touch',n:'Touch sensor TTP223',g:'Input',el:'svg',svg:'touch',pre:'Touch',d:'I/O goes HIGH while the pad is touched. Click the pad during the simulation.'},
 {k:'irremote',n:'IR remote',g:'Input',el:'wokwi-ir-remote',pre:'Remote',d:'Press its buttons during the simulation; an IR receiver in the circuit picks them up (NEC codes).'},
 {k:'irrecv',n:'IR receiver',g:'Sensors',el:'wokwi-ir-receiver',pre:'IRrecv',d:'Receives remote control codes on DAT. Use IRremote: IrReceiver.begin(pin).'},
 {k:'flame',n:'Flame sensor',g:'Sensors',el:'wokwi-flame-sensor',pre:'Flame',d:'AOUT drops and DOUT goes LOW when a flame is seen.'},
 {k:'gas',n:'Gas sensor MQ-2',g:'Sensors',el:'wokwi-gas-sensor',pre:'Gas',d:'AOUT rises with smoke / LPG; DOUT goes LOW above the threshold.'},
 {k:'sound',n:'Sound sensor',g:'Sensors',el:'wokwi-small-sound-sensor',pre:'Sound',d:'AOUT follows loudness; DOUT goes HIGH on a loud sound (clap).'},
 {k:'heart',n:'Heart-beat sensor',g:'Sensors',el:'wokwi-heart-beat-sensor',pre:'Pulse',d:'OUT gives an analog pulse wave at the heart rate you set.'},
 {k:'soil',n:'Soil moisture sensor',g:'Sensors',el:'svg',svg:'soil',pre:'Soil',d:'AO is high in dry soil and low in wet soil; DO goes LOW when wet.'},
 {k:'water',n:'Water level sensor',g:'Sensors',el:'svg',svg:'water',pre:'Water',d:'S gives a higher voltage as the water rises.'},
 {k:'irobs',n:'IR obstacle sensor',g:'Sensors',el:'svg',svg:'irobs',pre:'IRobs',d:'OUT goes LOW when something is in front of it (line followers and obstacle robots).'},
 {k:'lm35',n:'LM35 temperature',g:'Sensors',el:'svg',svg:'lm35',pre:'LM35',d:'Analog temperature sensor: 10 mV per °C on OUT.'},
 {k:'mpu',n:'MPU6050 gyro + accel',g:'Sensors',el:'wokwi-mpu6050',pre:'MPU',d:'Tilt / motion sensor on I2C (SDA, SCL). Use the MPU6050_light library.'},
 {k:'hx711',n:'HX711 load cell',g:'Sensors',el:'wokwi-hx711',a:{type:'5kg'},pre:'Scale',d:'Weighing scale amplifier. DT and SCK to any digital pins; use the HX711 library.'}];
const CK=Object.fromEntries(CAT.map(c=>[c.k,c]));
const PARTSVG=window.EFPARTS||{};
/* ---------- boards: pin name → GPIO number, power pins ---------- */
const BRDS={
 uno:{pin:n=>{if(/^\d+$/.test(n))return+n;const m=n.match(/^A(\d)(\.\d)?$/);return m?14+(+m[1]):-1},pw:{'5V':5,'3.3V':3.3,'VIN':5,'IOREF':5}},
 nano:{pin:n=>{const b=n.replace(/\.\d$/,'');if(/^\d+$/.test(b))return+b;const m=b.match(/^A(\d)$/);return m?14+(+m[1]):-1},pw:{'5V':5,'5V.2':5,'3.3V':3.3,'VIN':5}},
 mega:{pin:n=>{if(/^\d+$/.test(n))return+n;if(n==='SDA')return 20;if(n==='SCL')return 21;const m=n.match(/^A(\d+)$/);return m?54+(+m[1]):-1},pw:{'5V':5,'5V.1':5,'5V.2':5,'3.3V':3.3,'VIN':5,'IOREF':5}},
 esp32:{pin:n=>{const m=n.match(/^D(\d+)$/);if(m)return+m[1];const o={TX0:1,RX0:3,TX2:17,RX2:16,VP:36,VN:39}[n];return o==null?-1:o},pw:{'3V3':3.3,'VIN':5}},
 pico:{pin:n=>{const m=n.match(/^GP(\d+)$/);return m?+m[1]:-1},pw:{'3V3':3.3,'VBUS':5,'VSYS':5,'ADC_VREF':3.3}}};
const isBoard=t=>!!(CK[t]&&CK[t].board);
const boardPart=()=>proj&&proj.parts.find(p=>isBoard(p.type));
const boardId=()=>{const b=boardPart();return b?CK[b.type].board:'uno'};
const BINFO=()=>(ARD&&ARD.BOARDS&&ARD.BOARDS[boardId()])||{n:20,vref:5,sda:18,scl:19,led:13,name:'Arduino UNO'};
const IRCODES={power:162,menu:226,test:34,plus:2,back:194,prev:224,play:168,next:144,'0':104,minus:152,c:176,'1':48,'2':24,'3':122,'4':16,'5':56,'6':90,'7':66,'8':74,'9':82};
const PIN_LABEL={A:'Anode (+)',C:'Cathode (−)',COM:'Common',SIG:'Signal',VCC:'VCC (+5 V)',GND:'Ground','V+':'Power +',PWM:'Signal (PWM)',TRIG:'Trigger',ECHO:'Echo',SDA:'SDA',SCL:'SCL',DIN:'Data in',DOUT:'Data out',AO:'Analog out',DO:'Digital out',OUT:'Output',VERT:'Vertical',HORZ:'Horizontal',SEL:'Select (press)'};
function pinLabel(part,pin){
  if(isBoard(part.type)&&part.type!=='uno'){const bid=CK[part.type].board;const g=BRDS[bid].pin(pin);if(g>=0)return(bid==='esp32'?'GPIO '+g:bid==='pico'?'GP'+g+' (GPIO '+g+')':/^A/.test(pin)?'Analog pin '+pin:'Digital pin '+pin.replace(/\.\d$/,''))+(bid==='pico'&&g>=26?' / ADC':'');if(/^GND|^AGND/.test(pin))return'GND';return pin}
  if(part.type==='uno'){if(/^\d+$/.test(pin))return'Digital pin '+pin+([3,5,6,9,10,11].includes(+pin)?' (~PWM)':'');if(/^A\d/.test(pin))return'Analog pin '+pin.split('.')[0]+(pin.startsWith('A4')?' / SDA':pin.startsWith('A5')?' / SCL':'');if(pin.startsWith('GND'))return'GND';return pin}
  if(part.type==='bb'){const m=pin.match(/^(t[np]|b[np]|[a-j])(\d+)$/);if(!m)return pin;if(m[1].length===2)return(m[1][1]==='p'?'+ rail':'− rail')+', hole '+m[2];return'Row '+m[1]+', column '+m[2]}
  if(part.type==='res')return'Terminal '+pin;if(part.type==='btn')return'Terminal '+pin[0];
  return PIN_LABEL[pin]||PIN_LABEL[pin.replace(/\d+$/,'')]||pin}

/* ================= STATE ================= */
let proj=null,els={},sel=null,selWire=null,wiring=null,view={x:40,y:30,z:1},mode='edit',hover=null;
let undoStack=[],redoStack=[];let saveT=0;
const LS={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v);return true}catch(e){return false}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
const uid=()=>Math.random().toString(36).slice(2,9);
const DEFAULT_CODE=`// Electrofly Circuit Studio
// Write your Arduino code here, then press Start Simulation.

void setup() {
  pinMode(13, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  digitalWrite(13, HIGH);
  delay(500);
  digitalWrite(13, LOW);
  delay(500);
}
`;
function newProject(name,board){board=board||'uno';const c=CK[board]||CK.uno;const code=board==='uno'?DEFAULT_CODE:DEFAULT_CODE.replace(/pinMode\(13, OUTPUT\)/,'pinMode(LED_BUILTIN, OUTPUT)').replace(/digitalWrite\(13,/g,'digitalWrite(LED_BUILTIN,').replace('Serial.begin(9600)',board==='esp32'?'Serial.begin(115200)':'Serial.begin(9600)');
  return{id:uid(),name:name||'My circuit',parts:[{id:board+'1',type:board,name:c.pre+'1',x:60,y:220,r:0,a:{}}],wires:[],code,updated:Date.now()}}
const fmtDate=t=>{const d=new Date(t),z=n=>String(n).padStart(2,'0');return`${z(d.getDate())}/${z(d.getMonth()+1)}/${d.getFullYear()}`};
function listProjects(){try{return JSON.parse(LS.get('efs_list')||'[]')}catch(e){return[]}}
function saveNow(){if(!proj)return;proj.updated=Date.now();LS.set('efs_p_'+proj.id,JSON.stringify(proj));const l=listProjects().filter(x=>x.id!==proj.id);l.unshift({id:proj.id,name:proj.name,updated:proj.updated,parts:proj.parts.length});LS.set('efs_list',JSON.stringify(l.slice(0,60)));LS.set('efs_cur',proj.id)}
function saveSoon(){clearTimeout(saveT);saveT=setTimeout(saveNow,500)}
function snapshot(){undoStack.push(JSON.stringify({parts:proj.parts,wires:proj.wires}));if(undoStack.length>80)undoStack.shift();redoStack=[]}
function undo(){if(!undoStack.length||mode!=='edit')return;redoStack.push(JSON.stringify({parts:proj.parts,wires:proj.wires}));const s=JSON.parse(undoStack.pop());proj.parts=s.parts;proj.wires=s.wires;sel=null;selWire=null;renderAll();saveSoon()}
function redo(){if(!redoStack.length||mode!=='edit')return;undoStack.push(JSON.stringify({parts:proj.parts,wires:proj.wires}));const s=JSON.parse(redoStack.pop());proj.parts=s.parts;proj.wires=s.wires;sel=null;selWire=null;renderAll();saveSoon()}

/* ================= RENDERING ================= */
const world=()=>$('#stWorld');
function makeEl(part){
  const c=CK[part.type];let e;
  if(c.el==='bb'){e=document.createElement('div');e.className='st-bb';e.innerHTML=bbSVG();e.pinInfo=BBG.pins;e._w=BBG.w;e._h=BBG.h}
  else if(c.el==='svg'){const d=PARTSVG[c.svg];e=document.createElement('div');e.className='st-cs st-cs-'+c.svg;e.innerHTML=d.svg();e.pinInfo=d.pins;e._w=d.w;e._h=d.h;e.style.width=d.w+'px';e.style.height=d.h+'px'}
  else{e=document.createElement(c.el);for(const[k,v]of Object.entries({...(c.a||{}),...(part.a||{})}))e.setAttribute(k,v)}
  e.classList.add('st-part');e.dataset.id=part.id;
  if(part.type==='lcd'){e.characters=new Uint8Array(32).fill(32)}if(part.type==='lcd4'){e.characters=new Uint8Array(80).fill(32)}
  return e}
function place(part){const e=els[part.id];if(!e)return;e.style.left=part.x+'px';e.style.top=part.y+'px';e.style.transform=part.r?`rotate(${part.r}deg)`:'';e.classList.toggle('sel',sel===part.id)}
function size(part){const e=els[part.id];if(!e)return[0,0];if(e._w)return[e._w,e._h];const w=e.offsetWidth,h=e.offsetHeight;if(w&&h&&e.isConnected){e._sw=w;e._sh=h}return[e._sw||w,e._sh||h]}
function pinsOf(part){const e=els[part.id];if(!e)return[];const info=e.pinInfo||[];const[w,h]=size(part);const cx=part.x+w/2,cy=part.y+h/2,a=(part.r||0)*Math.PI/180,co=Math.cos(a),si=Math.sin(a);
  return info.map(p=>{const dx=part.x+p.x-cx,dy=part.y+p.y-cy;return{name:p.name,x:cx+dx*co-dy*si,y:cy+dx*si+dy*co}})}
let pinCache=null;function allPins(){if(pinCache)return pinCache;pinCache=[];for(const part of proj.parts)for(const p of pinsOf(part))pinCache.push({part,pin:p.name,x:p.x,y:p.y});return pinCache}
function pinPos(ref){const[id,name]=ref.split(':');const part=proj.parts.find(p=>p.id===id);if(!part)return null;const p=pinsOf(part).find(q=>q.name===name);return p?[p.x,p.y]:null}
function renderAll(){
  const w=world();if(!w)return;
  // remove deleted
  for(const id of Object.keys(els))if(!proj.parts.find(p=>p.id===id)){els[id].remove();delete els[id]}
  for(const part of proj.parts){if(!els[part.id]){const e=makeEl(part);els[part.id]=e;w.insertBefore(e,$('#stWires'))}
    const e=els[part.id];const c=CK[part.type];
    for(const[k,v]of Object.entries(part.a||{}))if(e.getAttribute&&e.getAttribute(k)!==String(v)&&c.el!=='bb'&&c.el!=='svg')e.setAttribute(k,v);
    place(part)}
  // z-order: breadboards at the bottom
  for(const part of proj.parts)if(part.type==='bb')w.insertBefore(els[part.id],w.firstChild);
  pinCache=null;drawWires();inspector();updateTitle()}
const WIRE_COLORS=['#2bb24c','#e53935','#212121','#1e88e5','#fdd835','#fb8c00','#8e24aa','#ffffff','#795548','#00acc1'];
const UNO_BOTTOM=/^(IOREF|RESET|3\.3V|5V|GND\.2|GND\.3|VIN|A[0-5])$/;
function dirOf(ref,pt){const[id,pin]=ref.split(':');const part=proj.parts.find(p=>p.id===id);if(!part)return[0,1];
  if(part.type==='uno'&&!(part.r%360))return UNO_BOTTOM.test(pin)?[0,1]:[0,-1];
  if(part.type==='bb'&&!(part.r%180)){const up=/^(t[np]|[a-e])\d/.test(pin);return[0,(up?-1:1)*(part.r?-1:1)]}
  const[w,h]=size(part);const cx=part.x+w/2,cy=part.y+h/2;const dx=pt[0]-cx,dy=pt[1]-cy;
  if(part.type==='res'||part.type==='btn')return Math.abs(dx)>Math.abs(dy)?[Math.sign(dx)||1,0]:[0,Math.sign(dy)||1];
  return Math.abs(dy)*1.15>=Math.abs(dx)?[0,Math.sign(dy)||1]:[Math.sign(dx)||1,0]}
function routeWire(w,a,b,idx){
  if(w.pts&&w.pts.length)return'M'+[a,...w.pts,b].map(p=>p[0]+' '+p[1]).join(' L');
  let A=a,B=b,ra=w.a,rb=w.b;const uno=proj.parts.find(p=>p.type==='uno');
  const isBot=r=>{const[id,pin]=r.split(':');return uno&&id===uno.id&&!(uno.r%360)&&UNO_BOTTOM.test(pin)};
  if(isBot(rb)&&!isBot(ra)){[A,B]=[B,A];[ra,rb]=[rb,ra]}
  let pre='';
  if(uno&&isBot(ra)&&B[1]<uno.y+40){const[uw,uh]=size(uno);const off=(idx%6)*6;const yb=uno.y+uh+14+off;const right=B[0]>uno.x+uw/2;const xe=right?uno.x+uw+16+off:uno.x-16-off;
    pre=`M${A[0]} ${A[1]} L${A[0]} ${yb} L${xe} ${yb}`;const db=dirOf(rb,B);const k=Math.max(30,Math.min(90,Math.abs(B[1]-yb)*.35));
    return pre+` C${xe} ${yb-k} ${B[0]+db[0]*k} ${B[1]+db[1]*k} ${B[0]} ${B[1]}`}
  const da=dirOf(ra,A),db=dirOf(rb,B);const dist=Math.hypot(B[0]-A[0],B[1]-A[1]);const k=Math.max(16,Math.min(90,dist*.38));
  return`M${A[0]} ${A[1]} C${A[0]+da[0]*k} ${A[1]+da[1]*k} ${B[0]+db[0]*k} ${B[1]+db[1]*k} ${B[0]} ${B[1]}`}
function drawWires(){
  const svg=$('#stWires');if(!svg)return;let s='';let botIdx=0;
  for(const w of proj.wires){const a=pinPos(w.a),b=pinPos(w.b);if(!a||!b)continue;const d=routeWire(w,a,b,botIdx++);const isSel=selWire===w.id;
    s+=`<g class="st-w${isSel?' sel':''}" data-w="${w.id}"><path d="${d}" class="st-whit"/><path d="${d}" stroke="#00000055" stroke-width="5.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" stroke="${w.color}" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    s+=`<rect x="${a[0]-2.6}" y="${a[1]-2.6}" width="5.2" height="5.2" fill="${w.color}" stroke="#0005" stroke-width=".8"/><rect x="${b[0]-2.6}" y="${b[1]-2.6}" width="5.2" height="5.2" fill="${w.color}" stroke="#0005" stroke-width=".8"/>`;
    if(isSel&&mode==='edit')(w.pts||[]).forEach((p,i)=>s+=`<circle cx="${p[0]}" cy="${p[1]}" r="4.5" class="st-bend" data-w="${w.id}" data-bi="${i}"/>`);
    s+='</g>'}
  if(wiring){const a=pinPos(wiring.a);if(a){const pts=[a,...wiring.pts,wiring.cur];s+=`<path d="M${pts.map(p=>p[0]+' '+p[1]).join(' L')}" stroke="${wiring.color}" stroke-width="3.4" fill="none" stroke-dasharray="6 4" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>`}}
  if(hover&&mode==='edit')s+=`<circle cx="${hover.x}" cy="${hover.y}" r="5.2" fill="#22c55e44" stroke="#16a34a" stroke-width="1.6"/>`;
  svg.innerHTML=s}
function applyView(){const w=world();if(w)w.style.transform=`translate(${view.x}px,${view.y}px) scale(${view.z})`;const z=$('#stZoom');if(z)z.textContent=Math.round(view.z*100)+'%'}
function fitView(){const c=$('#stCanvas');if(!c||!proj.parts.length)return;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(const p of proj.parts){const[w,h]=size(p);const r=Math.hypot(w,h)/2,cx=p.x+w/2,cy=p.y+h/2;const ex=p.r%180?h/2:w/2,ey=p.r%180?w/2:h/2;x0=Math.min(x0,cx-ex);y0=Math.min(y0,cy-ey);x1=Math.max(x1,cx+ex);y1=Math.max(y1,cy+ey);void r}
  for(const w of proj.wires)for(const pt of w.pts||[]){x0=Math.min(x0,pt[0]);y0=Math.min(y0,pt[1]);x1=Math.max(x1,pt[0]);y1=Math.max(y1,pt[1])}
  const W=c.clientWidth,H=c.clientHeight,pad=50;const z=Math.max(.2,Math.min(1.1,Math.min((W-pad*2)/(x1-x0||1),(H-pad*2-30)/(y1-y0||1))));
  view.z=z;view.x=(W-(x1-x0)*z)/2-x0*z;view.y=(H+30-(y1-y0)*z)/2-y0*z;applyView()}
function toWorld(ev){const r=$('#stCanvas').getBoundingClientRect();return[(ev.clientX-r.left-view.x)/view.z,(ev.clientY-r.top-view.y)/view.z]}
function nearestPin(x,y,max){let best=null,bd=max;for(const p of allPins()){const d=Math.hypot(p.x-x,p.y-y);if(d<bd){bd=d;best=p}}return best}
function updateTitle(){const lb=document.querySelector('#stSide .wbbrd');if(lb&&proj){const b=boardPart();lb.textContent=(b?CK[b.type].n:'No board')+' · C++'}const n=$('#stName');if(n&&document.activeElement!==n)n.value=proj.name;const sp=$('#stSelInfo');if(sp){const part=sel&&proj.parts.find(p=>p.id===sel);sp.textContent=part?part.name:selWire?'Wire':''}
  const b1=$('#stRot'),b2=$('#stDel');if(b1)b1.disabled=!sel||mode!=='edit';if(b2)b2.disabled=!(sel||selWire)||mode!=='edit'}

/* ================= INSPECTOR ================= */
function inspector(){
  const box=$('#stInsp');if(!box)return;
  if(mode==='sim'){box.hidden=true;return}
  const part=sel&&proj.parts.find(p=>p.id===sel);const w=selWire&&proj.wires.find(x=>x.id===selWire);
  if(!part&&!w){box.hidden=true;return}
  box.hidden=false;
  if(w){box.innerHTML=`<div class="st-ih"><b>Wire</b><button class="st-ix" data-act="desel" aria-label="Close">✕</button></div><div class="st-ir"><span>Colour</span><div class="st-sw">${WIRE_COLORS.map(c=>`<button style="background:${c}" class="${c===w.color?'on':''}" data-wc="${c}" aria-label="Wire colour ${c}"></button>`).join('')}</div></div><p class="st-tip">Drag the round handles to move bends. Double-click a wire to add a bend.</p><button class="wbb st-danger" data-act="del">Delete wire</button>`;return}
  const c=CK[part.type];let h=`<div class="st-ih"><b>${esc(part.name)}</b><button class="st-ix" data-act="desel" aria-label="Close">✕</button></div><div class="st-ir"><span>Part</span><em>${esc(c.n)}</em></div>`;
  for(const[k,opts]of Object.entries(c.opt||{})){const cur=(part.a&&part.a[k])||(c.a&&c.a[k]);
    h+=`<div class="st-ir"><span>${k==='value'?'Resistance':k==='pixels'?'Pixels':k==='common'?'Common pin':'Colour'}</span><select data-opt="${k}">${opts.map(o=>`<option value="${o}" ${o===String(cur)?'selected':''}>${k==='value'?ohm(o):o}</option>`).join('')}</select></div>`}
  h+=`<p class="st-tip">${esc(c.d)}</p><div class="row" style="gap:6px"><button class="wbb" data-act="rot">Rotate</button><button class="wbb st-danger" data-act="del">Delete</button></div>`;
  box.innerHTML=h}
const ohm=v=>{v=+v;return v>=1000?(v/1000)+' kΩ':v+' Ω'};

/* ================= EDITING ================= */
function addPart(k,x,y,free){
  const c=CK[k];if(c.board&&boardPart()){toast('A circuit has one board. Delete the current board first, then add the new one.',1);return}
  snapshot();const n=proj.parts.filter(p=>p.type===k).length+1;let name=c.pre+n;while(proj.parts.some(p=>p.name===name))name=c.pre+(+name.replace(/\D/g,'')+1);
  const part={id:k+uid(),type:k,name,x:Math.round(x),y:Math.round(y),r:0,a:{}};proj.parts.push(part);sel=part.id;selWire=null;renderAll();
  requestAnimationFrame(()=>{const[w,h]=size(part);part.x=Math.round(x-w/2);part.y=Math.round(y-h/2);if(free)freeSpot(part,w,h);else snapToBB(part);renderAll();saveSoon()})}
function freeSpot(part,w,h){const boxes=proj.parts.filter(p=>p!==part).map(p=>{const[pw,ph]=size(p);return[p.x-12,p.y-12,p.x+pw+12,p.y+ph+12]});
  const hit=(x,y)=>boxes.some(b=>x<b[2]&&x+w>b[0]&&y<b[3]&&y+h>b[1]);const x0=part.x,y0=part.y;
  for(let r=0;r<40;r++){const steps=Math.max(1,r*6);for(let i=0;i<steps;i++){const a=i/steps*Math.PI*2;const x=Math.round(x0+Math.cos(a)*r*30),y=Math.round(y0+Math.sin(a)*r*30);if(!hit(x,y)){part.x=x;part.y=y;return}}}}
function delSel(){if(mode!=='edit')return;if(selWire){snapshot();proj.wires=proj.wires.filter(w=>w.id!==selWire);selWire=null;renderAll();saveSoon();return}
  if(!sel)return;snapshot();proj.wires=proj.wires.filter(w=>!w.a.startsWith(sel+':')&&!w.b.startsWith(sel+':'));proj.parts=proj.parts.filter(p=>p.id!==sel);sel=null;renderAll();saveSoon()}
function rotSel(){if(mode!=='edit'||!sel)return;const part=proj.parts.find(p=>p.id===sel);if(!part)return;snapshot();part.r=((part.r||0)+90)%360;renderAll();snapToBB(part);renderAll();saveSoon()}
function bbHoles(except){const out=[];for(const part of proj.parts)if(part.type==='bb'&&part!==except)for(const p of pinsOf(part))out.push({part,pin:p.name,x:p.x,y:p.y});return out}
function snapToBB(part){if(part.type==='bb'||isBoard(part.type)||/^(bat9|bat4|l298n|motor|relay|irremote|keypad|oled|matrix|lcd4|soil|water)$/.test(part.type))return false;const holes=bbHoles();if(!holes.length)return false;const ps=pinsOf(part);let best=null,bd=7;
  for(const p of ps)for(const h of holes){const d=Math.hypot(h.x-p.x,h.y-p.y);if(d<bd){bd=d;best=[h.x-p.x,h.y-p.y]}}
  if(best){part.x+=best[0];part.y+=best[1];part.x=Math.round(part.x*10)/10;part.y=Math.round(part.y*10)/10;return true}return false}
function autoColor(ref){const[id,pin]=ref.split(':');const part=proj.parts.find(p=>p.id===id);if(!part)return null;
  if(/^GND|^AGND|^tn|^bn|^C$|^VSS|^-$|^COM\.\d/.test(pin)&&!(part.type==='rgb'))return'#212121';if(/^5V|^3\.3V|^3V3$|^VIN|^VCC|^VBUS|^VSYS|^tp|^bp|^V\+|^VDD|^\+$|^12V/.test(pin))return'#e53935';return null}

/* ---------- pointer handling ---------- */
let drag=null;
function onDown(ev){
  if(ev.button!==undefined&&ev.button>0&&ev.pointerType==='mouse'){if(ev.button===1||ev.button===2){drag={pan:1,sx:ev.clientX,sy:ev.clientY,vx:view.x,vy:view.y};ev.preventDefault()}return}
  const[x,y]=toWorld(ev);const t=ev.target;
  if(t.closest&&t.closest('.st-zoom,.st-insp'))return;
  if(mode==='sim'){ // allow interacting with parts; pan on empty canvas
    if(t.closest&&t.closest('.st-part'))return;
    drag={pan:1,sx:ev.clientX,sy:ev.clientY,vx:view.x,vy:view.y};return}
  const pinHit=nearestPin(x,y,7/Math.min(1,view.z));
  const bend=t.closest&&t.closest('.st-bend');
  if(bend){snapshot();drag={bend:1,w:bend.dataset.w,bi:+bend.dataset.bi};ev.preventDefault();return}
  if(pinHit&&!(wiring&&pinHit.part.id+':'+pinHit.pin===wiring.a)){
    const ref=pinHit.part.id+':'+pinHit.pin;
    if(!wiring){wiring={a:ref,pts:[],cur:[pinHit.x,pinHit.y],color:autoColor(ref)||'#2bb24c'};sel=null;selWire=null;renderAll();ev.preventDefault();return}
    // finish wire
    if(!proj.wires.some(w=>(w.a===wiring.a&&w.b===ref)||(w.b===wiring.a&&w.a===ref))){snapshot();const col=autoColor(ref)||wiring.color;proj.wires.push({id:'w'+uid(),a:wiring.a,b:ref,color:col,pts:wiring.pts.map(p=>[Math.round(p[0]),Math.round(p[1])])});saveSoon()}
    wiring=null;drawWires();ev.preventDefault();return}
  if(wiring){wiring.pts.push([x,y]);drawWires();ev.preventDefault();return}
  const wg=t.closest&&t.closest('.st-w');
  if(wg){selWire=wg.dataset.w;sel=null;renderAll();ev.preventDefault();return}
  const pe=t.closest&&t.closest('.st-part');
  if(pe){const part=proj.parts.find(p=>p.id===pe.dataset.id);if(part){sel=part.id;selWire=null;drag={part,ox:x-part.x,oy:y-part.y,moved:0,snap:JSON.stringify({parts:proj.parts,wires:proj.wires})};renderAll();ev.preventDefault();return}}
  sel=null;selWire=null;renderAll();drag={pan:1,sx:ev.clientX,sy:ev.clientY,vx:view.x,vy:view.y}}
function onMove(ev){
  const[x,y]=toWorld(ev);
  if(drag&&drag.pan){view.x=drag.vx+ev.clientX-drag.sx;view.y=drag.vy+ev.clientY-drag.sy;applyView();return}
  if(drag&&drag.bend){const w=proj.wires.find(q=>q.id===drag.w);if(w){w.pts[drag.bi]=[Math.round(x),Math.round(y)];drawWires()}return}
  if(drag&&drag.part){const p=drag.part;const nx=Math.round(x-drag.ox),ny=Math.round(y-drag.oy);if(!drag.moved&&Math.hypot(nx-p.x,ny-p.y)<2)return;
    if(!drag.moved){undoStack.push(drag.snap);redoStack=[];drag.moved=1}
    p.x=nx;p.y=ny;// move wire bend points of wires fully attached? keep simple
    snapToBB(p);place(p);pinCache=null;drawWires();return}
  if(mode!=='edit')return;
  if(wiring){wiring.cur=[x,y]}
  const h=nearestPin(x,y,7/Math.min(1,view.z));
  const nh=h?{x:h.x,y:h.y,label:pinLabel(h.part,h.pin),part:h.part.name}:null;
  if(JSON.stringify(nh)!==JSON.stringify(hover)||wiring){hover=nh;drawWires();const tip=$('#stTip');if(tip){if(hover){tip.hidden=false;tip.textContent=hover.part+' · '+hover.label;const r=$('#stCanvas').getBoundingClientRect();tip.style.left=(ev.clientX-r.left+14)+'px';tip.style.top=(ev.clientY-r.top+14)+'px'}else tip.hidden=true}}
  $('#stCanvas').style.cursor=h?'crosshair':wiring?'crosshair':''}
function onUp(){if(drag&&drag.part&&drag.moved){renderAll();saveSoon()}if(drag&&drag.bend){saveSoon()}drag=null}
function onWheel(ev){ev.preventDefault();const r=$('#stCanvas').getBoundingClientRect();const mx=ev.clientX-r.left,my=ev.clientY-r.top;const k=Math.exp(-ev.deltaY*0.0015);zoomAt(mx,my,k)}
function zoomAt(mx,my,k){const z=Math.max(.3,Math.min(3,view.z*k));const wx=(mx-view.x)/view.z,wy=(my-view.y)/view.z;view.z=z;view.x=mx-wx*z;view.y=my-wy*z;applyView()}
function onDbl(ev){if(mode!=='edit')return;const wg=ev.target.closest&&ev.target.closest('.st-w');if(!wg)return;const w=proj.wires.find(q=>q.id===wg.dataset.w);if(!w)return;const[x,y]=toWorld(ev);snapshot();
  // insert bend at the closest segment
  const a=pinPos(w.a),b=pinPos(w.b);const pts=[a,...(w.pts||[]),b];let bi=0,bd=1e9;for(let i=0;i<pts.length-1;i++){const d=segDist(x,y,pts[i],pts[i+1]);if(d<bd){bd=d;bi=i}}
  w.pts=w.pts||[];w.pts.splice(bi,0,[Math.round(x),Math.round(y)]);selWire=w.id;drawWires();saveSoon()}
function segDist(px,py,[ax,ay],[bx,by]){const dx=bx-ax,dy=by-ay,q=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(px-ax-q*dx,py-ay-q*dy)}
function onKey(ev){if(!$('#v-studio')||!$('#v-studio').classList.contains('on'))return;const tag=(ev.target.tagName||'').toLowerCase();if(tag==='textarea'||tag==='input'||tag==='select')return;
  if(ev.key==='Escape'){if(wiring){wiring=null;drawWires()}else{sel=null;selWire=null;renderAll()}}
  else if(ev.key==='Delete'||ev.key==='Backspace'){if(sel||selWire){delSel();ev.preventDefault()}}
  else if(ev.key==='r'||ev.key==='R'){rotSel()}
  else if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==='z'){ev.shiftKey?redo():undo();ev.preventDefault()}
  else if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==='y'){redo();ev.preventDefault()}}

/* ================= CODE EDITOR ================= */
const KW=/\b(void|int|long|float|double|bool|boolean|char|byte|word|unsigned|const|static|uint8_t|uint16_t|uint32_t|int16_t|int32_t|if|else|for|while|do|return|switch|case|break|continue|default|true|false|String)\b/g;
const FN=/\b(setup|loop|pinMode|digitalWrite|digitalRead|analogWrite|analogRead|delay|delayMicroseconds|millis|micros|tone|noTone|pulseIn|map|constrain|random|Serial|begin|print|println|attach|write|show|setPixelColor|Color|setCursor|clear|backlight|init|readTemperature|readHumidity|available|read)\b/g;
function hlLine(l){const e=esc(l);let code=e,cm='';const i=e.search(/\/\//);if(i>=0&&((e.slice(0,i).match(/&quot;/g)||[]).length%2===0)){code=e.slice(0,i);cm=`<span class="c">${e.slice(i)}</span>`}
  if(/^\s*#/.test(code))return`<span class="p">${code}</span>${cm}`;
  return code.split(/(&quot;.*?&quot;|'.')/).map((x,k)=>k%2?`<span class="s">${x}</span>`:x.replace(KW,'<span class="k">$1</span>').replace(FN,'<span class="t">$1</span>').replace(/\b(\d+(\.\d+)?|0x[0-9A-Fa-f]+|HIGH|LOW|OUTPUT|INPUT|INPUT_PULLUP|LED_BUILTIN|A[0-5])\b/g,'<span class="n">$1</span>')).join('')+cm}
let errLine=0;
function renderCode(){const ta=$('#stCode');if(!ta)return;const lines=ta.value.split('\n');$('#stHl').innerHTML=lines.map((l,i)=>`<div${i+1===errLine?' class="err"':''}>${hlLine(l)||' '}</div>`).join('');$('#stGut').innerHTML=lines.map((_,i)=>`<div${i+1===errLine?' class="err"':''}>${i+1}</div>`).join('');syncScroll()}
function syncScroll(){const ta=$('#stCode');$('#stHl').style.transform=`translate(${-ta.scrollLeft}px,${-ta.scrollTop}px)`;$('#stGut').style.transform=`translateY(${-ta.scrollTop}px)`}
function showErr(msg,line){errLine=line||0;const b=$('#stErr');b.hidden=!msg;b.innerHTML=msg?`<b>${line?'Line '+line+': ':''}</b>${esc(msg)}`:'';renderCode();
  if(line){const ta=$('#stCode');const lh=parseFloat(getComputedStyle(ta).lineHeight)||20;ta.scrollTop=Math.max(0,(line-4)*lh)}}

/* ================= SIMULATION ================= */
let S=null;
const unoPinNum=n=>{if(/^\d+$/.test(n))return+n;const m=n.match(/^A(\d)/);return m?14+(+m[1]):-1};
function buildNets(){
  const parent={};const f=x=>{while(parent[x]!==undefined&&parent[x]!==x){parent[x]=parent[parent[x]]??parent[x];x=parent[x]}return x};
  const key=(id,pin)=>id+':'+pin;const node=k=>{if(parent[k]===undefined)parent[k]=k;return k};
  const uni=(a,b)=>{a=f(node(a));b=f(node(b));if(a!==b)parent[a]=b};
  const pins=[];for(const part of proj.parts)for(const p of pinsOf(part)){const k=key(part.id,p.name);node(k);pins.push({part,pin:p.name,k,x:p.x,y:p.y})}
  for(const part of proj.parts){
    if(part.type==='bb'){for(const p of BBG.pins)uni(key(part.id,p.name),key(part.id,'#'+bbNet(p.name)))}
    if(isBoard(part.type)){const bd=BRDS[CK[part.type].board];const byG={};let g0=null;const pw={};
      for(const pp of pinsOf(part)){const n=pp.name;if(/^GND|^AGND/.test(n)){if(g0)uni(key(part.id,n),g0);else g0=key(part.id,n);continue}
        const g=bd.pin(n);if(g>=0){if(byG[g])uni(key(part.id,n),byG[g]);else byG[g]=key(part.id,n);continue}
        const v=bd.pw[n];if(v!=null){if(pw[v])uni(key(part.id,n),pw[v]);else pw[v]=key(part.id,n)}}}
    if(part.type==='seg7')uni(key(part.id,'COM.1'),key(part.id,'COM.2'));
    if(part.type==='relay'&&S){const on=S.relay&&S.relay[part.id];uni(key(part.id,'COM'),key(part.id,on?'NO':'NC'))}
    if(part.type==='enc'){}
    if(part.type==='btn'){uni(key(part.id,'1.l'),key(part.id,'1.r'));uni(key(part.id,'2.l'),key(part.id,'2.r'));if(S&&S.btn[part.id])uni(key(part.id,'1.l'),key(part.id,'2.l'))}
    if(part.type==='sw'){const v=els[part.id]?+els[part.id].value:0;uni(key(part.id,'2'),key(part.id,v?'3':'1'))}
    if(part.type==='bar'){}
  }
  for(const w of proj.wires){if(parent[w.a]!==undefined&&parent[w.b]!==undefined)uni(w.a,w.b)}
  // legs sitting in breadboard holes
  const holes=pins.filter(p=>p.part.type==='bb');
  if(holes.length)for(const p of pins){if(p.part.type==='bb')continue;for(const h of holes)if(Math.abs(h.x-p.x)<4&&Math.abs(h.y-p.y)<4){uni(p.k,h.k);break}}
  const net=k=>f(node(k));
  return{net}}
function evalCircuit(){
  const N=buildNets();const net=N.net;const uno=boardPart();const rt=S.prog?S.prog.rt:null;const B=BINFO(),NP=B.n,VR=B.vref,bd=uno?BRDS[CK[uno.type].board]:null;
  const strong={},src={};let short=null;
  const drive=(n,v,o)=>{if(!n)return;const cur=strong[n];if(cur&&Math.abs(cur.v-v)>1&&!short)short=o||'pins';if(!cur||v===0)strong[n]={v,duty:(o&&o.duty!=null)?o.duty:1,freq:(o&&o.freq)||0}};
  const unoNet=pin=>uno?net(uno.id+':'+pin):null;
  const pinNet=[];if(uno){for(const pp of pinsOf(uno)){const g=bd.pin(pp.name);if(g>=0&&pinNet[g]===undefined)pinNet[g]=net(uno.id+':'+pp.name)}
    for(const pp of pinsOf(uno)){if(/^GND|^AGND/.test(pp.name)){drive(net(uno.id+':'+pp.name),0);break}}for(const n in bd.pw)drive(unoNet(n),bd.pw[n])}
  for(const part of proj.parts){if(part.type==='bat9'){drive(net(part.id+':-'),0);drive(net(part.id+':+'),9)}if(part.type==='bat4'){drive(net(part.id+':-'),0);drive(net(part.id+':+'),6)}}
  const supply={...strong};
  const powered=(part,vcc='VCC',gnd='GND')=>{const a=supply[net(part.id+':'+vcc)],b=supply[net(part.id+':'+gnd)];return a&&b&&a.v>=3&&b.v===0};
  if(uno&&rt)for(let i=0;i<NP;i++){if(rt.mode[i]===1&&pinNet[i]){const d=rt.pwm[i]>=0?rt.pwm[i]/255:1;drive(pinNet[i],rt.out[i]||rt.toneF[i]?VR:0,{duty:rt.toneF[i]?0.5:d,freq:rt.toneF[i]});}}
  // sensor / module outputs
  const analog={};const setA=(n,v)=>{if(!strong[n])analog[n]=v};
  for(const part of proj.parts){const id=part.id,st=S.ctl[id]||{};
    if(part.type==='pot'){const g=supply[net(id+':GND')],v=supply[net(id+':VCC')];const e=els[id];const mn=+(e.min||0),mx=+(e.max||100);const fr=(((+e.value)||0)-mn)/((mx-mn)||1);if(g&&v)setA(net(id+':SIG'),g.v+(v.v-g.v)*fr)}
    if(part.type==='ldr'&&powered(part)){const lux=st.lux??500;const r=50000*Math.pow(10/Math.max(.1,lux),0.7);const vo=5*r/(r+10000);setA(net(id+':AO'),vo);const dark=vo>2.5;drive(net(id+':DO'),dark?5:0);if(els[id]){els[id].ledPower=true;els[id].ledDO=!dark}}
    if(part.type==='ntc'&&powered(part)){const T=(st.temp??24)+273.15;const r=10000*Math.exp(3950*(1/T-1/298.15));setA(net(id+':OUT'),5*r/(r+10000))}
    if(part.type==='pir'&&powered(part))drive(net(id+':OUT'),st.motion?5:0);
    if(part.type==='joy'&&powered(part)){setA(net(id+':VERT'),2.5+2.5*(st.y??0));setA(net(id+':HORZ'),2.5-2.5*(st.x??0));if(st.press)drive(net(id+':SEL'),0)}
    const vcc=(a='VCC',b='GND')=>{const x=supply[net(id+':'+a)],y=supply[net(id+':'+b)];return x&&y&&x.v>=3&&y.v===0?x.v:0};
    if(part.type==='spot'){const g=supply[net(id+':GND')],v=supply[net(id+':VCC')];const e=els[id];const fr=e?(+e.value||0)/((+e.max||100)||100):0;if(g&&v)setA(net(id+':SIG'),g.v+(v.v-g.v)*fr)}
    if(part.type==='tilt'){const V0=vcc();if(V0)drive(net(id+':OUT'),st.tilt?V0:0)}
    if(part.type==='touch'){const V0=vcc();if(V0)drive(net(id+':SIG'),st.touch?V0:0)}
    if(part.type==='irobs'){const V0=vcc();if(V0)drive(net(id+':OUT'),st.obs?0:V0)}
    if(part.type==='flame'){const V0=vcc();if(V0){const f=(st.flame??0)/100;setA(net(id+':AOUT'),V0*(0.95-0.85*f));drive(net(id+':DOUT'),f>0.5?0:V0)}}
    if(part.type==='gas'){const V0=vcc();if(V0){const g=(st.ppm??100)/1000;setA(net(id+':AOUT'),V0*(0.08+0.85*g));drive(net(id+':DOUT'),g>0.4?0:V0)}}
    if(part.type==='sound'){const V0=vcc();if(V0){const l=(st.level??10)/100;const t=rt?rt.t:0;const n=l*(0.6+0.4*Math.abs(Math.sin(t/7)));setA(net(id+':AOUT'),V0*(0.5+0.45*n*(Math.sin(t*2.3)>0?1:-1)));drive(net(id+':DOUT'),l>0.6?V0:0)}}
    if(part.type==='heart'){const V0=vcc();if(V0){const bpm=st.bpm??72,t=rt?rt.t:0,ph=(t%(60000/bpm))/(60000/bpm);const pk=Math.exp(-Math.pow((ph-0.12)/0.03,2))+0.35*Math.exp(-Math.pow((ph-0.32)/0.06,2));setA(net(id+':OUT'),V0*(0.35+0.5*pk))}}
    if(part.type==='soil'){const V0=vcc();if(V0){const m=(st.moist??30)/100;setA(net(id+':AO'),V0*(0.95-0.8*m));drive(net(id+':DO'),m>0.5?0:V0)}}
    if(part.type==='water'){const V0=vcc('+','-');if(V0){const l=(st.level??0)/100;setA(net(id+':S'),V0*0.82*l)}}
    if(part.type==='lm35'){const V0=vcc();if(V0)setA(net(id+':OUT'),Math.max(0,(st.temp??25))*0.01)}
    if(part.type==='enc'){const V0=vcc('VCC','GND');if(V0){const lv=encLevels(id,rt?rt.t:0);drive(net(id+':CLK'),lv[0]?V0:0);drive(net(id+':DT'),lv[1]?V0:0);if(st.press)drive(net(id+':SW'),0);else setA(net(id+':SW'),V0)}}
  }
  // relay coil (after board outputs are known): IN level → contact position for the next evaluation
  for(const part of proj.parts){if(part.type!=='relay')continue;const id=part.id;const p=supply[net(id+':VCC')],g=supply[net(id+':GND')];const inn=strong[net(id+':IN')];const on=!!(p&&g&&p.v>=3&&inn&&inn.v>=2);S.relay=S.relay||{};if(S.relay[id]!==on){S.relay[id]=on;S.netDirty=1}}
  // L298N: outputs follow the IN pins while the enable pin is HIGH (jumper = always enabled)
  for(const part of proj.parts){if(part.type!=='l298n')continue;const id=part.id;const vs=strong[net(id+':12V')],g=strong[net(id+':GND')];if(!vs||!g||vs.v<5||g.v!==0)continue;
    const ch=(en,a,b,oa,ob)=>{const E=strong[net(id+':'+en)];const enOn=E?E.v>=2:!part.a||part.a.jumper!=='off';if(!enOn)return;const d=E?(E.duty??1):1;const ia=strong[net(id+':'+a)],ib=strong[net(id+':'+b)];
      drive(net(id+':'+oa),ia&&ia.v>=2?vs.v:0,{duty:d});drive(net(id+':'+ob),ib&&ib.v>=2?vs.v:0,{duty:d})};
    ch('ENA','IN1','IN2','OUT1','OUT2');ch('ENB','IN3','IN4','OUT3','OUT4')}
  const V={};for(const n in strong)V[n]={v:strong[n].v,duty:strong[n].duty,freq:strong[n].freq,strong:1};
  for(const n in analog)V[n]={v:analog[n],duty:1,freq:0,strong:1};
  // resistors: weak propagation
  const res=proj.parts.filter(p=>p.type==='res').map(p=>[net(p.id+':1'),net(p.id+':2')]);
  for(let it=0;it<6;it++){let ch=0;for(const[a,b]of res){if(V[a]&&!V[b]){V[b]={...V[a],strong:0,weak:1};ch=1}else if(V[b]&&!V[a]){V[a]={...V[b],strong:0,weak:1};ch=1}}if(!ch)break}
  if(uno&&rt)for(let i=0;i<NP;i++)if((rt.mode[i]===2||rt.mode[i]===3)&&pinNet[i]&&!V[pinNet[i]])V[pinNet[i]]={v:VR,duty:1,strong:0,pull:1};
  // pull-up pins through resistors? (rare) — skip
  S.V=V;S.net=net;S.pinNet=pinNet;S.supply=supply;S.powered=powered;
  if(short&&!S.shortWarned){S.shortWarned=1;toast('Short circuit! Two outputs (or 5V and GND) are wired together. A real board could be damaged.',1)}
  return{V,net,pinNet,powered,unoNet}}
function renderSim(E){
  const{V,net,pinNet,powered}=E;const rt=S.prog?S.prog.rt:null;const uno=proj.parts.find(p=>p.type==='uno');
  const pinOf=n=>{if(!pinNet)return -1;for(let i=0;i<pinNet.length;i++)if(pinNet[i]===n)return i;return -1};const B=BINFO();
  let sound=0;
  for(const part of proj.parts){const e=els[part.id];if(!e)continue;const id=part.id;
    switch(part.type){
      case'uno':case'nano':case'mega':case'esp32':{e.ledPower=true;if(rt){const L=B.led;const on=!!(rt.mode[L]===1&&(rt.out[L]||rt.pwm[L]>0));e.led13=on;e.led1=on;}break}
      case'pico':{const l=e.querySelector('.ef-led1');if(l&&rt){const on=!!(rt.mode[25]===1&&(rt.out[25]||rt.pwm[25]>0));l.setAttribute('fill',on?l.dataset.on:'#5d6b5f')}break}
      case'seg7':{const com=V[net(id+':COM.1')];const an=(part.a&&part.a.common)==='anode';const vals=['A','B','C','D','E','F','G','DP'].map(k=>{const x=V[net(id+':'+k)];if(!x||!com)return 0;return an?(com.v-x.v>=1.8?1:0):(x.v-com.v>=1.8?1:0)});e.values=vals;break}
      case'matrix':case'pixel':{if(!rt)break;const p=pinOf(net(id+':DIN'));const nn=rt.objs.find(o=>o.shown&&o.pin===p&&p>=0);const on=part.type==='matrix'?powered(part,'VCC','GND'):powered(part,'VDD','VSS');const k=x=>Math.min(1,x/255*2.2);
        if(part.type==='pixel'){const c=(on&&nn&&nn.shown[0])||[0,0,0];e.r=k(c[0]);e.g=k(c[1]);e.b=k(c[2]);break}
        const rows=+(part.a.rows||8),cols=+(part.a.cols||8);if(nn&&nn.ver===S.mx[id]&&on===S.mxOn[id])break;S.mx[id]=nn?nn.ver:-1;S.mxOn[id]=on;for(let i=0;i<rows*cols;i++){const c=(on&&nn&&nn.shown[i])||[0,0,0];e.setPixel&&e.setPixel(Math.floor(i/cols),i%cols,{r:k(c[0]),g:k(c[1]),b:k(c[2])})}break}
      case'oled':{if(!rt)break;const sda=net(id+':DATA'),scl=net(id+':CLK');const ok=(powered(part,'VIN','GND')||powered(part,'3V3','GND'))&&pinNet[B.sda]===sda&&pinNet[B.scl]===scl;const o=rt.objs.find(x=>x.buf&&x.shown&&x.w);
        const ver=ok&&o?o.ver+'-'+o.inv:'off';if(S.oled[id]===ver)break;S.oled[id]=ver;try{const W=128,H=64,img=new ImageData(W,H);if(ok&&o){for(let y=0;y<H;y++)for(let x=0;x<W;x++){const v=(o.shown[y*o.w+x]?1:0)^o.inv;const q=(y*W+x)*4;img.data[q]=v?235:0;img.data[q+1]=v?245:0;img.data[q+2]=v?255:0;img.data[q+3]=255}}else for(let q=3;q<img.data.length;q+=4)img.data[q]=255;e.imageData=img;e.redraw&&e.redraw()}catch(er){}break}
      case'lcd4':{if(!rt)break;const sda=net(id+':SDA'),scl=net(id+':SCL');const ok=powered(part,'VCC','GND')&&pinNet[B.sda]===sda&&pinNet[B.scl]===scl;const lc=rt.objs.find(o=>o.chars&&o.rows===4)||rt.objs.find(o=>o.chars);
        if(ok&&lc){if(lc.dirty||!S.lcdShown[id]){const ch=new Uint8Array(80).fill(32);for(let r=0;r<4;r++)for(let c=0;c<20;c++)ch[r*20+c]=lc.on&&r<lc.rows&&c<lc.cols?lc.buf[r*40+c]:32;e.characters=ch;e.backlight=!!lc.bl;lc.dirty=0;S.lcdShown[id]=1}}else{e.backlight=false;e.characters=new Uint8Array(80).fill(32)}break}
      case'relay':{const l=e.querySelector('.ef-led1');const on=S.relay&&S.relay[id];if(l)l.setAttribute('fill',on?l.dataset.on:'#6b2a25');e.classList.toggle('on',!!on);break}
      case'l298n':{const l=e.querySelector('.ef-led1');const vs=V[net(id+':12V')];if(l)l.setAttribute('fill',vs&&vs.v>=5?l.dataset.on:'#6b2a25');break}
      case'motor':{const a=V[net(id+':M1')],b=V[net(id+':M2')];const dv=a&&b?(a.v*(a.duty??1)-b.v*(b.duty??1)):0;const sp=Math.abs(dv)>0.5?dv:0;S.mot[id]=(S.mot[id]||0)+sp*S.dtf*0.12;const g=e.querySelector('.ef-spin');if(g)g.style.transform=`rotate(${S.mot[id]%360}deg)`;e.classList.toggle('spin',!!sp);break}
      case'stepper':{if(!rt)break;const st=rt.objs.find(o=>o.spr&&o.pins);if(st&&powered(part,'A+','A-')===false){}if(st){const pins=['A-','A+','B+','B-'].map(k=>pinOf(net(id+':'+k)));if(pins.some(p=>p>=0&&st.pins.includes(p)))e.angle=((st.angle()%360)+360)%360}break}
      case'soil':case'irobs':case'touch':case'water':{const pw=part.type==='water'?powered(part,'+','-'):powered(part);const l1=e.querySelector('.ef-led1'),l2=e.querySelector('.ef-led2');const st=S.ctl[id]||{};
        if(l1)l1.setAttribute('fill',pw?l1.dataset.on:'#6b2a25');if(l2)l2.setAttribute('fill',pw&&((part.type==='soil'&&(st.moist??30)>50)||(part.type==='irobs'&&st.obs))?l2.dataset.on:'#2c4a33');
        if(part.type==='touch'){const pad=e.querySelector('.ef-pad');if(pad)pad.setAttribute('fill',st.touch?'#ffd76a':'#e9c46a')}
        if(part.type==='water'){const wv=e.querySelector('.ef-water');if(wv){const h=96*((st.level??0)/100);wv.setAttribute('y',110-h);wv.setAttribute('height',h)}}break}
      case'flame':case'gas':case'sound':case'tilt':case'heart':{e.ledPower=powered(part);break}
      case'led':{const a=V[net(id+':A')],c=V[net(id+':C')];const on=a&&c&&a.v-c.v>=1.8;e.value=!!on;e.brightness=on?Math.max(.15,Math.min(a.duty,c.duty??1)):0;
        if(on&&a.strong&&c.strong&&!S.burn[id]){S.burn[id]=1;toast(`${part.name} has no resistor. A real LED would burn out — add a 220 Ω resistor in series.`,1)}break}
      case'rgb':{const com=V[net(id+':COM')];const ch=k=>{const x=V[net(id+':'+k)];if(!x||!com)return 0;if(com.v<1)return x.v-com.v>=1.8?x.duty:0;return com.v-x.v>=1.8?(x.v===0&&x.duty<1?1-x.duty:1):0};e.ledRed=ch('R');e.ledGreen=ch('G');e.ledBlue=ch('B');break}
      case'bar':{const vals=[];for(let i=1;i<=10;i++){const a=V[net(id+':A'+i)],c=V[net(id+':C'+i)];vals.push(a&&c&&a.v-c.v>=1.8?1:0)}e.values=vals;break}
      case'buz':{const a=V[net(id+':2')],b=V[net(id+':1')];const on=a&&b&&a.freq&&b.v===0;e.hasSignal=!!on;if(on)sound=Math.max(sound,a.freq);break}
      case'servo':{if(!rt||!powered(part,'V+','GND'))break;const p=pinOf(net(id+':PWM'));const sv=rt.objs.find(o=>o.us!==undefined&&o.pin===p&&p>=0);if(sv)e.angle=sv.angle;break}
      case'ring':{if(!rt)break;const p=pinOf(net(id+':DIN'));const nn=rt.objs.find(o=>o.shown&&o.pin===p);const cnt=+(part.a.pixels||12);const on=powered(part,'VCC','GND');
        for(let i=0;i<cnt;i++){const c=(on&&nn&&nn.shown[i])||[0,0,0];const k=x=>Math.min(1,x/255*2.2);e.setPixel&&e.setPixel(i,{r:k(c[0]),g:k(c[1]),b:k(c[2])})}break}
      case'lcd':{if(!rt)break;const sda=net(id+':SDA'),scl=net(id+':SCL');const ok=powered(part,'VCC','GND')&&pinNet[B.sda]===sda&&pinNet[B.scl]===scl;const lc=rt.objs.find(o=>o.chars&&o.rows!==4)||rt.objs.find(o=>o.chars);
        if(ok&&lc){if(lc.dirty||!S.lcdShown[id]){e.characters=lc.chars();e.backlight=!!lc.bl;lc.dirty=0;S.lcdShown[id]=1}}else{e.backlight=false;e.characters=new Uint8Array(32).fill(32)}break}
    }}
  // sound
  if(S.audio){try{if(sound&&S.soundOn){S.osc.frequency.setTargetAtTime(sound,S.audio.currentTime,.005);S.gain.gain.setTargetAtTime(.04,S.audio.currentTime,.005)}else S.gain.gain.setTargetAtTime(0,S.audio.currentTime,.005)}catch(e){}}}
const hw={
  serial(s){S.ser+=s;S.serDirty=1;if(S.ser.length>20000)S.ser=S.ser.slice(-15000);S.tx=performance.now()},
  warn(m){S.ser+='\n⚠ '+m+'\n';S.serDirty=1},
  error(m,l){showErr('Runtime error: '+m,l);toast('The simulation stopped: '+m,1)},
  readV(p){if(!S.E)return 0;const n=S.E.pinNet&&S.E.pinNet[p];const rt=S.prog.rt;if(rt.mode[p]===1)return rt.out[p]?5:0;const x=n&&S.E.V[n];return x?x.v:0},
  pulseIn(p,lvl){const E=S.E;if(!E||!E.pinNet)return 0;const n=E.pinNet[p];for(const part of proj.parts)if(part.type==='hc'&&E.net(part.id+':ECHO')===n&&E.powered(part)){const tr=E.net(part.id+':TRIG');if(E.pinNet.indexOf(tr)<0)return 0;const d=(S.ctl[part.id]||{}).dist??100;return Math.round(d*2/0.0343)}return 0},
  keypad(){if(!S.keyQ||!S.keyQ.length)return null;return S.keyQ.shift()},
  ir(pin){if(!S.irQ||!S.irQ.length)return null;const E=S.E;const ok=proj.parts.some(p=>p.type==='irrecv'&&E&&E.powered(p,'VCC','GND')&&(pin==null||pin<0||E.net(p.id+':DAT')===E.pinNet[pin]));if(!ok){S.irQ=[];return null}return S.irQ.shift()},
  mpu(){const E=S.E;const B=BINFO();const m=proj.parts.find(p=>p.type==='mpu'&&E&&E.powered(p)&&E.net(p.id+':SDA')===E.pinNet[B.sda]&&E.net(p.id+':SCL')===E.pinNet[B.scl]);if(!m)return null;const c=S.ctl[m.id]||{};return{x:c.ax??0,y:c.ay??0,z:c.az??0,t:c.temp??24,gx:0,gy:0,gz:0}},
  hx711(){const E=S.E;const h=proj.parts.find(p=>p.type==='hx711'&&E&&E.powered(p));if(!h)return null;return(S.ctl[h.id]||{}).g??0},
  touch(p){return 60},
  dht(p){const E=S.E;if(!E||!E.pinNet)return null;const n=E.pinNet[p];for(const part of proj.parts)if(part.type==='dht'&&E.net(part.id+':SDA')===n&&E.powered(part)){const c=S.ctl[part.id]||{};return{t:c.temp??24,h:c.hum??50}}return null}};
function controls(){
  const box=$('#stCtl');if(!box)return;const list=[];
  for(const part of proj.parts){const id=part.id,c=S?S.ctl[id]=S.ctl[id]||{}:{};
    if(part.type==='hc')list.push(rng(id,'dist',`${part.name} distance`,2,400,c.dist??100,'cm'));
    if(part.type==='ldr')list.push(rng(id,'lux',`${part.name} light`,1,1000,c.lux??500,'lux'));
    if(part.type==='dht'){list.push(rng(id,'temp',`${part.name} temperature`,-40,80,c.temp??24,'°C'));list.push(rng(id,'hum',`${part.name} humidity`,0,100,c.hum??50,'%'))}
    if(part.type==='ntc')list.push(rng(id,'temp',`${part.name} temperature`,-24,80,c.temp??24,'°C'));
    if(part.type==='pir')list.push(`<div class="ckr"><span>${esc(part.name)} motion</span><button class="btn ${c.motion?'on':''}" data-pir="${id}">${c.motion?'Motion detected':'No motion'}</button></div>`);
    if(part.type==='joy'){list.push(rng(id,'x',`${part.name} X`,-1,1,c.x??0,'',0.05));list.push(rng(id,'y',`${part.name} Y`,-1,1,c.y??0,'',0.05));list.push(`<div class="ckr"><span>${esc(part.name)} button</span><button class="btn" data-joyp="${id}">Hold to press</button></div>`)}
    const tg=(k,label,on,off)=>list.push(`<div class="ckr"><span>${esc(part.name)} ${label}</span><button class="btn ${c[k]?'on':''}" data-tog="${id}" data-k="${k}">${c[k]?on:off}</button></div>`);
    if(part.type==='tilt')tg('tilt','position','Tilted','Upright');
    if(part.type==='touch')tg('touch','pad','Touched','Not touched');
    if(part.type==='irobs')tg('obs','object','Object in front','Nothing in front');
    if(part.type==='flame')list.push(rng(id,'flame',`${part.name} flame`,0,100,c.flame??0,'%'));
    if(part.type==='gas')list.push(rng(id,'ppm',`${part.name} gas`,0,1000,c.ppm??100,'ppm'));
    if(part.type==='sound')list.push(rng(id,'level',`${part.name} loudness`,0,100,c.level??10,'%'));
    if(part.type==='heart')list.push(rng(id,'bpm',`${part.name} heart rate`,40,180,c.bpm??72,'bpm'));
    if(part.type==='soil')list.push(rng(id,'moist',`${part.name} moisture`,0,100,c.moist??30,'%'));
    if(part.type==='water')list.push(rng(id,'level',`${part.name} water level`,0,100,c.level??0,'%'));
    if(part.type==='lm35')list.push(rng(id,'temp',`${part.name} temperature`,0,100,c.temp??25,'°C'));
    if(part.type==='mpu'){list.push(rng(id,'ax',`${part.name} tilt X`,-90,90,c.ax??0,'°'));list.push(rng(id,'ay',`${part.name} tilt Y`,-90,90,c.ay??0,'°'));list.push(rng(id,'temp',`${part.name} temperature`,-10,60,c.temp??24,'°C'))}
    if(part.type==='hx711')list.push(rng(id,'g',`${part.name} weight`,0,5000,c.g??0,'g',10))}
  box.innerHTML=list.length?`<b style="flex-basis:100%;font-size:14px">Sensor controls</b>`+list.join(''):'';box.style.display=list.length&&mode==='sim'?'':'none'}
const rng=(id,k,label,mn,mx,v,u,step)=>`<label class="ckr"><span>${esc(label)} <b data-rv="${id}-${k}">${v} ${u}</b></span><input type="range" min="${mn}" max="${mx}" step="${step||1}" value="${v}" data-rid="${id}" data-rk="${k}" data-u="${u}"></label>`;
function start(){
  saveNow();const code=$('#stCode').value;proj.code=code;
  if(!boardPart()){toast('Add a board (Arduino, ESP32 or Pico) to your circuit first.',1);return}
  let prog;S={ctl:(S&&S.ctl)||{},btn:{},ser:'',serDirty:1,burn:{},lcdShown:{},oled:{},mx:{},mxOn:{},mot:{},relay:{},keyQ:[],irQ:[],enc:{},dtf:16,soundOn:(S?S.soundOn:true),audio:S&&S.audio,osc:S&&S.osc,gain:S&&S.gain};
  try{prog=new ARD.Program(code,hw,boardId())}catch(e){showErr(e.message,e.line);openCode(true);toast('Fix the code error, then start again.',1);S=null;return}
  if(window.EFPLAN&&!EFPLAN.gate(()=>start())){S=null;return}
  showErr('');S.prog=prog;mode='sim';wiring=null;hover=null;sel=null;selWire=null;
  try{if(!S.audio){S.audio=new (window.AudioContext||window.webkitAudioContext)();S.osc=S.audio.createOscillator();S.osc.type='square';S.gain=S.audio.createGain();S.gain.gain.value=0;S.osc.connect(S.gain).connect(S.audio.destination);S.osc.start()}else S.audio.resume()}catch(e){}
  $('#stWB').classList.add('sim');const b=$('#stRun');b.textContent='Stop Simulation';b.classList.add('stop');$('#stSer').textContent='';
  for(const part of proj.parts)if(part.type==='btn'){const e=els[part.id];e._dn=()=>{S&&(S.btn[part.id]=1)};e._up=()=>{S&&(S.btn[part.id]=0)};e.addEventListener('button-press',e._dn);e.addEventListener('button-release',e._up)}
  for(const part of proj.parts){const e=els[part.id];if(!e)continue;
    if(part.type==='keypad'){e._dn=ev=>{const d=ev.detail||{};if(S&&d.row!=null)S.keyQ.push([d.row,d.column])};e.addEventListener('button-press',e._dn)}
    if(part.type==='irremote'){e._dn=ev=>{const d=ev.detail||{};const k=String(d.key||'').toLowerCase();const c=IRCODES[k];if(S&&c!=null){S.irQ.push({cmd:c});if(S.irQ.length>8)S.irQ.shift()}};e.addEventListener('button-press',e._dn)}
    if(part.type==='enc'){e._cw=()=>encTurn(part.id,1);e._ccw=()=>encTurn(part.id,-1);e._dn=()=>{if(S)(S.ctl[part.id]=S.ctl[part.id]||{}).press=1};e._up=()=>{if(S)(S.ctl[part.id]=S.ctl[part.id]||{}).press=0};
      e.addEventListener('rotate-cw',e._cw);e.addEventListener('rotate-ccw',e._ccw);e.addEventListener('button-press',e._dn);e.addEventListener('button-release',e._up)}
    if(part.type==='touch'){e._tc=()=>{if(S){const c=S.ctl[part.id]=S.ctl[part.id]||{};c.touch=1;const up=()=>{c.touch=0;window.removeEventListener('pointerup',up)};window.addEventListener('pointerup',up)}};e.addEventListener('pointerdown',e._tc)}}
  renderAll();controls();S.t0=performance.now();S.last=S.t0;S.raf=requestAnimationFrame(frame)}
function frame(now){if(!S||mode!=='sim')return;S.raf=requestAnimationFrame(frame);
  const dt=Math.min(50,now-S.last);S.last=now;S.dtf=dt;const rt=S.prog.rt;
  // run in small slices so inputs (buttons, pins) are re-read often
  const target=rt.t+dt;let ok=true;const t0=performance.now();
  while(rt.t<target&&!S.prog.done){S.E=evalCircuit();ok=S.prog.advance(Math.min(target,rt.t+4),Math.max(2,14-(performance.now()-t0)));if(!ok||performance.now()-t0>14)break}
  S.E=evalCircuit();renderSim(S.E);
  if(S.serDirty){const el=$('#stSer');el.textContent=S.ser;el.scrollTop=1e9;S.serDirty=0}
  const uno=boardPart();if(uno&&els[uno.id])els[uno.id].ledTX=now-(S.tx||0)<60;
  const tm=$('#stTime');const s=Math.floor(rt.t/1000),z=n=>String(n).padStart(2,'0');tm.textContent=`Simulator time: ${z(Math.floor(s/3600))}:${z(Math.floor(s/60)%60)}:${z(s%60)}`;
  S.acc=(S.acc||0)+dt;S.sim=(S.sim||0);if(S.acc>1000){const pct=Math.round((rt.t-(S.lastSimT||0))/S.acc*100);S.lastSimT=rt.t;S.acc=0;$('#stSpd').textContent=pct<95?pct+'% of real time':''}
  if(S.prog.done)stop(true)}
function stop(keepMsg){if(!S)return;cancelAnimationFrame(S.raf);try{S.gain&&S.gain.gain.setTargetAtTime(0,S.audio.currentTime,.01)}catch(e){}
  for(const part of proj.parts){const e=els[part.id];if(!e)continue;if(e._dn){e.removeEventListener('button-press',e._dn);if(e._up)e.removeEventListener('button-release',e._up);e._dn=null}if(e._cw){e.removeEventListener('rotate-cw',e._cw);e.removeEventListener('rotate-ccw',e._ccw);e._cw=null}if(e._tc){e.removeEventListener('pointerdown',e._tc);e._tc=null}}
  mode='edit';$('#stWB').classList.remove('sim');const b=$('#stRun');b.textContent='Start Simulation';b.classList.remove('stop');
  // reset visuals
  for(const part of proj.parts){const e=els[part.id];if(!e)continue;if(part.type==='led'){e.value=false;e.brightness=0}if(part.type==='rgb'){e.ledRed=e.ledGreen=e.ledBlue=0}if(part.type==='buz')e.hasSignal=false;if(isBoard(part.type)){e.ledPower=false;e.led13=false;e.led1=false;e.ledTX=false;const l=e.querySelector&&e.querySelector('.ef-led1');if(l&&part.type==='pico')l.setAttribute('fill','#5d6b5f')}
    if(part.type==='seg7')e.values=[0,0,0,0,0,0,0,0];if(part.type==='pixel'){e.r=e.g=e.b=0}if(part.type==='matrix'){const n=+(part.a.rows||8),m=+(part.a.cols||8);for(let i=0;i<n*m;i++)e.setPixel&&e.setPixel(Math.floor(i/m),i%m,{r:0,g:0,b:0})}
    if(part.type==='oled'){try{const img=new ImageData(128,64);for(let q=3;q<img.data.length;q+=4)img.data[q]=255;e.imageData=img;e.redraw&&e.redraw()}catch(er){}}if(part.type==='lcd4'){e.characters=new Uint8Array(80).fill(32);e.backlight=false}
    if(['relay','l298n','soil','irobs','touch','water'].includes(part.type)){e.querySelectorAll('.ef-led1,.ef-led2').forEach(l=>l.setAttribute('fill',l.classList.contains('ef-led2')?'#2c4a33':'#6b2a25'));e.classList.remove('on')}
    if(part.type==='motor'){const g=e.querySelector('.ef-spin');if(g)g.style.transform='';e.classList.remove('spin')}
    if(['flame','gas','sound','tilt','heart'].includes(part.type))e.ledPower=false;
    if(part.type==='ring'){const n=+(part.a.pixels||12);for(let i=0;i<n;i++)e.setPixel&&e.setPixel(i,{r:0,g:0,b:0})}if(part.type==='lcd'){e.characters=new Uint8Array(32).fill(32);e.backlight=false}if(part.type==='bar')e.values=new Array(10).fill(0);if(part.type==='ldr'){e.ledPower=false;e.ledDO=false}}
  const ctl=S.ctl,so=S.soundOn,au=S.audio,os=S.osc,ga=S.gain;S={ctl,soundOn:so,audio:au,osc:os,gain:ga};S=null;S0={ctl,soundOn:so,audio:au,osc:os,gain:ga};
  $('#stTime').textContent='Simulator time: 00:00:00';$('#stSpd').textContent='';controls();renderAll()}
function encTurn(id,dir){if(!S||!S.prog)return;const q=S.enc[id]=S.enc[id]||[];const t=Math.max(S.prog.rt.t,q.length?q[q.length-1].t+4:0);q.push({t,dir});if(q.length>40)q.shift()}
function encLevels(id,t){const q=S&&S.enc[id];if(!q||!q.length)return[1,1];while(q.length&&t>q[0].t+4)q.shift();const e=q[0];if(!e||t<e.t)return[1,1];const ph=Math.floor((t-e.t));const CW=[[0,1],[0,0],[1,0],[1,1]],CCW=[[1,0],[0,0],[0,1],[1,1]];return(e.dir>0?CW:CCW)[Math.min(3,ph)]}
let S0=null;
function toggleRun(){if(mode==='sim')stop();else{if(!S&&S0)S=S0;start()}}

/* ================= UI helpers ================= */
let toastT=0;function toast(m,warn){const t=$('#stToast');if(!t)return;t.textContent=m;t.className='st-toast show'+(warn?' warn':'');clearTimeout(toastT);toastT=setTimeout(()=>t.className='st-toast',warn?6000:2800)}
function openCode(on){const wb=$('#stWB');wb.classList.toggle('noside',!on);$('#stCodeBtn').setAttribute('aria-pressed',String(on))}
function modal(html){const m=$('#stM');$('#stMBody').innerHTML=html;m.hidden=false}
function closeModal(){$('#stM').hidden=true}

/* ---------- project files & sharing ---------- */
function loadProject(p){if(mode==='sim')stop();proj=p;for(const id of Object.keys(els)){els[id].remove();delete els[id]}sel=null;selWire=null;wiring=null;undoStack=[];redoStack=[];
  $('#stCode').value=proj.code||DEFAULT_CODE;showErr('');renderAll();requestAnimationFrame(()=>requestAnimationFrame(()=>{resolveAt();renderAll();fitView()}));saveSoon()}
function resolveAt(){// examples place parts so that a given pin lands on a breadboard hole: part.at = ['bbId:hole','pin']
  let any=false;for(const part of proj.parts)if(part.at){const[hole,pin]=part.at;const h=pinPos(hole);const me=pinsOf(part).find(q=>q.name===pin);if(h&&me){part.x+=h[0]-me.x;part.y+=h[1]-me.y;part.x=Math.round(part.x*10)/10;part.y=Math.round(part.y*10)/10;any=true}delete part.at}
  if(any)pinCache=null}
function projectsModal(){
  const l=listProjects();
  modal(`<h2 style="margin:0 0 4px">My projects</h2><p class="note" style="margin:0 0 14px">Projects are saved in this browser. Use Share or Download to keep a copy or send it to someone.</p>
  <div class="row" style="gap:8px;margin-bottom:14px"><button class="btn p" data-sm="new">+ New project</button><button class="btn" data-sm="import">Open a file (.json)</button><button class="btn" data-sm="export">Download this project</button><button class="btn" data-sm="ino">Download code (.ino)</button></div>
  <div class="st-plist">${l.length?l.map(x=>`<div class="st-pi ${proj&&x.id===proj.id?'on':''}"><div><b>${esc(x.name)}</b><span>${fmtDate(x.updated)} · ${x.parts} part${x.parts===1?'':'s'}</span></div><div class="row" style="gap:6px"><button class="btn" data-sopen="${x.id}">Open</button><button class="btn" data-sdup="${x.id}">Copy</button><button class="btn" data-sdel="${x.id}" aria-label="Delete ${esc(x.name)}">Delete</button></div></div>`).join(''):'<p class="note">No saved projects yet.</p>'}</div>`)}
function examplesModal(){modal(`<h2 style="margin:0 0 4px">Start from an example</h2><p class="note" style="margin:0 0 14px">Each example opens as a new project you can change.</p><div class="st-exg">${EX.map((x,i)=>`<button class="st-ex" data-ex="${i}"><span class="chip ${x.l>1?'s':x.l<1?'g':''}">${['Starter','Builder','Maker'][x.l]}</span><b>${esc(x.n)}</b><span>${esc(x.d)}</span></button>`).join('')}</div>`)}
async function packShare(){const json=JSON.stringify({n:proj.name,p:proj.parts.map(p=>({i:p.id,t:p.type,n:p.name,x:p.x,y:p.y,r:p.r||0,a:p.a})),w:proj.wires.map(w=>[w.a,w.b,w.color,w.pts||[]]),c:proj.code});
  let bytes=new TextEncoder().encode(json);
  try{if(window.CompressionStream){const cs=new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));bytes=new Uint8Array(await new Response(cs).arrayBuffer());return'z'+b64(bytes)}}catch(e){}
  return'j'+b64(bytes)}
async function unpackShare(s){const kind=s[0];let bytes=unb64(s.slice(1));if(kind==='z'){const ds=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));bytes=new Uint8Array(await new Response(ds).arrayBuffer())}
  const o=JSON.parse(new TextDecoder().decode(bytes));return{id:uid(),name:o.n||'Shared circuit',parts:o.p.map(p=>({id:p.i,type:p.t,name:p.n,x:p.x,y:p.y,r:p.r,a:p.a||{}})).filter(p=>CK[p.type]),wires:o.w.map(w=>({id:'w'+uid(),a:w[0],b:w[1],color:w[2],pts:w[3]})),code:o.c||DEFAULT_CODE,updated:Date.now()}}
const b64=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const unb64=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const b=atob(s);const u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
const SHARE_BASE=(()=>{try{if(/electroflytechstudio\.in$/.test(location.hostname))return location.origin+'/learn/';if(window.top===window&&!/claudeusercontent|claude\.site/.test(location.hostname))return location.href.split('#')[0]}catch(e){}return'https://electroflytechstudio.in/learn/'})();
async function share(){saveNow();const code=await packShare();const url=SHARE_BASE+'#studio='+code;
  modal(`<h2 style="margin:0 0 4px">Share this circuit</h2><p class="note" style="margin:0 0 12px">Anyone who opens this link gets their own copy of “${esc(proj.name)}” — wiring and code included.</p><textarea class="st-share" readonly rows="4">${esc(url)}</textarea><div class="row" style="gap:8px;margin-top:10px"><button class="btn p" data-sm="copy">Copy link</button><a class="btn" href="https://wa.me/?text=${encodeURIComponent('My Arduino circuit on Electrofly Circuit Studio: '+url)}" target="_blank" rel="noopener">Share on WhatsApp</a></div>`);
  const ta=$('.st-share');ta.focus();ta.select()}
function download(name,text,type){try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}catch(e){toast('Download is blocked here — use Share instead.',1)}}
const safeName=s=>(s||'circuit').replace(/[^\w\- ]+/g,'').trim().replace(/\s+/g,'_')||'circuit';

/* ================= EXAMPLES ================= */
const BBP=(id,x,y)=>({id,type:'bb',name:'Breadboard1',x,y,r:0,a:{}});
const UNO=(x=40,y=300)=>({id:'uno1',type:'uno',name:'Arduino1',x,y,r:0,a:{}});
const W=(a,b,color)=>({id:'w'+uid(),a,b,color,pts:[]});
const G='#2bb24c',RD='#e53935',BK='#212121',BL='#1e88e5',YE='#fdd835',OR='#fb8c00',PU='#8e24aa';
function ledOnBB(n,col,c,color,pin,gndRail){// LED legs in e(c)/e(c+1), vertical 220Ω from d(c+1) to i(c+1), wire j(c+1) → pin, cathode a(c) → − rail
  return{parts:[{id:'led'+n,type:'led',name:'LED'+n,x:0,y:0,r:0,a:{color:col},at:['bb1:e'+(c+1),'A']},{id:'r'+n,type:'res',name:'R'+n,x:0,y:0,r:90,a:{value:'220'},at:['bb1:d'+(c+1),'1']}],
    wires:[W('bb1:j'+(c+1),'uno1:'+pin,color),W('bb1:a'+c,'bb1:tn'+c,BK)]}}
function ex(n,d,l,build,code){return{n,d,l,build,code}}
const EX=[
 ex('Blink an LED','An LED and a 220 Ω resistor on the breadboard, blinking on pin 13.',0,()=>{const a=ledOnBB(1,'red',10,G,'13');return{parts:[UNO(),BBP('bb1',330,60),...a.parts],wires:[...a.wires,W('bb1:tn1','uno1:GND.1',BK)]}},
`// Blink an external LED on pin 13
const int LED = 13;

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  digitalWrite(LED, HIGH);
  delay(500);
  digitalWrite(LED, LOW);
  delay(500);
}
`),
 ex('Traffic light','Red, yellow and green LEDs switching in a real traffic-light sequence.',0,()=>{const r=ledOnBB(1,'red',4,RD,'4'),y=ledOnBB(2,'yellow',10,YE,'3'),g=ledOnBB(3,'green',16,G,'2');return{parts:[UNO(),BBP('bb1',330,60),...r.parts,...y.parts,...g.parts],wires:[...r.wires,...y.wires,...g.wires,W('bb1:tn1','uno1:GND.1',BK)]}},
`// Traffic light: red pin 4, yellow pin 3, green pin 2
const int RED = 4, YELLOW = 3, GREEN = 2;

void setup() {
  pinMode(RED, OUTPUT);
  pinMode(YELLOW, OUTPUT);
  pinMode(GREEN, OUTPUT);
  Serial.begin(9600);
}

void light(int pin, int ms, const char* name) {
  digitalWrite(RED, LOW); digitalWrite(YELLOW, LOW); digitalWrite(GREEN, LOW);
  digitalWrite(pin, HIGH);
  Serial.println(name);
  delay(ms);
}

void loop() {
  light(GREEN, 3000, "GO");
  light(YELLOW, 1000, "SLOW DOWN");
  light(RED, 3000, "STOP");
}
`),
 ex('Button controls an LED','Press the button: the LED turns on. Uses a 10 kΩ pull-down resistor.',0,()=>{const a=ledOnBB(1,'green',21,G,'13');return{parts:[UNO(),BBP('bb1',330,60),{id:'btn1',type:'btn',name:'Button1',x:0,y:0,r:0,a:{color:'blue'},at:['bb1:e9','1.l']},{id:'r9',type:'res',name:'R2',x:0,y:0,r:0,a:{value:'10000'},at:['bb1:h3','1']},...a.parts],
   wires:[...a.wires,W('bb1:a9','bb1:tp9',RD),W('bb1:j9','uno1:2',BL),W('bb1:j3','bb1:bn3',BK),W('bb1:tn1','uno1:GND.1',BK),W('bb1:bn1','uno1:GND.2',BK),W('bb1:tp2','uno1:5V',RD)]}},
`// Hold the button (pin 2) to light the LED (pin 13)
const int BUTTON = 2;
const int LED = 13;

void setup() {
  pinMode(BUTTON, INPUT);
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int pressed = digitalRead(BUTTON);
  digitalWrite(LED, pressed);
  if (pressed) Serial.println("Button pressed!");
  delay(50);
}
`),
 ex('LED dimmer','Turn the potentiometer to change the LED brightness with PWM.',0,()=>{const a=ledOnBB(1,'yellow',16,OR,'9');return{parts:[UNO(),BBP('bb1',330,60),{id:'pot1',type:'pot',name:'Pot1',x:0,y:0,r:0,a:{},at:['bb1:e5','GND']},...a.parts],
   wires:[...a.wires,W('bb1:a5','bb1:tn5',BK),W('bb1:a7','bb1:tp7',RD),W('bb1:a6','uno1:A0',YE),W('bb1:tn1','uno1:GND.1',BK),W('bb1:tp2','uno1:5V',RD)]}},
`// Potentiometer on A0 sets the LED brightness on pin 9
void setup() {
  pinMode(9, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int knob = analogRead(A0);            // 0 – 1023
  int level = map(knob, 0, 1023, 0, 255);
  analogWrite(9, level);                // 0 – 255
  Serial.print("Knob: "); Serial.print(knob);
  Serial.print("  Brightness: "); Serial.println(level);
  delay(100);
}
`),
 ex('Car parking sensor','Ultrasonic sensor + buzzer: beeps faster as an object gets closer.',1,()=>({parts:[UNO(40,300),{id:'hc1',type:'hc',name:'Ultrasonic1',x:360,y:40,r:0,a:{}},{id:'buz1',type:'buz',name:'Buzzer1',x:150,y:70,r:0,a:{}}],
   wires:[W('hc1:VCC','uno1:5V',RD),W('hc1:GND','uno1:GND.2',BK),W('hc1:TRIG','uno1:6',BL),W('hc1:ECHO','uno1:7',YE),W('buz1:2','uno1:8',G),W('buz1:1','uno1:GND.1',BK)]}),
`// Parking sensor: HC-SR04 Trig 6, Echo 7, buzzer on 8
const int TRIG = 6, ECHO = 7, BUZ = 8;

float readCm() {
  digitalWrite(TRIG, LOW);  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long t = pulseIn(ECHO, HIGH, 30000);
  return t * 0.0343 / 2;
}

void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  Serial.begin(9600);
}

void loop() {
  float cm = readCm();
  Serial.print("Distance: "); Serial.print(cm); Serial.println(" cm");
  if (cm > 0 && cm < 10) {
    tone(BUZ, 1500);
    delay(100);
  } else if (cm < 100) {
    tone(BUZ, 1000, 60);
    delay(map(cm, 10, 100, 80, 600));
  } else {
    noTone(BUZ);
    delay(200);
  }
}
`),
 ex('Servo knob','A potentiometer sets the angle of a servo motor.',1,()=>({parts:[UNO(40,300),{id:'servo1',type:'servo',name:'Servo1',x:420,y:110,r:0,a:{}},{id:'pot1',type:'pot',name:'Pot1',x:150,y:120,r:0,a:{}}],
   wires:[W('servo1:GND','uno1:GND.2',BK),W('servo1:V+','uno1:5V',RD),W('servo1:PWM','uno1:9',OR),W('pot1:GND','uno1:GND.1',BK),W('pot1:VCC','uno1:3.3V',RD),W('pot1:SIG','uno1:A0',YE)]}),
`#include <Servo.h>
// Pot on A0 → servo angle on pin 9
Servo arm;

void setup() {
  arm.attach(9);
  Serial.begin(9600);
}

void loop() {
  int knob = analogRead(A0);
  int angle = map(knob, 0, 675, 0, 180);   // pot runs from 3.3 V
  angle = constrain(angle, 0, 180);
  arm.write(angle);
  Serial.print("Angle: "); Serial.println(angle);
  delay(30);
}
`),
 ex('LCD hello & counter','Print text and a running counter on a 16×2 I2C LCD.',1,()=>({parts:[UNO(40,300),{id:'lcd1',type:'lcd',name:'LCD1',x:340,y:60,r:0,a:{pins:'i2c'}}],
   wires:[W('lcd1:GND','uno1:GND.2',BK),W('lcd1:VCC','uno1:5V',RD),W('lcd1:SDA','uno1:A4',BL),W('lcd1:SCL','uno1:A5',YE)]}),
`#include <Wire.h>
#include <LiquidCrystal_I2C.h>
// LCD: SDA → A4, SCL → A5
LiquidCrystal_I2C lcd(0x27, 16, 2);
int count = 0;

void setup() {
  lcd.init();
  lcd.backlight();
  lcd.setCursor(0, 0);
  lcd.print("Hi, Electrofly!");
}

void loop() {
  lcd.setCursor(0, 1);
  lcd.print("Count: ");
  lcd.print(count);
  count++;
  delay(1000);
}
`),
 ex('NeoPixel rainbow','12 addressable RGB LEDs cycling through a rainbow.',1,()=>({parts:[UNO(40,300),{id:'ring1',type:'ring',name:'Ring1',x:380,y:40,r:0,a:{pixels:'12'}}],
   wires:[W('ring1:GND','uno1:GND.2',BK),W('ring1:VCC','uno1:5V',RD),W('ring1:DIN','uno1:6',G)]}),
`#include <Adafruit_NeoPixel.h>
// NeoPixel ring: DIN → pin 6
#define PIN 6
#define COUNT 12
Adafruit_NeoPixel ring(COUNT, PIN, NEO_GRB + NEO_KHZ800);

void setup() {
  ring.begin();
  ring.setBrightness(120);
}

void loop() {
  for (long hue = 0; hue < 65536; hue += 1024) {
    for (int i = 0; i < COUNT; i++) {
      long h = hue + (long)i * 65536 / COUNT;
      ring.setPixelColor(i, ring.ColorHSV(h % 65536, 255, 255));
    }
    ring.show();
    delay(20);
  }
}
`),
 ex('Automatic night light','A light sensor turns an LED on when it gets dark.',1,()=>{const a=ledOnBB(1,'white',16,G,'9');return{parts:[UNO(),BBP('bb1',330,60),{id:'ldr1',type:'ldr',name:'LDR1',x:120,y:60,r:0,a:{}},...a.parts],
   wires:[...a.wires,W('bb1:tn1','uno1:GND.1',BK),W('ldr1:VCC','uno1:5V',RD),W('ldr1:GND','uno1:GND.2',BK),W('ldr1:AO','uno1:A0',YE)]}},
`// Night light: LDR module AO → A0, LED on pin 9
const int THRESHOLD = 600;   // higher reading = darker

void setup() {
  pinMode(9, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int dark = analogRead(A0);
  Serial.print("Light sensor: "); Serial.println(dark);
  digitalWrite(9, dark > THRESHOLD ? HIGH : LOW);
  delay(200);
}
`),
 ex('Weather station','DHT22 temperature & humidity shown on an LCD and in Serial.',2,()=>({parts:[UNO(40,300),{id:'dht1',type:'dht',name:'DHT1',x:180,y:60,r:0,a:{}},{id:'lcd1',type:'lcd',name:'LCD1',x:360,y:60,r:0,a:{pins:'i2c'}}],
   wires:[W('dht1:VCC','uno1:5V',RD),W('dht1:GND','uno1:GND.1',BK),W('dht1:SDA','uno1:2',G),W('lcd1:GND','uno1:GND.2',BK),W('lcd1:VCC','uno1:5V',RD),W('lcd1:SDA','uno1:A4',BL),W('lcd1:SCL','uno1:A5',YE)]}),
`#include <DHT.h>
#include <LiquidCrystal_I2C.h>
// DHT22 data → pin 2, LCD on I2C (A4/A5)
DHT dht(2, DHT22);
LiquidCrystal_I2C lcd(0x27, 16, 2);

void setup() {
  dht.begin();
  lcd.init();
  lcd.backlight();
  Serial.begin(9600);
}

void loop() {
  float t = dht.readTemperature();
  float h = dht.readHumidity();
  lcd.setCursor(0, 0);
  lcd.print("Temp: "); lcd.print(t, 1); lcd.print(" C  ");
  lcd.setCursor(0, 1);
  lcd.print("Humidity: "); lcd.print(h, 0); lcd.print("%  ");
  Serial.print(t); Serial.print(" C, "); Serial.print(h); Serial.println(" %");
  delay(2000);
}
`),
 ex('Motion alarm','PIR sensor triggers a buzzer and an LED when motion is detected.',2,()=>{const a=ledOnBB(1,'red',20,RD,'13');return{parts:[UNO(),BBP('bb1',330,60),{id:'pir1',type:'pir',name:'PIR1',x:150,y:50,r:0,a:{}},{id:'buz1',type:'buz',name:'Buzzer1',x:30,y:70,r:0,a:{}},...a.parts],
   wires:[...a.wires,W('bb1:tn1','uno1:GND.1',BK),W('pir1:VCC','uno1:5V',RD),W('pir1:GND','uno1:GND.2',BK),W('pir1:OUT','uno1:2',YE),W('buz1:2','uno1:8',G),W('buz1:1','uno1:GND.3',BK)]}},
`// PIR OUT → pin 2, buzzer → pin 8, LED → pin 13
void setup() {
  pinMode(2, INPUT);
  pinMode(13, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  if (digitalRead(2) == HIGH) {
    Serial.println("Motion detected!");
    for (int i = 0; i < 3; i++) {
      digitalWrite(13, HIGH); tone(8, 2000); delay(150);
      digitalWrite(13, LOW);  noTone(8);     delay(150);
    }
  } else {
    digitalWrite(13, LOW);
    delay(100);
  }
}
`)];
function openExample(i){const x=EX[i];const b=x.build();uidReset();loadProject({id:uid(),name:x.n,parts:b.parts,wires:b.wires,code:x.code,updated:Date.now()});closeModal();openCode(true);toast(`“${x.n}” opened — press Start Simulation.`)}
function uidReset(){}

/* ================= INIT ================= */
function init(){
  const v=$('#stView');if(!v||v.dataset.ready)return;v.dataset.ready=1;
  // palette
  const groups=[...new Set(CAT.map(c=>c.g))];
  $('#stPal').innerHTML=`<input type="search" id="stFind" placeholder="Search parts" aria-label="Search parts">`+groups.map(g=>`<div class="st-pg" data-g="${g}"><h4>${g}</h4>${CAT.filter(c=>c.g===g).map(c=>`<button class="st-pp" draggable="true" data-add="${c.k}" title="${esc(c.d)}"><span class="st-pt" data-thumb="${c.k}"></span><span>${esc(c.n)}</span></button>`).join('')}</div>`).join('');
  // thumbnails: real part drawings, scaled down
  thumbs();
  $('#stFind').oninput=e=>{const q=e.target.value.toLowerCase();document.querySelectorAll('.st-pp').forEach(b=>b.hidden=q&&!b.textContent.toLowerCase().includes(q));document.querySelectorAll('.st-pg').forEach(g=>g.hidden=![...g.querySelectorAll('.st-pp')].some(b=>!b.hidden))};
  const cv=$('#stCanvas');
  cv.addEventListener('pointerdown',e=>{if(mode==='edit'&&!(e.target.closest&&e.target.closest('.st-zoom,.st-insp')))e.stopPropagation();onDown(e)},{capture:true});
  for(const t of['mousedown','mouseup','click','touchstart'])cv.addEventListener(t,e=>{if(mode==='edit'&&e.target.closest&&e.target.closest('.st-part'))e.stopPropagation()},{capture:true});window.addEventListener('pointermove',onMove);window.addEventListener('pointerup',onUp);cv.addEventListener('wheel',onWheel,{passive:false});cv.addEventListener('dblclick',onDbl);cv.addEventListener('contextmenu',e=>e.preventDefault());
  document.addEventListener('keydown',onKey);
  cv.addEventListener('dragover',e=>{e.preventDefault()});cv.addEventListener('drop',e=>{e.preventDefault();const k=e.dataTransfer.getData('text/efs');if(k&&CK[k]&&mode==='edit'){const[x,y]=toWorld(e);addPart(k,x,y)}});
  document.addEventListener('dragstart',e=>{const b=e.target.closest&&e.target.closest('[data-add]');if(b)e.dataTransfer.setData('text/efs',b.dataset.add)});
  document.addEventListener('click',e=>{const t=e.target;if(!t.closest)return;
    const add=t.closest('[data-add]');if(add){if(mode==='sim'){toast('Stop the simulation to add parts.');return}const c=cv.getBoundingClientRect();const[x,y]=[(c.width/2-view.x)/view.z,(c.height/2-view.y)/view.z];addPart(add.dataset.add,x,y,true);if(window.innerWidth<900)$('#stWB').classList.remove('palopen');return}
    const act=t.closest('[data-act]');if(act&&act.closest('#stInsp')){const a=act.dataset.act;if(a==='del')delSel();if(a==='rot')rotSel();if(a==='desel'){sel=null;selWire=null;renderAll()}return}
    const wc=t.closest('[data-wc]');if(wc){const w=proj.wires.find(x=>x.id===selWire);if(w){snapshot();w.color=wc.dataset.wc;renderAll();saveSoon()}return}
    const ex=t.closest('[data-ex]');if(ex){openExample(+ex.dataset.ex);return}
    const so=t.closest('[data-sopen]');if(so){const p=LS.get('efs_p_'+so.dataset.sopen);if(p){loadProject(JSON.parse(p));closeModal()}return}
    const sd=t.closest('[data-sdup]');if(sd){const p=LS.get('efs_p_'+sd.dataset.sdup);if(p){const o=JSON.parse(p);o.id=uid();o.name=o.name+' (copy)';loadProject(o);saveNow();projectsModal()}return}
    const sx=t.closest('[data-sdel]');if(sx){const id=sx.dataset.sdel;if(confirmDel===id){LS.del('efs_p_'+id);LS.set('efs_list',JSON.stringify(listProjects().filter(x=>x.id!==id)));confirmDel=null;if(proj.id===id)loadProject(newProject());projectsModal()}else{confirmDel=id;sx.textContent='Tap again to delete';sx.classList.add('st-danger')}return}
    const sm=t.closest('[data-sm]');if(sm){const a=sm.dataset.sm;
      if(a==='new'){loadProject(newProject());closeModal();toast('New project ready — add parts from the left.')}
      if(a==='export'){saveNow();download(safeName(proj.name)+'.json',JSON.stringify(proj,null,1),'application/json')}
      if(a==='ino')download(safeName(proj.name)+'.ino',$('#stCode').value,'text/plain');
      if(a==='import')$('#stFile').click();
      if(a==='copy'){const ta=$('.st-share');ta.select();try{navigator.clipboard.writeText(ta.value).then(()=>toast('Link copied.'),()=>{document.execCommand('copy');toast('Link copied.')})}catch(err){document.execCommand('copy');toast('Link copied.')}}
      return}
    if(t.closest('[data-smclose]')||t.id==='stM'){closeModal();return}
    const pir=t.closest('[data-pir]');if(pir&&S){const c=S.ctl[pir.dataset.pir]=S.ctl[pir.dataset.pir]||{};c.motion=!c.motion;controls();return}
    const tgb=t.closest('[data-tog]');if(tgb&&S){const c=S.ctl[tgb.dataset.tog]=S.ctl[tgb.dataset.tog]||{};c[tgb.dataset.k]=!c[tgb.dataset.k];controls();return}
  });
  document.addEventListener('pointerdown',e=>{const j=e.target.closest&&e.target.closest('[data-joyp]');if(j&&S){(S.ctl[j.dataset.joyp]=S.ctl[j.dataset.joyp]||{}).press=1;const up=()=>{S&&((S.ctl[j.dataset.joyp]||{}).press=0);window.removeEventListener('pointerup',up)};window.addEventListener('pointerup',up)}});
  document.addEventListener('input',e=>{const t=e.target;if(t.dataset&&t.dataset.rid&&S){(S.ctl[t.dataset.rid]=S.ctl[t.dataset.rid]||{})[t.dataset.rk]=+t.value;const b=document.querySelector(`[data-rv="${t.dataset.rid}-${t.dataset.rk}"]`);if(b)b.textContent=t.value+' '+t.dataset.u}
    if(t.dataset&&t.dataset.opt){const part=proj.parts.find(p=>p.id===sel);if(part){snapshot();part.a=part.a||{};part.a[t.dataset.opt]=t.value;if((t.dataset.opt==='pixels'||t.dataset.opt==='common')&&els[part.id]){els[part.id].remove();delete els[part.id]}renderAll();saveSoon()}}});
  $('#stFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const o=JSON.parse(await f.text());if(!o.parts||!o.wires)throw 0;o.id=uid();loadProject(o);closeModal();toast('Project opened.')}catch(err){toast('That file is not a Circuit Studio project.',1)}e.target.value=''};
  $('#stRun').onclick=toggleRun;$('#stRot').onclick=rotSel;$('#stDel').onclick=delSel;$('#stUndo').onclick=undo;$('#stRedo').onclick=redo;
  $('#stProjects').onclick=projectsModal;$('#stExamples').onclick=examplesModal;$('#stShare').onclick=share;
  $('#stCodeBtn').onclick=()=>openCode($('#stWB').classList.contains('noside'));
  $('#stPalBtn').onclick=()=>{$('#stWB').classList.toggle('palopen');requestAnimationFrame(thumbs)};
  $('#stZin').onclick=()=>{const c=cv.getBoundingClientRect();zoomAt(c.width/2,c.height/2,1.2)};$('#stZout').onclick=()=>{const c=cv.getBoundingClientRect();zoomAt(c.width/2,c.height/2,1/1.2)};$('#stZfit').onclick=fitView;
  $('#stName').oninput=e=>{proj.name=e.target.value||'My circuit';saveSoon()};
  $('#stSnd').onclick=()=>{if(!S&&!S0)S0={ctl:{},soundOn:true};const o=S||S0;o.soundOn=!o.soundOn;$('#stSnd').textContent=o.soundOn?'Sound on':'Sound off'};
  const ta=$('#stCode');ta.addEventListener('input',()=>{proj.code=ta.value;if(errLine)showErr('');renderCode();saveSoon()});ta.addEventListener('scroll',syncScroll);
  ta.addEventListener('keydown',e=>{if(e.key==='Tab'){e.preventDefault();const s=ta.selectionStart,en=ta.selectionEnd;ta.setRangeText('  ',s,en,'end');ta.dispatchEvent(new Event('input'))}
    if(e.key==='Enter'){const s=ta.selectionStart;const line=ta.value.slice(0,s).split('\n').pop();let ind=(line.match(/^\s*/)||[''])[0];if(/\{\s*$/.test(line))ind+='  ';e.preventDefault();ta.setRangeText('\n'+ind,s,ta.selectionEnd,'end');ta.dispatchEvent(new Event('input'))}});
  $('#stClr').onclick=()=>{if(S){S.ser='';S.serDirty=1}$('#stSer').textContent=''};
  const send=()=>{const i=$('#stSerIn');if(S&&S.prog){S.prog.rt.serIn+=i.value+'\n'}else toast('Start the simulation to send data.');i.value=''};
  $('#stSend').onclick=send;$('#stSerIn').addEventListener('keydown',e=>{if(e.key==='Enter')send()});
  let lastW=0;new ResizeObserver(()=>{if(proj&&Math.abs(cv.clientWidth-lastW)>40){lastW=cv.clientWidth;fitView();thumbs()}}).observe(cv);
  // first project
  let p=null;const cur=LS.get('efs_cur');if(cur){try{p=JSON.parse(LS.get('efs_p_'+cur))}catch(e){}}
  loadProject(p||(()=>{const x=EX[0].build();return{id:uid(),name:'My first circuit',parts:x.parts,wires:x.wires,code:EX[0].code,updated:Date.now()}})());
  openCode(window.innerWidth>=1100);
}
let confirmDel=null;
function thumbs(){for(const c of CAT){const box=document.querySelector(`[data-thumb="${c.k}"]`);if(!box||box.dataset.done)continue;if(!box.offsetWidth)continue;
  let e=box.firstChild;if(!e){if(c.el==='bb'){e=document.createElement('div');e.innerHTML=bbSVG();e._w=BBG.w;e._h=BBG.h}else if(c.el==='svg'){const d=PARTSVG[c.svg];e=document.createElement('div');e.innerHTML=d.svg();e._w=d.w;e._h=d.h}else{e=document.createElement(c.el);for(const[k,v]of Object.entries(c.a||{}))e.setAttribute(k,v)}
    e.style.cssText='position:absolute;left:0;top:0;transform-origin:0 0;pointer-events:none';box.appendChild(e)}
  requestAnimationFrame(()=>{const w=e._w||e.offsetWidth,h=e._h||e.offsetHeight;if(!w||!h)return;const k=Math.min(46/w,40/h,1.2);e.style.transform=`translate(${(46-w*k)/2}px,${(40-h*k)/2}px) scale(${k})`;box.dataset.done=1})}}
async function openShared(hash){try{const p=await unpackShare(hash);init();loadProject(p);saveNow();toast(`Opened “${p.name}” — it is now saved in your projects.`);history.replaceState(null,'','#studio')}catch(e){init();toast('This share link could not be opened.',1)}}
window.EFSTUDIO_API={CAT,CK,BRDS,isBoard,boardPart,boardId,BINFO,init,loadProject,newProject,saveNow,listProjects,LS,uid,toast,openCode,renderAll,fitView,
  get proj(){return proj},get mode(){return mode},get S(){return S},start(){if(mode!=='sim')start()},stop(){if(mode==='sim')stop()},share,packShare,unpackShare,download,safeName,pinsOf,size,
  compileCheck(code){try{ARD.compile(code,boardId());return null}catch(e){return{msg:e.message,line:e.line}}},showErr,
  setCode(c){const ta=$('#stCode');ta.value=c;proj.code=c;showErr('');renderCode();saveSoon()},getCode(){return $('#stCode').value},
  serial(){return S?S.ser:''},examples:()=>EX,openExample,nets(){return buildNets().net},pinLabel,snapshotNow(){snapshot()},setName(n){proj.name=n;updateTitle();saveSoon()},
  get view(){return view},closeModal};
window.EFSTUDIO={ready:true,show(){const h=location.hash;if(h.startsWith('#studio=')){openShared(h.slice(8));return}init();requestAnimationFrame(()=>{renderAll()})},hide(){if(mode==='sim')stop()},
  dbg:{get proj(){return proj},scr(ref){const q=pinPos(ref);const r=$('#stCanvas').getBoundingClientRect();return q?[r.left+view.x+q[0]*view.z,r.top+view.y+q[1]*view.z]:null},get S(){return S},get mode(){return mode}}};

/* ================= Code in Verse: send this circuit to Electrofly Verse ================= */
function circuitMap(){
  const N=buildNets(),bp=boardPart(),bid=boardId(),brd=BRDS[bid],lab={};
  if(bp&&brd)for(const pp of pinsOf(bp)){const n=pp.name;if(/^GND|^AGND/.test(n))continue;const g=brd.pin(n);if(g<0)continue;
    let l=n.replace(/\.\d+$/,'');if(bid==='esp32')l=String(g);if(bid==='pico')l=(g>=26&&g<=28)?'A'+(g-26):String(g);
    const r=N.net(bp.id+':'+n);if(!lab[r])lab[r]=l}
  const res=proj.parts.filter(p=>p.type==='res');
  const via=k=>{const r=N.net(k);if(lab[r])return lab[r];
    for(const rp of res){const ps=pinsOf(rp).map(q=>rp.id+':'+q.name);const i=ps.findIndex(x=>N.net(x)===r);if(i>-1){const o=ps[1-i];if(o&&lab[N.net(o)])return lab[N.net(o)]}}
    return null};
  const parts=proj.parts.filter(p=>!isBoard(p.type)&&!['bb','res','bat9','bat4'].includes(p.type)).map(p=>{const pins={};
    for(const q of pinsOf(p)){const l=via(p.id+':'+q.name);if(l)pins[q.name]=l}
    return{type:p.type,name:(CK[p.type]&&CK[p.type].n)||p.type,a:p.a||{},pins}});
  return{board:bid,parts,code:($('#stCode')||{}).value||proj.code||'',title:proj.name||'My circuit'}}
function toVerse(){
  if(!boardPart()){toast('Add a board (Arduino, ESP32 or Pico) to your circuit first.',1);return}
  try{saveNow()}catch(e){}
  const d=Object.assign({type:'efl-circuit',at:Date.now()},circuitMap());
  try{if(window.parent!==window&&window.parent.LAB){window.parent.postMessage(d,location.origin);return}}catch(e){}
  try{localStorage.setItem('efverse:handoff',JSON.stringify(d))}catch(e){}
  const url=/(^|\.)verse\./.test(location.hostname)?location.origin+'/':location.origin+'/verse/';
  const w=window.open(url,'_blank');if(!w)location.href=url;
  toast('Opening your circuit in Electrofly Verse…')}
(function addVerseBtn(){const s=document.getElementById('stShare');if(!s){setTimeout(addVerseBtn,600);return}
  if(document.getElementById('stVerse'))return;
  const b=document.createElement('button');b.className='wbb';b.id='stVerse';b.type='button';b.textContent='Code in Verse';
  b.title='Open this circuit in Electrofly Verse with ready blocks for every part';b.style.cssText='border-color:#16A34A;color:#15803d;font-weight:800';
  b.addEventListener('click',toVerse);s.parentNode.insertBefore(b,s)})();
try{window.EFSTUDIO_API.circuitMap=circuitMap;window.EFSTUDIO_API.toVerse=toVerse}catch(e){}

})();
