// Electrofly Learn Lab — AVR (Arduino UNO) emulator glue around avr8js (MIT, Uri Shaked)
import {CPU,avrInstruction,AVRTimer,timer0Config,timer1Config,timer2Config,AVRIOPort,portBConfig,portCConfig,portDConfig,AVRUSART,usart0Config,AVRTWI,twiConfig,AVRSPI,spiConfig,AVRADC,adcConfig,PinState} from 'https://cdn.jsdelivr.net/npm/avr8js@0.21.1/+esm';
const F=16e6;
function loadHex(src){const fl=new Uint8Array(0x8000);let hi=0;for(const ln of src.split(/\r?\n/)){if(ln[0]!==':')continue;const n=parseInt(ln.substr(1,2),16),a=parseInt(ln.substr(3,4),16),t=parseInt(ln.substr(7,2),16);if(t===4){hi=parseInt(ln.substr(9,4),16)<<16;continue}if(t!==0)continue;for(let i=0;i<n;i++)fl[hi+a+i]=parseInt(ln.substr(9+i*2,2),16)}return new Uint16Array(fl.buffer)}

export class Uno{
  constructor(hex){
    const c=this.cpu=new CPU(loadHex(hex));
    new AVRTimer(c,timer0Config);new AVRTimer(c,timer1Config);new AVRTimer(c,timer2Config);
    this.B=new AVRIOPort(c,portBConfig);this.C=new AVRIOPort(c,portCConfig);this.D=new AVRIOPort(c,portDConfig);
    this.usart=new AVRUSART(c,usart0Config,F);this.twi=new AVRTWI(c,twiConfig,F);this.spi=new AVRSPI(c,spiConfig,F);this.adc=new AVRADC(c,adcConfig);
    this.watch={};this.last={};this.i2c={};this.serial=()=>{};
    this.usart.onByteTransmit=b=>this.serial(String.fromCharCode(b));
    for(const[P,base,cnt]of[[this.D,0,8],[this.B,8,6],[this.C,14,6]])P.addListener(()=>this._chg(P,base,cnt));
    for(let ch=0;ch<8;ch++)this.adc.channelValues[ch]=0;
    const self=this,twi=this.twi;let cur=null;
    twi.eventHandler={start(){twi.completeStart()},stop(){cur&&cur.stop&&cur.stop();cur=null;twi.completeStop()},
      connectToSlave(a,w){cur=self.i2c[a]||null;cur&&cur.connect&&cur.connect(w);twi.completeConnect(!!cur)},
      writeByte(v){twi.completeWrite(cur?cur.write(v)!==false:false)},readByte(ack){twi.completeRead(cur&&cur.read?cur.read(ack)&255:0xff)}};
  }
  pp(n){return n<8?[this.D,n]:n<14?[this.B,n-8]:[this.C,n-14]}
  mode(n){const[P,b]=this.pp(n);return P.pinState(b)}
  high(n){return this.mode(n)===PinState.High}
  isOut(n){const m=this.mode(n);return m===PinState.High||m===PinState.Low}
  set(n,v){const[P,b]=this.pp(n);P.setPin(b,!!v)}
  on(n,cb){(this.watch[n]=this.watch[n]||[]).push(cb);this.last[n]=this.mode(n)}
  _chg(P,base,cnt){for(let b=0;b<cnt;b++){const n=base+b,w=this.watch[n];if(!w)continue;const m=P.pinState(b);if(m!==this.last[n]){const o=this.last[n];this.last[n]=m;for(const cb of w)cb(m===PinState.High,m,o,this.cpu.cycles)}}}
  analog(ch,v){this.adc.channelValues[ch]=Math.max(0,Math.min(5,v))}
  after(us,fn){this.cpu.addClockEvent(fn,Math.max(1,Math.round(us*16)))}
  get us(){return this.cpu.cycles/16}
  run(cycles){const c=this.cpu,end=c.cycles+cycles;while(c.cycles<end){avrInstruction(c);c.tick()}}
}
export {PinState};

/* duty cycle of a pin since last read (PWM brightness / motor speed) */
export class Duty{constructor(u,n){this.u=u;this.hi=u.high(n);this.t=u.cpu.cycles;this.t0=this.t;this.acc=0;u.on(n,h=>{const now=u.cpu.cycles;if(this.hi)this.acc+=now-this.t;this.t=now;this.hi=h})}
  read(){const now=this.u.cpu.cycles;if(this.hi)this.acc+=now-this.t;this.t=now;const s=now-this.t0,d=s>0?this.acc/s:(this.hi?1:0);this.acc=0;this.t0=now;return Math.max(0,Math.min(1,d))}}
/* pulse width in µs (servo) */
export class Pulse{constructor(u,n){this.us=0;this.seen=-1e12;let r=0;u.on(n,(h,m,o,cy)=>{if(h)r=cy;else if(r){const w=(cy-r)/16;if(w>300&&w<3000){this.us=w;this.seen=cy}}})}}
/* square-wave frequency (tone) */
export class Freq{constructor(u,n){this.u=u;this.hz=0;this.seen=-1e12;let last=0;u.on(n,(h,m,o,cy)=>{if(!h)return;if(last){const p=cy-last;if(p>200&&p<400000)this.hz=F/p}last=cy;this.seen=cy})}
  active(){return this.u.cpu.cycles-this.seen<F*0.03}}

/* HC-SR04 */
export function hcsr04(u,trig,echo,getCm){let r=0;u.set(echo,0);u.on(trig,(h,m,o,cy)=>{if(h){r=cy;return}if(!r||cy-r<8*16)return;r=0;const cm=Math.max(2,getCm());const dur=cm>400?38000:cm*58.3;u.after(450,()=>{u.set(echo,1);u.after(dur,()=>u.set(echo,0))})})}

/* DHT11 / DHT22 single-wire */
export function dht(u,pin,type,get){let lowAt=0,busy=false;u.set(pin,1);
  u.on(pin,(h,m,o,cy)=>{if(m===PinState.Low){lowAt=cy;return}
    if(!u.isOut(pin)&&o===PinState.Low&&lowAt&&cy-lowAt>16000&&!busy){busy=true;const{t,h:hu}=get();let b;
      if(type===11){const ti=Math.floor(t),td=Math.round((t-ti)*10);b=[Math.round(hu),0,ti,td]}else{const H=Math.round(hu*10),T=Math.round(Math.abs(t)*10)|(t<0?0x8000:0);b=[H>>8,H&255,T>>8,T&255]}
      b.push((b[0]+b[1]+b[2]+b[3])&255);const seq=[[0,80],[1,80]];for(const by of b)for(let i=7;i>=0;i--){seq.push([0,50]);seq.push([1,(by>>i)&1?70:26])}seq.push([0,50]);seq.push([1,1]);
      let i=0;const step=()=>{if(i>=seq.length){busy=false;u.set(pin,1);return}const[v,d]=seq[i++];u.set(pin,v);u.after(d,step)};u.after(30,step)}})}

/* WS2812 NeoPixel decoder */
export function neopixel(u,pin,n){const px=new Array(n).fill(0).map(()=>[0,0,0]);let rise=0,fall=0,bits=0,acc=0,idx=0;
  u.on(pin,(h,m,o,cy)=>{if(h){if(cy-fall>800){bits=0;acc=0;idx=0}rise=cy}else{fall=cy;if(!rise)return;acc=(acc<<1)|((cy-rise)>8?1:0);if(++bits===24){if(idx<n)px[idx]=[(acc>>8)&255,(acc>>16)&255,acc&255];idx++;bits=0;acc=0}}});return px}

/* 4-phase stepper (Stepper.h 4-wire) */
export function stepper(u,pins){const pat=['1010','0110','0101','1001'];let ph=-1,steps=0;const upd=()=>{const s=pins.map(p=>u.high(p)?1:0).join(''),i=pat.indexOf(s);if(i<0)return;if(ph>=0){const d=(i-ph+4)%4;if(d===1)steps++;else if(d===3)steps--}ph=i};pins.forEach(p=>u.on(p,upd));return{get steps(){return steps}}}

/* matrix keypad: rows INPUT_PULLUP, columns driven LOW one at a time */
export function keypad(u,rows,cols){const pressed=new Set();const upd=()=>{rows.forEach((r,ri)=>{let low=false;cols.forEach((c,ci)=>{if(pressed.has(ri+','+ci)&&u.mode(c)===PinState.Low)low=true});u.set(r,!low)})};cols.forEach(c=>u.on(c,upd));rows.forEach(r=>u.set(r,1));return{press(r,c){pressed.add(r+','+c);upd()},release(r,c){pressed.delete(r+','+c);upd()}}}

/* PCF8574 + HD44780 16x2 / 20x4 */
export function lcdI2C(cols,rows){const ram=new Uint8Array(128).fill(32);let addr=0,eight=true,hiNib=-1,last=0,inc=1;const st={on:true,cursor:false,blink:false,backlight:true,dirty:true};
  const cmd=v=>{if(v&0x80){addr=v&0x7f}else if(v&0x40){}else if(v&0x20){if(!(v&0x10))eight=false}else if(v&0x10){}else if(v&0x08){st.on=!!(v&4);st.cursor=!!(v&2);st.blink=!!(v&1)}else if(v&0x04){inc=v&2?1:-1}else if(v&0x02){addr=0}else if(v&0x01){ram.fill(32);addr=0}st.dirty=true};
  const data=v=>{ram[addr&0x7f]=v;addr=(addr+inc)&0x7f;st.dirty=true};
  const latch=(rs,nib)=>{if(eight){if(!rs)cmd(nib<<4);return}if(hiNib<0){hiNib=nib;return}const v=(hiNib<<4)|nib;hiNib=-1;rs?data(v):cmd(v)};
  const offs=[0,0x40,cols,0x40+cols];
  return{st,write(v){st.backlight=!!(v&8);if((last&4)&&!(v&4))latch(v&1,(v>>4)&15);last=v;return true},
    chars(){const out=new Uint8Array(cols*rows);for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)out[r*cols+c]=st.on?ram[offs[r]+c]:32;return out},
    cur(){let a=addr,r=0;for(let i=0;i<rows;i++)if(a>=offs[i]&&a<offs[i]+cols)r=i;return[a-offs[r],r]}}}

/* SSD1306 128x64 I2C */
export function ssd1306(){const fb=new Uint8Array(1024);let ctrl=-1,cmdArgs=[],need=0,curCmd=0,c0=0,c1=127,p0=0,p1=7,col=0,page=0;const st={on:false,dirty:true,invert:false};
  const AR={0x20:1,0x21:2,0x22:2,0x81:1,0xA8:1,0xD3:1,0xD5:1,0xD9:1,0xDA:1,0xDB:1,0x8D:1,0x26:6,0x27:6,0x29:5,0x2A:5,0xA3:2};
  const exec=(c,a)=>{if(c===0x21){c0=a[0]&127;c1=a[1]&127;col=c0}else if(c===0x22){p0=a[0]&7;p1=a[1]&7;page=p0}else if(c===0xAF)st.on=true;else if(c===0xAE)st.on=false;else if(c===0xA7)st.invert=true;else if(c===0xA6)st.invert=false;else if(c>=0xB0&&c<=0xB7)page=c&7;st.dirty=true};
  return{st,fb,connect(){ctrl=-1},write(v){if(ctrl<0){ctrl=v;return true}if(ctrl&0x40){fb[page*128+col]=v;if(++col>c1){col=c0;if(++page>p1)page=p0}st.dirty=true;return true}
    if(need){cmdArgs.push(v);if(--need===0)exec(curCmd,cmdArgs);return true}curCmd=v;cmdArgs=[];need=AR[v]||0;if(!need)exec(v,[]);return true}}}

/* MPU6050 register model */
export function mpu6050(){const R=new Uint8Array(128);R[0x75]=0x68;R[0x6B]=0x40;let ptr=0,first=true;const st={ax:0,ay:0,az:1,gx:0,gy:0,gz:0,t:28};
  const w16=(a,v)=>{v=Math.max(-32768,Math.min(32767,Math.round(v)));R[a]=(v>>8)&255;R[a+1]=v&255};
  const upd=()=>{const ar=16384>>((R[0x1C]>>3)&3),gr=131/(1<<((R[0x1B]>>3)&3));w16(0x3B,st.ax*ar);w16(0x3D,st.ay*ar);w16(0x3F,st.az*ar);w16(0x41,(st.t-36.53)*340);w16(0x43,st.gx*gr);w16(0x45,st.gy*gr);w16(0x47,st.gz*gr)};
  return{st,connect(){first=true},write(v){if(first){ptr=v;first=false;return true}R[ptr]=(ptr===0x6B&&(v&0x80))?0x40:(ptr===0x68?0:v);ptr=(ptr+1)&127;return true},read(){upd();const v=R[ptr];ptr=(ptr+1)&127;return v}}}

/* MFRC522 over SPI with one virtual MIFARE card */
function crcA(bytes){let c=0x6363;for(const b0 of bytes){let b=(b0^(c&255))&255;b=(b^(b<<4))&255;c=((c>>8)^(b<<8)^(b<<3)^(b>>4))&0xffff}return[c&255,c>>8]}
export function rc522(u,ss,uid){const R=new Uint8Array(64);R[0x37]=0x92;let fifo=[],state='idle',addr=0,isRead=false;const card={present:false,halted:false,uid};
  const respond=bytes=>{fifo=bytes.slice();R[0x04]|=0x30;R[0x06]=0;R[0x0C]&=~7};
  const timeout=()=>{fifo=[];R[0x04]|=0x01};
  const transceive=()=>{const f=fifo.slice();fifo=[];const c=f[0];
    if((c===0x26||c===0x52)&&f.length===1){if(card.present&&(!card.halted||c===0x52))respond([0x04,0x00]);else timeout();return}
    if(c===0x93&&f[1]===0x20&&card.present){const u4=card.uid;respond([...u4,u4[0]^u4[1]^u4[2]^u4[3]]);return}
    if(c===0x93&&f[1]===0x70&&card.present){respond([0x08,...crcA([0x08])]);return}
    if(c===0x50){card.halted=true;timeout();return}timeout()};
  const wr=(a,v)=>{if(a===0x09){fifo.push(v);return}if(a===0x0A){if(v&0x80)fifo=[];return}
    if(a===0x01){const cmd=v&15;if(cmd===0x0F){R.fill(0,0,0x37);fifo=[];R[0x01]=0;return}if(cmd===0x03){const c=crcA(fifo);R[0x22]=c[0];R[0x21]=c[1];R[0x05]|=0x04;R[0x01]=0;return}R[0x01]=v;return}
    if(a===0x04){if(v&0x80)R[4]|=v&0x7f;else R[4]&=~(v&0x7f);return}if(a===0x05){if(v&0x80)R[5]|=v&0x7f;else R[5]&=~(v&0x7f);return}
    R[a]=v;if(a===0x0D&&(v&0x80)&&(R[0x01]&15)===0x0C)transceive()};
  const rd=a=>{if(a===0x09)return fifo.length?fifo.shift():0;if(a===0x0A)return fifo.length;if(a===0x01)return R[1]&0x0f;return R[a]};
  u.on(ss,h=>{if(!h)state='addr'});
  u.spi.onByte=b=>{let out=0;if(!u.high(ss)){if(state==='addr'){addr=(b>>1)&0x3f;isRead=!!(b&0x80);state='data'}else if(isRead){out=rd(addr);if(b&0x80)addr=(b>>1)&0x3f}else wr(addr,b)}u.cpu.addClockEvent(()=>u.spi.completeTransfer(out),u.spi.transferCycles)};
  return card}
window.EFAVR={Uno,Duty,Pulse,Freq,hcsr04,dht,neopixel,stepper,keypad,lcdI2C,ssd1306,mpu6050,rc522,PinState};
