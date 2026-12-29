/* Electrofly Circuit Studio — template library. Every template is written once and adapted to each board it fits
   (Arduino Uno, Nano, Mega 2560, ESP32 DevKit V1, Raspberry Pi Pico). Wiring is direct (no breadboard) and laid out automatically. */
(function(){
'use strict';
const R=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const BD={
 uno:{id:'uno',name:'Arduino Uno',D:[2,3,4,5,6,7,8,9,10,11,12,13],PWM:[3,5,6,9,10,11],AN:R(14,19),pn:g=>g<14?String(g):'A'+(g-14),ac:g=>g>=14?'A'+(g-14):String(g),V5:'5V',V3:'3.3V',GND:['GND.1','GND.2','GND.3'],SDA:'A4',SCL:'A5',adc:1023,baud:9600,led:13,servo:'Servo.h'},
 nano:{id:'nano',name:'Arduino Nano',D:[2,3,4,5,6,7,8,9,10,11,12,13],PWM:[3,5,6,9,10,11],AN:R(14,21),pn:g=>g<14?String(g):'A'+(g-14),ac:g=>g>=14?'A'+(g-14):String(g),V5:'5V',V3:'3.3V',GND:['GND.1','GND.2'],SDA:'A4',SCL:'A5',adc:1023,baud:9600,led:13,servo:'Servo.h'},
 mega:{id:'mega',name:'Arduino Mega',D:[...R(2,13),...R(22,53)],PWM:R(2,13),AN:R(54,69),pn:g=>g<54?String(g):'A'+(g-54),ac:g=>g>=54?'A'+(g-54):String(g),V5:'5V',V3:'3.3V',GND:['GND.1','GND.2','GND.3','GND.4','GND.5'],SDA:'SDA',SCL:'SCL',adc:1023,baud:9600,led:13,servo:'Servo.h'},
 esp32:{id:'esp32',name:'ESP32',D:[13,12,14,27,26,25,33,32,15,2,4,5,18,19,23],PWM:[13,12,14,27,26,25,33,32,15,2,4,5,18,19,23],AN:[34,35,32,33,36,39],pn:g=>({1:'TX0',3:'RX0',17:'TX2',16:'RX2',36:'VP',39:'VN'})[g]||'D'+g,ac:g=>String(g),V5:'VIN',V3:'3V3',GND:['GND.1','GND.2'],SDA:'D21',SCL:'D22',adc:4095,baud:115200,led:2,servo:'ESP32Servo.h'},
 pico:{id:'pico',name:'Pico',D:[15,14,13,12,11,10,9,8,7,6,3,2,16,17,18,19,20,21,22],PWM:[15,14,13,12,11,10,9,8,7,6,3,2,16,17,18,19,20,21,22],AN:[26,27,28],pn:g=>'GP'+g,ac:g=>({26:'A0',27:'A1',28:'A2'})[g]||String(g),V5:'VBUS',V3:'3V3',GND:['GND.1','GND.2','GND.3','GND.4','GND.5','GND.6','GND.7'],SDA:'GP4',SCL:'GP5',adc:1023,baud:115200,led:25,servo:'Servo.h'}};
const ALL=['uno','nano','mega','esp32','pico'];
const T=[];
// tiny builder used by each template
function K(B){let gi=0;const parts=[],conns=[];const used=new Set();
  const k={B,parts,conns,
    G(){return'B:'+B.GND[(gi++)%B.GND.length]},V5:'B:'+B.V5,V3:'B:'+B.V3,
    pin(i){const g=B.D[i];if(g==null)throw new Error('not enough pins');used.add(g);return g},
    pwm(i){const g=B.PWM[i];if(g==null)throw new Error('not enough pwm');used.add(g);return g},
    an(i){const g=B.AN[i];if(g==null)throw new Error('not enough analog');used.add(g);return g},
    P(g){return'B:'+B.pn(g)},
    add(id,type,a){parts.push([id,type,a||{}]);return id},
    c(a,b){conns.push([a,b])},
    led(n,color,g){k.add('r'+n,'res',{value:'220'});k.add('led'+n,'led',{color});k.c(k.P(g),'r'+n+':1');k.c('r'+n+':2','led'+n+':A');k.c('led'+n+':C',k.G())},
    pow(id,vcc='VCC',gnd='GND',v){k.c(id+':'+vcc,v||k.V5);k.c(id+':'+gnd,k.G())},
    i2c(id,sda='SDA',scl='SCL'){k.c(id+':'+sda,'B:'+B.SDA);k.c(id+':'+scl,'B:'+B.SCL)},
    btn(n,g){k.add('btn'+n,'btn',{color:['red','green','blue','yellow'][n%4]});k.c(k.P(g),'btn'+n+':1.l');k.c('btn'+n+':2.l',k.G())}};
  return k}
function tp(key,t,d,cat,lvl,boards,fn){T.push({key,t,d,cat,lvl,boards:boards||ALL,fn})}
const hdr=(B,t)=>`// ${t}\n// Electrofly Circuit Studio · ${B.name}\n`;
const ser=B=>`Serial.begin(${B.baud});`;

/* ================= BASICS ================= */
tp('blink','Blink the built-in LED','The first program everyone writes: the on-board LED blinks once a second.','Basics',0,ALL,k=>{const B=k.B;return hdr(B,'Blink the built-in LED')+`
void setup() {
  pinMode(LED_BUILTIN, OUTPUT);
  ${ser(B)}
}

void loop() {
  digitalWrite(LED_BUILTIN, HIGH);
  Serial.println("LED on");
  delay(1000);
  digitalWrite(LED_BUILTIN, LOW);
  Serial.println("LED off");
  delay(1000);
}
`});
tp('blink-led','Blink an LED','An LED with a 220 Ω resistor blinks on a digital pin.','Basics',0,ALL,k=>{const g=k.pin(0);k.led(1,'red',g);return hdr(k.B,'Blink an LED')+`
const int LED = ${g};

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  digitalWrite(LED, HIGH);
  delay(500);
  digitalWrite(LED, LOW);
  delay(500);
}
`});
tp('traffic','Traffic light','Red, yellow and green LEDs run a real traffic-light sequence.','Basics',0,ALL,k=>{const r=k.pin(0),y=k.pin(1),g=k.pin(2);k.led(1,'red',r);k.led(2,'yellow',y);k.led(3,'green',g);return hdr(k.B,'Traffic light')+`
const int RED = ${r}, YELLOW = ${y}, GREEN = ${g};

void light(int pin, int ms, const char* name) {
  digitalWrite(RED, LOW); digitalWrite(YELLOW, LOW); digitalWrite(GREEN, LOW);
  digitalWrite(pin, HIGH);
  Serial.println(name);
  delay(ms);
}

void setup() {
  pinMode(RED, OUTPUT); pinMode(YELLOW, OUTPUT); pinMode(GREEN, OUTPUT);
  ${ser(k.B)}
}

void loop() {
  light(GREEN, 3000, "GO");
  light(YELLOW, 1000, "SLOW DOWN");
  light(RED, 3000, "STOP");
}
`});
tp('button-led','Button lights an LED','Hold the button and the LED turns on (uses INPUT_PULLUP, no extra resistor).','Basics',0,ALL,k=>{const b=k.pin(0),l=k.pin(1);k.btn(1,b);k.led(1,'green',l);return hdr(k.B,'Button lights an LED')+`
const int BUTTON = ${b};
const int LED = ${l};

void setup() {
  pinMode(BUTTON, INPUT_PULLUP);   // pressed = LOW
  pinMode(LED, OUTPUT);
  ${ser(k.B)}
}

void loop() {
  bool pressed = digitalRead(BUTTON) == LOW;
  digitalWrite(LED, pressed ? HIGH : LOW);
  if (pressed) Serial.println("Button pressed!");
  delay(50);
}
`});
tp('toggle','Push-button toggle','Each press switches the LED on or off, with debounce.','Basics',1,ALL,k=>{const b=k.pin(0),l=k.pin(1);k.btn(1,b);k.led(1,'blue',l);return hdr(k.B,'Push-button toggle')+`
const int BUTTON = ${b};
const int LED = ${l};
bool ledOn = false;
int lastState = HIGH;

void setup() {
  pinMode(BUTTON, INPUT_PULLUP);
  pinMode(LED, OUTPUT);
  ${ser(k.B)}
}

void loop() {
  int state = digitalRead(BUTTON);
  if (lastState == HIGH && state == LOW) {   // just pressed
    ledOn = !ledOn;
    digitalWrite(LED, ledOn);
    Serial.println(ledOn ? "ON" : "OFF");
    delay(40);                                // debounce
  }
  lastState = state;
}
`});
tp('fade','Breathing LED (PWM)','The LED fades in and out smoothly with analogWrite().','Basics',0,ALL,k=>{const g=k.pwm(0);k.led(1,'yellow',g);return hdr(k.B,'Breathing LED')+`
const int LED = ${g};   // PWM pin

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  for (int b = 0; b <= 255; b += 5) { analogWrite(LED, b); delay(15); }
  for (int b = 255; b >= 0; b -= 5) { analogWrite(LED, b); delay(15); }
}
`});
tp('dimmer','Potentiometer LED dimmer','Turn the knob to set the LED brightness.','Basics',0,ALL,k=>{const B=k.B,a=k.an(0),l=k.pwm(1);k.add('pot1','pot');k.pow('pot1','VCC','GND',B.id==='esp32'||B.id==='pico'?k.V3:k.V5);k.c('pot1:SIG',k.P(a));k.led(1,'orange',l);return hdr(B,'Potentiometer LED dimmer')+`
const int KNOB = ${B.ac(a)};
const int LED = ${l};

void setup() {
  pinMode(LED, OUTPUT);
  ${ser(B)}
}

void loop() {
  int raw = analogRead(KNOB);                 // 0 – ${B.adc}
  int level = map(raw, 0, ${B.adc}, 0, 255);
  analogWrite(LED, level);
  Serial.print("Knob: "); Serial.print(raw);
  Serial.print("  Brightness: "); Serial.println(level);
  delay(100);
}
`});
tp('rgb','RGB colour mixer','A potentiometer sweeps an RGB LED through the colour wheel.','Basics',1,ALL,k=>{const B=k.B,a=k.an(0),r=k.pwm(0),g=k.pwm(1),b=k.pwm(2);k.add('pot1','pot');k.pow('pot1','VCC','GND',B.id==='esp32'||B.id==='pico'?k.V3:k.V5);k.c('pot1:SIG',k.P(a));
  k.add('rgb1','rgb');['R','G','B'].forEach((c,i)=>{k.add('r'+(i+1),'res',{value:'220'});k.c(k.P([r,g,b][i]),'r'+(i+1)+':1');k.c('r'+(i+1)+':2','rgb1:'+c)});k.c('rgb1:COM',k.G());return hdr(B,'RGB colour mixer')+`
const int KNOB = ${B.ac(a)};
const int R = ${r}, G = ${g}, B = ${b};

void setup() {
  pinMode(R, OUTPUT); pinMode(G, OUTPUT); pinMode(B, OUTPUT);
  ${ser(B)}
}

void loop() {
  int hue = map(analogRead(KNOB), 0, ${B.adc}, 0, 359);
  int red = 0, green = 0, blue = 0;
  if (hue < 120)      { red = map(hue, 0, 119, 255, 0);  green = 255 - red; }
  else if (hue < 240) { green = map(hue, 120, 239, 255, 0); blue = 255 - green; }
  else                { blue = map(hue, 240, 359, 255, 0); red = 255 - blue; }
  analogWrite(R, red); analogWrite(G, green); analogWrite(B, blue);
  Serial.print("Hue: "); Serial.println(hue);
  delay(50);
}
`});
tp('chaser','LED chaser','Six LEDs light one after another, back and forth.','Basics',1,ALL,k=>{const ps=[0,1,2,3,4,5].map(i=>k.pin(i));const cols=['red','orange','yellow','green','blue','white'];ps.forEach((g,i)=>k.led(i+1,cols[i],g));return hdr(k.B,'LED chaser')+`
const int LEDS[] = {${ps.join(', ')}};
const int COUNT = 6;

void setup() {
  for (int i = 0; i < COUNT; i++) pinMode(LEDS[i], OUTPUT);
}

void loop() {
  for (int i = 0; i < COUNT; i++) { digitalWrite(LEDS[i], HIGH); delay(90); digitalWrite(LEDS[i], LOW); }
  for (int i = COUNT - 2; i > 0; i--) { digitalWrite(LEDS[i], HIGH); delay(90); digitalWrite(LEDS[i], LOW); }
}
`});
tp('melody','Buzzer melody','A piezo buzzer plays a tune with tone().','Basics',0,ALL,k=>{const g=k.pin(0);k.add('buz1','buz');k.c('buz1:2',k.P(g));k.c('buz1:1',k.G());return hdr(k.B,'Buzzer melody')+`
const int BUZZER = ${g};
int notes[]  = {262, 294, 330, 349, 392, 440, 494, 523};
int beats[]  = {1, 1, 1, 1, 1, 1, 1, 2};

void setup() {
  ${ser(k.B)}
}

void loop() {
  for (int i = 0; i < 8; i++) {
    tone(BUZZER, notes[i]);
    Serial.print("Note: "); Serial.println(notes[i]);
    delay(250 * beats[i]);
    noTone(BUZZER);
    delay(40);
  }
  delay(1000);
}
`});
tp('reaction','Reaction-time game','Wait for the LED, then press the button as fast as you can.','Basics',1,ALL,k=>{const b=k.pin(0),l=k.pin(1),z=k.pin(2);k.btn(1,b);k.led(1,'red',l);k.add('buz1','buz');k.c('buz1:2',k.P(z));k.c('buz1:1',k.G());return hdr(k.B,'Reaction-time game')+`
const int BUTTON = ${b}, LED = ${l}, BUZZER = ${z};

void setup() {
  pinMode(BUTTON, INPUT_PULLUP);
  pinMode(LED, OUTPUT);
  ${ser(k.B)}
  Serial.println("Press the button as soon as the LED lights up!");
}

void loop() {
  delay(random(1500, 4000));
  digitalWrite(LED, HIGH);
  tone(BUZZER, 1000, 80);
  unsigned long start = millis();
  while (digitalRead(BUTTON) == HIGH) {
    if (millis() - start > 5000) break;
  }
  unsigned long t = millis() - start;
  digitalWrite(LED, LOW);
  Serial.print("Your reaction time: "); Serial.print(t); Serial.println(" ms");
  delay(1500);
}
`});

/* ================= SENSORS ================= */
tp('night-lamp','Night lamp (light sensor)','A lamp that turns on in the dark — the LDR reads the light level.','Sensors',0,ALL,k=>{const B=k.B,a=k.an(0),l=k.pin(0);k.add('ldr1','ldr');k.pow('ldr1');k.c('ldr1:AO',k.P(a));k.led(1,'white',l);return hdr(B,'Night lamp')+`
const int LDR = ${B.ac(a)};
const int LAMP = ${l};
const int DARK = ${Math.round(B.adc*0.55)};   // higher reading = darker

void setup() {
  pinMode(LAMP, OUTPUT);
  ${ser(B)}
}

void loop() {
  int dark = analogRead(LDR);
  Serial.print("Darkness: "); Serial.println(dark);
  digitalWrite(LAMP, dark > DARK ? HIGH : LOW);
  delay(200);
}
`});
tp('parking','Car parking sensor','Ultrasonic sensor + buzzer: the beeps get faster as you get closer.','Sensors',1,ALL,k=>{const t=k.pin(0),e=k.pin(1),z=k.pin(2);k.add('hc1','hc');k.pow('hc1');k.c('hc1:TRIG',k.P(t));k.c('hc1:ECHO',k.P(e));k.add('buz1','buz');k.c('buz1:2',k.P(z));k.c('buz1:1',k.G());return hdr(k.B,'Car parking sensor')+`
const int TRIG = ${t}, ECHO = ${e}, BUZZER = ${z};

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
  ${ser(k.B)}
}

void loop() {
  float cm = readCm();
  Serial.print("Distance: "); Serial.print(cm); Serial.println(" cm");
  if (cm > 0 && cm < 10) { tone(BUZZER, 1500); delay(100); }
  else if (cm < 100)    { tone(BUZZER, 1000, 60); delay(map(cm, 10, 100, 80, 600)); }
  else                  { noTone(BUZZER); delay(200); }
}
`});
tp('distance-lcd','Distance meter on LCD','HC-SR04 distance shown on a 16×2 I2C LCD.','Sensors',1,ALL,k=>{const t=k.pin(0),e=k.pin(1);k.add('hc1','hc');k.pow('hc1');k.c('hc1:TRIG',k.P(t));k.c('hc1:ECHO',k.P(e));k.add('lcd1','lcd',{pins:'i2c'});k.pow('lcd1');k.i2c('lcd1');return hdr(k.B,'Distance meter on LCD')+`
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
LiquidCrystal_I2C lcd(0x27, 16, 2);
const int TRIG = ${t}, ECHO = ${e};

void setup() {
  pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT);
  lcd.init(); lcd.backlight();
  lcd.setCursor(0, 0); lcd.print("Distance meter");
}

void loop() {
  digitalWrite(TRIG, LOW); delayMicroseconds(2);
  digitalWrite(TRIG, HIGH); delayMicroseconds(10); digitalWrite(TRIG, LOW);
  float cm = pulseIn(ECHO, HIGH, 30000) * 0.0343 / 2;
  lcd.setCursor(0, 1);
  lcd.print(cm, 1); lcd.print(" cm        ");
  delay(300);
}
`});
tp('weather','Weather station','DHT22 temperature and humidity on an LCD and in Serial.','Sensors',1,ALL,k=>{const d=k.pin(0);k.add('dht1','dht');k.pow('dht1');k.c('dht1:SDA',k.P(d));k.add('lcd1','lcd',{pins:'i2c'});k.pow('lcd1');k.i2c('lcd1');return hdr(k.B,'Weather station')+`
#include <DHT.h>
#include <LiquidCrystal_I2C.h>
DHT dht(${d}, DHT22);
LiquidCrystal_I2C lcd(0x27, 16, 2);

void setup() {
  dht.begin();
  lcd.init(); lcd.backlight();
  ${ser(k.B)}
}

void loop() {
  float t = dht.readTemperature();
  float h = dht.readHumidity();
  lcd.setCursor(0, 0); lcd.print("Temp: "); lcd.print(t, 1); lcd.print(" C   ");
  lcd.setCursor(0, 1); lcd.print("Humidity: "); lcd.print(h, 0); lcd.print("%  ");
  Serial.print(t); Serial.print(" C, "); Serial.print(h); Serial.println(" %");
  delay(2000);
}
`});
tp('oled-thermo','OLED thermometer','DHT22 readings drawn on a 128×64 OLED with a bar.','Sensors',1,ALL,k=>{const d=k.pin(0);k.add('dht1','dht');k.pow('dht1');k.c('dht1:SDA',k.P(d));k.add('oled1','oled');k.pow('oled1','VIN','GND');k.i2c('oled1','DATA','CLK');return hdr(k.B,'OLED thermometer')+`
#include <Wire.h>
#include <Adafruit_SSD1306.h>
#include <DHT.h>
Adafruit_SSD1306 display(128, 64, &Wire, -1);
DHT dht(${d}, DHT22);

void setup() {
  ${ser(k.B)}
  dht.begin();
  if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) { Serial.println("OLED not found"); for (;;); }
}

void loop() {
  float t = dht.readTemperature();
  float h = dht.readHumidity();
  display.clearDisplay();
  display.setTextColor(SSD1306_WHITE);
  display.setTextSize(1); display.setCursor(0, 0); display.println("Electrofly Weather");
  display.setTextSize(2); display.setCursor(0, 16); display.print(t, 1); display.println(" C");
  display.setTextSize(1); display.setCursor(0, 38); display.print("Humidity "); display.print(h, 0); display.println("%");
  display.drawRect(0, 52, 128, 10, SSD1306_WHITE);
  display.fillRect(2, 54, map(h, 0, 100, 0, 124), 6, SSD1306_WHITE);
  display.display();
  delay(1000);
}
`});
tp('motion-alarm','Motion alarm','A PIR sensor triggers a buzzer and a flashing LED.','Sensors',1,ALL,k=>{const s=k.pin(0),z=k.pin(1),l=k.pin(2);k.add('pir1','pir');k.pow('pir1');k.c('pir1:OUT',k.P(s));k.add('buz1','buz');k.c('buz1:2',k.P(z));k.c('buz1:1',k.G());k.led(1,'red',l);return hdr(k.B,'Motion alarm')+`
const int PIR = ${s}, BUZZER = ${z}, LED = ${l};

void setup() {
  pinMode(PIR, INPUT);
  pinMode(LED, OUTPUT);
  ${ser(k.B)}
}

void loop() {
  if (digitalRead(PIR) == HIGH) {
    Serial.println("Motion detected!");
    for (int i = 0; i < 3; i++) {
      digitalWrite(LED, HIGH); tone(BUZZER, 2000); delay(150);
      digitalWrite(LED, LOW);  noTone(BUZZER);    delay(150);
    }
  } else {
    delay(100);
  }
}
`});
tp('fire-alarm','Fire alarm','A flame sensor sounds the alarm when it sees fire.','Sensors',1,ALL,k=>{const B=k.B,a=k.an(0),z=k.pin(0),l=k.pin(1);k.add('fl1','flame');k.pow('fl1');k.c('fl1:AOUT',k.P(a));k.add('buz1','buz');k.c('buz1:2',k.P(z));k.c('buz1:1',k.G());k.led(1,'red',l);return hdr(B,'Fire alarm')+`
const int FLAME = ${B.ac(a)};     // lower reading = more flame
const int BUZZER = ${z}, LED = ${l};

void setup() {
  pinMode(LED, OUTPUT);
  ${ser(B)}
}

void loop() {
  int v = analogRead(FLAME);
  Serial.print("Flame sensor: "); Serial.println(v);
  if (v < ${Math.round(B.adc*0.5)}) {
    digitalWrite(LED, HIGH); tone(BUZZER, 2500); delay(200);
    digitalWrite(LED, LOW);  tone(BUZZER, 1800); delay(200);
  } else {
    noTone(BUZZER); digitalWrite(LED, LOW); delay(200);
  }
}
`});
tp('gas-alarm','Gas leak alarm','MQ-2 gas sensor with a warning LED and buzzer.','Sensors',1,ALL,k=>{const B=k.B,a=k.an(0),z=k.pin(0),gl=k.pin(1),rl=k.pin(2);k.add('gas1','gas');k.pow('gas1');k.c('gas1:AOUT',k.P(a));k.add('buz1','buz');k.c('buz1:2',k.P(z));k.c('buz1:1',k.G());k.led(1,'green',gl);k.led(2,'red',rl);return hdr(B,'Gas leak alarm')+`
const int GAS = ${B.ac(a)};
const int BUZZER = ${z}, SAFE = ${gl}, DANGER = ${rl};
const int LIMIT = ${Math.round(B.adc*0.45)};

void setup() {
  pinMode(SAFE, OUTPUT); pinMode(DANGER, OUTPUT);
  ${ser(B)}
}

void loop() {
  int level = analogRead(GAS);
  Serial.print("Gas level: "); Serial.println(level);
  bool leak = level > LIMIT;
  digitalWrite(SAFE, !leak);
  digitalWrite(DANGER, leak);
  if (leak) tone(BUZZER, 3000, 150); else noTone(BUZZER);
  delay(300);
}
`});
tp('plant','Plant watering monitor','Soil moisture sensor tells you when the plant is thirsty.','Sensors',0,ALL,k=>{const B=k.B,a=k.an(0),l=k.pin(0),g=k.pin(1);k.add('soil1','soil');k.pow('soil1');k.c('soil1:AO',k.P(a));k.led(1,'red',l);k.led(2,'green',g);return hdr(B,'Plant watering monitor')+`
const int SOIL = ${B.ac(a)};      // high reading = dry soil
const int THIRSTY = ${l}, HAPPY = ${g};

void setup() {
  pinMode(THIRSTY, OUTPUT); pinMode(HAPPY, OUTPUT);
  ${ser(B)}
}

void loop() {
  int dry = analogRead(SOIL);
  int moisture = map(dry, ${B.adc}, 0, 0, 100);
  Serial.print("Moisture: "); Serial.print(moisture); Serial.println(" %");
  digitalWrite(THIRSTY, moisture < 40);
  digitalWrite(HAPPY, moisture >= 40);
  delay(500);
}
`});
tp('water-tank','Water tank level','Water level sensor drives three LEDs: low, half, full.','Sensors',1,ALL,k=>{const B=k.B,a=k.an(0),l1=k.pin(0),l2=k.pin(1),l3=k.pin(2);k.add('wl1','water');k.c('wl1:+',B.id==='esp32'||B.id==='pico'?k.V3:k.V5);k.c('wl1:-',k.G());k.c('wl1:S',k.P(a));k.led(1,'red',l1);k.led(2,'yellow',l2);k.led(3,'green',l3);return hdr(B,'Water tank level')+`
const int SENSOR = ${B.ac(a)};
const int LOW_LED = ${l1}, HALF_LED = ${l2}, FULL_LED = ${l3};

void setup() {
  pinMode(LOW_LED, OUTPUT); pinMode(HALF_LED, OUTPUT); pinMode(FULL_LED, OUTPUT);
  ${ser(B)}
}

void loop() {
  int level = map(analogRead(SENSOR), 0, ${Math.round(B.adc*0.82)}, 0, 100);
  Serial.print("Water: "); Serial.print(level); Serial.println(" %");
  digitalWrite(LOW_LED, level > 5);
  digitalWrite(HALF_LED, level > 45);
  digitalWrite(FULL_LED, level > 85);
  delay(300);
}
`});
tp('clap','Clap switch','Clap (a loud sound) to switch the light on and off.','Sensors',1,ALL,k=>{const s=k.pin(0),l=k.pin(1);k.add('snd1','sound');k.pow('snd1');k.c('snd1:DOUT',k.P(s));k.led(1,'white',l);return hdr(k.B,'Clap switch')+`
const int MIC = ${s};    // DOUT goes HIGH on a loud sound
const int LAMP = ${l};
bool on = false;

void setup() {
  pinMode(MIC, INPUT);
  pinMode(LAMP, OUTPUT);
  ${ser(k.B)}
}

void loop() {
  if (digitalRead(MIC) == HIGH) {
    on = !on;
    digitalWrite(LAMP, on);
    Serial.println(on ? "Clap! Light ON" : "Clap! Light OFF");
    delay(600);   // ignore the echo of the same clap
  }
}
`});
tp('heart','Heart-rate monitor','Counts heart beats and shows BPM in Serial (open the Serial Monitor).','Sensors',2,ALL,k=>{const B=k.B,a=k.an(0),l=k.pin(0);k.add('hb1','heart');k.pow('hb1');k.c('hb1:OUT',k.P(a));k.led(1,'red',l);return hdr(B,'Heart-rate monitor')+`
const int PULSE = ${B.ac(a)};
const int LED = ${l};
const int THRESH = ${Math.round(B.adc*0.6)};
bool high = false;
unsigned long lastBeat = 0;

void setup() {
  pinMode(LED, OUTPUT);
  ${ser(B)}
}

void loop() {
  int v = analogRead(PULSE);
  if (v > THRESH && !high) {
    high = true;
    unsigned long now = millis();
    if (lastBeat > 0) {
      int bpm = 60000 / (now - lastBeat);
      Serial.print("BPM: "); Serial.println(bpm);
    }
    lastBeat = now;
    digitalWrite(LED, HIGH);
  }
  if (v < THRESH - 50) { high = false; digitalWrite(LED, LOW); }
  delay(5);
}
`});
tp('tilt-alarm','Tilt alarm','A tilt switch beeps when something is knocked over.','Sensors',0,ALL,k=>{const s=k.pin(0),z=k.pin(1);k.add('tl1','tilt');k.pow('tl1');k.c('tl1:OUT',k.P(s));k.add('buz1','buz');k.c('buz1:2',k.P(z));k.c('buz1:1',k.G());return hdr(k.B,'Tilt alarm')+`
const int TILT = ${s}, BUZZER = ${z};

void setup() {
  pinMode(TILT, INPUT);
  ${ser(k.B)}
}

void loop() {
  if (digitalRead(TILT) == HIGH) { Serial.println("Tilted!"); tone(BUZZER, 1200, 200); delay(300); }
  else { noTone(BUZZER); delay(50); }
}
`});
tp('touch-lamp','Touch lamp','Touch the pad to turn the lamp on or off.','Sensors',0,ALL,k=>{const s=k.pin(0),l=k.pin(1);k.add('tc1','touch');k.pow('tc1');k.c('tc1:SIG',k.P(s));k.led(1,'yellow',l);return hdr(k.B,'Touch lamp')+`
const int PAD = ${s}, LAMP = ${l};
bool on = false;
int last = LOW;

void setup() {
  pinMode(PAD, INPUT);
  pinMode(LAMP, OUTPUT);
  ${ser(k.B)}
}

void loop() {
  int now = digitalRead(PAD);
  if (now == HIGH && last == LOW) { on = !on; digitalWrite(LAMP, on); Serial.println(on ? "Lamp ON" : "Lamp OFF"); }
  last = now;
  delay(20);
}
`});
tp('obstacle','Obstacle detector','An IR obstacle sensor beeps when something comes close (robot bumper).','Sensors',0,ALL,k=>{const s=k.pin(0),z=k.pin(1),l=k.pin(2);k.add('ir1','irobs');k.pow('ir1');k.c('ir1:OUT',k.P(s));k.add('buz1','buz');k.c('buz1:2',k.P(z));k.c('buz1:1',k.G());k.led(1,'red',l);return hdr(k.B,'Obstacle detector')+`
const int SENSOR = ${s};   // LOW = obstacle
const int BUZZER = ${z}, LED = ${l};

void setup() {
  pinMode(SENSOR, INPUT);
  pinMode(LED, OUTPUT);
  ${ser(k.B)}
}

void loop() {
  bool blocked = digitalRead(SENSOR) == LOW;
  digitalWrite(LED, blocked);
  if (blocked) { tone(BUZZER, 900, 80); Serial.println("Obstacle!"); }
  delay(150);
}
`});
tp('lm35','LM35 thermometer','Read temperature from an LM35 (10 mV per °C).','Sensors',0,['uno','nano','mega'],k=>{const B=k.B,a=k.an(0);k.add('lm1','lm35');k.pow('lm1');k.c('lm1:OUT',k.P(a));return hdr(B,'LM35 thermometer')+`
const int SENSOR = ${B.ac(a)};

void setup() {
  ${ser(B)}
}

void loop() {
  int raw = analogRead(SENSOR);
  float volts = raw * 5.0 / 1023.0;
  float celsius = volts * 100.0;
  Serial.print("Temperature: "); Serial.print(celsius, 1); Serial.println(" C");
  delay(1000);
}
`});
tp('scale','Digital weighing scale','HX711 load-cell amplifier with the weight on an LCD.','Sensors',2,ALL,k=>{const dt=k.pin(0),sck=k.pin(1);k.add('hx1','hx711');k.pow('hx1');k.c('hx1:DT',k.P(dt));k.c('hx1:SCK',k.P(sck));k.add('lcd1','lcd',{pins:'i2c'});k.pow('lcd1');k.i2c('lcd1');return hdr(k.B,'Digital weighing scale')+`
#include <HX711.h>
#include <LiquidCrystal_I2C.h>
HX711 scale;
LiquidCrystal_I2C lcd(0x27, 16, 2);
const int DT = ${dt}, SCK_PIN = ${sck};

void setup() {
  ${ser(k.B)}
  lcd.init(); lcd.backlight();
  scale.begin(DT, SCK_PIN);
  scale.set_scale(420.0);   // calibration factor
  scale.tare();             // zero with nothing on it
  lcd.print("Scale ready");
}

void loop() {
  float grams = scale.get_units(5);
  lcd.setCursor(0, 1);
  lcd.print(grams, 0); lcd.print(" g          ");
  Serial.print("Weight: "); Serial.print(grams, 1); Serial.println(" g");
  delay(500);
}
`});
tp('tilt-meter','Tilt meter (MPU6050)','Shows the tilt angles from an MPU6050 on an OLED.','Sensors',2,ALL,k=>{k.add('mpu1','mpu');k.pow('mpu1');k.i2c('mpu1');k.add('oled1','oled');k.pow('oled1','VIN','GND');k.i2c('oled1','DATA','CLK');return hdr(k.B,'Tilt meter')+`
#include <Wire.h>
#include <MPU6050_light.h>
#include <Adafruit_SSD1306.h>
MPU6050 mpu(Wire);
Adafruit_SSD1306 display(128, 64, &Wire, -1);

void setup() {
  ${ser(k.B)}
  Wire.begin();
  mpu.begin();
  mpu.calcOffsets();
  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
}

void loop() {
  mpu.update();
  float x = mpu.getAngleX(), y = mpu.getAngleY();
  display.clearDisplay();
  display.setTextColor(SSD1306_WHITE);
  display.setTextSize(1); display.setCursor(0, 0); display.println("Tilt meter");
  display.setTextSize(2); display.setCursor(0, 16); display.print("X "); display.println(x, 0);
  display.setCursor(0, 40); display.print("Y "); display.println(y, 0);
  display.drawCircle(104, 40, 18, SSD1306_WHITE);
  display.fillCircle(104 + constrain(y, -45, 45) * 16 / 45, 40 - constrain(x, -45, 45) * 16 / 45, 4, SSD1306_WHITE);
  display.display();
  Serial.print("X: "); Serial.print(x); Serial.print("  Y: "); Serial.println(y);
  delay(100);
}
`});

/* ================= DISPLAYS ================= */
tp('lcd-hello','LCD hello & counter','Text and a running counter on a 16×2 I2C LCD.','Displays',0,ALL,k=>{k.add('lcd1','lcd',{pins:'i2c'});k.pow('lcd1');k.i2c('lcd1');return hdr(k.B,'LCD hello & counter')+`
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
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
  lcd.print(count++);
  delay(1000);
}
`});
tp('lcd2004','20×4 LCD dashboard','Four lines of live data on a 20×4 I2C LCD.','Displays',1,ALL,k=>{k.add('lcd1','lcd4',{pins:'i2c'});k.pow('lcd1');k.i2c('lcd1');return hdr(k.B,'20×4 LCD dashboard')+`
#include <LiquidCrystal_I2C.h>
LiquidCrystal_I2C lcd(0x27, 20, 4);

void setup() {
  lcd.init(); lcd.backlight();
  lcd.setCursor(0, 0); lcd.print("Electrofly Tech");
  lcd.setCursor(0, 1); lcd.print("Circuit Studio");
}

void loop() {
  unsigned long s = millis() / 1000;
  lcd.setCursor(0, 2); lcd.print("Uptime: "); lcd.print(s); lcd.print(" s   ");
  lcd.setCursor(0, 3); lcd.print("Random: "); lcd.print(random(100, 999));
  delay(1000);
}
`});
tp('oled-demo','OLED graphics demo','Text, shapes and a bouncing ball on a 128×64 OLED.','Displays',1,ALL,k=>{k.add('oled1','oled');k.pow('oled1','VIN','GND');k.i2c('oled1','DATA','CLK');return hdr(k.B,'OLED graphics demo')+`
#include <Wire.h>
#include <Adafruit_SSD1306.h>
Adafruit_SSD1306 display(128, 64, &Wire, -1);
int x = 20, y = 30, dx = 3, dy = 2;

void setup() {
  ${ser(k.B)}
  if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) { for (;;); }
}

void loop() {
  display.clearDisplay();
  display.setTextSize(1);
  display.setTextColor(SSD1306_WHITE);
  display.setCursor(18, 0);
  display.println("ELECTROFLY");
  display.drawRect(0, 10, 128, 54, SSD1306_WHITE);
  display.fillCircle(x, y, 5, SSD1306_WHITE);
  display.display();
  x += dx; y += dy;
  if (x < 7 || x > 120) dx = -dx;
  if (y < 17 || y > 56) dy = -dy;
  delay(30);
}
`});
tp('seg7','7-segment counter','Counts 0 to 9 on a single 7-segment display.','Displays',1,ALL,k=>{const ps=[0,1,2,3,4,5,6].map(i=>k.pin(i));k.add('seg1','seg7',{common:'cathode',color:'red'});'ABCDEFG'.split('').forEach((s,i)=>{k.add('rs'+i,'res',{value:'220'});k.c(k.P(ps[i]),'rs'+i+':1');k.c('rs'+i+':2','seg1:'+s)});k.c('seg1:COM.1',k.G());return hdr(k.B,'7-segment counter')+`
// segment pins: A B C D E F G
const int SEG[7] = {${ps.join(', ')}};
const byte DIGITS[10] = {
  0b0111111, 0b0000110, 0b1011011, 0b1001111, 0b1100110,
  0b1101101, 0b1111101, 0b0000111, 0b1111111, 0b1101111 };

void show(int n) {
  for (int s = 0; s < 7; s++) digitalWrite(SEG[s], bitRead(DIGITS[n], s));
}

void setup() {
  for (int s = 0; s < 7; s++) pinMode(SEG[s], OUTPUT);
  ${ser(k.B)}
}

void loop() {
  for (int n = 0; n < 10; n++) { show(n); Serial.println(n); delay(800); }
}
`});
tp('ring','NeoPixel rainbow ring','12 addressable LEDs cycle through a rainbow.','Displays',0,ALL,k=>{const g=k.pin(0);k.add('ring1','ring',{pixels:'12'});k.pow('ring1');k.c('ring1:DIN',k.P(g));return hdr(k.B,'NeoPixel rainbow ring')+`
#include <Adafruit_NeoPixel.h>
#define PIN ${g}
#define COUNT 12
Adafruit_NeoPixel ring(COUNT, PIN, NEO_GRB + NEO_KHZ800);

void setup() {
  ring.begin();
  ring.setBrightness(120);
}

void loop() {
  for (long hue = 0; hue < 65536; hue += 1024) {
    for (int i = 0; i < COUNT; i++) ring.setPixelColor(i, ring.ColorHSV((hue + (long)i * 65536 / COUNT) % 65536, 255, 255));
    ring.show();
    delay(20);
  }
}
`});
tp('matrix','LED matrix smiley','An 8×8 NeoPixel matrix shows a smiley and a heart.','Displays',1,ALL,k=>{const g=k.pin(0);k.add('mx1','matrix',{rows:'8',cols:'8'});k.pow('mx1');k.c('mx1:DIN',k.P(g));return hdr(k.B,'LED matrix smiley')+`
#include <Adafruit_NeoPixel.h>
#define PIN ${g}
Adafruit_NeoPixel m(64, PIN, NEO_GRB + NEO_KHZ800);
const byte SMILE[8] = {0b00111100, 0b01000010, 0b10100101, 0b10000001, 0b10100101, 0b10011001, 0b01000010, 0b00111100};
const byte HEART[8] = {0b00000000, 0b01100110, 0b11111111, 0b11111111, 0b01111110, 0b00111100, 0b00011000, 0b00000000};

void draw(const byte img[], long color) {
  for (int r = 0; r < 8; r++)
    for (int c = 0; c < 8; c++)
      m.setPixelColor(r * 8 + c, bitRead(img[r], 7 - c) ? color : 0);
  m.show();
}

void setup() {
  m.begin();
  m.setBrightness(80);
}

void loop() {
  draw(SMILE, m.Color(255, 200, 0)); delay(1500);
  draw(HEART, m.Color(255, 0, 40));  delay(1500);
}
`});

/* ================= MOTORS ================= */
tp('servo-sweep','Servo sweep','A micro servo sweeps from 0° to 180° and back.','Motors',0,ALL,k=>{const B=k.B,g=k.pwm(0);k.add('servo1','servo');k.c('servo1:V+',k.V5);k.c('servo1:GND',k.G());k.c('servo1:PWM',k.P(g));return hdr(B,'Servo sweep')+`
#include <${B.servo}>
Servo arm;

void setup() {
  arm.attach(${g});
}

void loop() {
  for (int a = 0; a <= 180; a += 2) { arm.write(a); delay(15); }
  for (int a = 180; a >= 0; a -= 2) { arm.write(a); delay(15); }
}
`});
tp('servo-knob','Servo knob','A potentiometer sets the servo angle.','Motors',0,ALL,k=>{const B=k.B,a=k.an(0),g=k.pwm(0);k.add('pot1','pot');k.pow('pot1','VCC','GND',B.id==='esp32'||B.id==='pico'?k.V3:k.V5);k.c('pot1:SIG',k.P(a));k.add('servo1','servo');k.c('servo1:V+',k.V5);k.c('servo1:GND',k.G());k.c('servo1:PWM',k.P(g));return hdr(B,'Servo knob')+`
#include <${B.servo}>
Servo arm;
const int KNOB = ${B.ac(a)};

void setup() {
  arm.attach(${g});
  ${ser(B)}
}

void loop() {
  int angle = map(analogRead(KNOB), 0, ${B.adc}, 0, 180);
  arm.write(angle);
  Serial.print("Angle: "); Serial.println(angle);
  delay(20);
}
`});
tp('stepper','Stepper motor turns','A stepper motor turns a quarter turn at a time.','Motors',1,ALL,k=>{const p=[0,1,2,3].map(i=>k.pin(i));k.add('st1','stepper');k.c('st1:A-',k.P(p[0]));k.c('st1:A+',k.P(p[1]));k.c('st1:B+',k.P(p[2]));k.c('st1:B-',k.P(p[3]));return hdr(k.B,'Stepper motor turns')+`
#include <Stepper.h>
const int STEPS = 200;   // steps per revolution
Stepper motor(STEPS, ${p.join(', ')});

void setup() {
  motor.setSpeed(30);   // RPM
  ${ser(k.B)}
}

void loop() {
  Serial.println("Quarter turn clockwise");
  motor.step(50);
  delay(500);
  Serial.println("Quarter turn back");
  motor.step(-50);
  delay(500);
}
`});
tp('dc-motor','DC motor speed control','L298N driver: the pot sets speed, the button reverses direction.','Motors',2,ALL,k=>{const B=k.B,a=k.an(0),en=k.pwm(0),i1=k.pin(1),i2=k.pin(2),b=k.pin(3);
  if(new Set([en,i1,i2,b]).size<4)throw new Error('pins');k.add('drv1','l298n');k.add('mot1','motor');k.add('bat1','bat9');k.c('bat1:+','drv1:12V');k.c('bat1:-','drv1:GND');k.c('drv1:GND',k.G());
  k.c('drv1:ENA',k.P(en));k.c('drv1:IN1',k.P(i1));k.c('drv1:IN2',k.P(i2));k.c('drv1:OUT1','mot1:M1');k.c('drv1:OUT2','mot1:M2');
  k.add('pot1','pot');k.pow('pot1','VCC','GND',B.id==='esp32'||B.id==='pico'?k.V3:k.V5);k.c('pot1:SIG',k.P(a));k.btn(1,b);return hdr(B,'DC motor speed control')+`
const int ENA = ${en}, IN1 = ${i1}, IN2 = ${i2};
const int KNOB = ${B.ac(a)}, BUTTON = ${b};
bool forward = true;
int last = HIGH;

void setup() {
  pinMode(ENA, OUTPUT); pinMode(IN1, OUTPUT); pinMode(IN2, OUTPUT);
  pinMode(BUTTON, INPUT_PULLUP);
  ${ser(B)}
}

void loop() {
  int b = digitalRead(BUTTON);
  if (last == HIGH && b == LOW) { forward = !forward; Serial.println(forward ? "Forward" : "Reverse"); delay(40); }
  last = b;
  digitalWrite(IN1, forward ? HIGH : LOW);
  digitalWrite(IN2, forward ? LOW : HIGH);
  int speed = map(analogRead(KNOB), 0, ${B.adc}, 0, 255);
  analogWrite(ENA, speed);
  delay(20);
}
`});
tp('relay-lamp','Relay timer lamp','A relay switches a battery-powered lamp on for 3 s, off for 2 s.','Motors',1,ALL,k=>{const g=k.pin(0);k.add('rl1','relay');k.c('rl1:IN',k.P(g));k.pow('rl1');k.add('bat1','bat9');k.add('rl','res',{value:'470'});k.add('lamp','led',{color:'yellow'});k.c('bat1:+','rl1:COM');k.c('rl1:NO','rl:1');k.c('rl:2','lamp:A');k.c('lamp:C','bat1:-');return hdr(k.B,'Relay timer lamp')+`
const int RELAY = ${g};   // HIGH = relay on (COM → NO)

void setup() {
  pinMode(RELAY, OUTPUT);
  ${ser(k.B)}
}

void loop() {
  digitalWrite(RELAY, HIGH); Serial.println("Lamp ON");  delay(3000);
  digitalWrite(RELAY, LOW);  Serial.println("Lamp OFF"); delay(2000);
}
`});
tp('smart-fan','Smart fan','DHT22 temperature controls a fan motor speed through an L298N.','Motors',2,ALL,k=>{const d=k.pin(0),en=k.pwm(1),i1=k.pin(2),i2=k.pin(3);if(new Set([d,en,i1,i2]).size<4)throw new Error('pins');
  k.add('dht1','dht');k.pow('dht1');k.c('dht1:SDA',k.P(d));k.add('drv1','l298n');k.add('fan','motor');k.add('bat1','bat9');k.c('bat1:+','drv1:12V');k.c('bat1:-','drv1:GND');k.c('drv1:GND',k.G());
  k.c('drv1:ENA',k.P(en));k.c('drv1:IN1',k.P(i1));k.c('drv1:IN2',k.P(i2));k.c('drv1:OUT1','fan:M1');k.c('drv1:OUT2','fan:M2');return hdr(k.B,'Smart fan')+`
#include <DHT.h>
DHT dht(${d}, DHT22);
const int ENA = ${en}, IN1 = ${i1}, IN2 = ${i2};

void setup() {
  pinMode(ENA, OUTPUT); pinMode(IN1, OUTPUT); pinMode(IN2, OUTPUT);
  digitalWrite(IN1, HIGH); digitalWrite(IN2, LOW);
  dht.begin();
  ${ser(k.B)}
}

void loop() {
  float t = dht.readTemperature();
  int speed = 0;
  if (t > 25) speed = constrain(map(t, 25, 40, 90, 255), 90, 255);
  analogWrite(ENA, speed);
  Serial.print("Temp: "); Serial.print(t, 1); Serial.print(" C  Fan speed: "); Serial.println(speed);
  delay(1000);
}
`});

/* ================= INPUT ================= */
tp('keypad-lock','Keypad door lock','Type the PIN 1234 then # to open the servo lock; * clears.','Input',2,['uno','mega','esp32','pico'],k=>{const B=k.B;const rp=[0,1,2,3].map(i=>k.pin(i)),cp=[4,5,6,7].map(i=>k.pin(i)),sv=B.PWM.find(g=>!rp.includes(g)&&!cp.includes(g)&&g!==4&&g!==5&&g!==21&&g!==22);if(sv==null)throw new Error('pins');
  k.add('kp1','keypad');rp.forEach((g,i)=>k.c('kp1:R'+(i+1),k.P(g)));cp.forEach((g,i)=>k.c('kp1:C'+(i+1),k.P(g)));k.add('servo1','servo');k.c('servo1:V+',k.V5);k.c('servo1:GND',k.G());k.c('servo1:PWM',k.P(sv));k.add('lcd1','lcd',{pins:'i2c'});k.pow('lcd1');k.i2c('lcd1');return hdr(B,'Keypad door lock')+`
#include <Keypad.h>
#include <${B.servo}>
#include <LiquidCrystal_I2C.h>
const byte ROWS = 4, COLS = 4;
char keys[ROWS][COLS] = {
  {'1','2','3','A'},
  {'4','5','6','B'},
  {'7','8','9','C'},
  {'*','0','#','D'} };
byte rowPins[ROWS] = {${rp.join(', ')}};
byte colPins[COLS] = {${cp.join(', ')}};
Keypad keypad = Keypad(makeKeymap(keys), rowPins, colPins, ROWS, COLS);
Servo lock;
LiquidCrystal_I2C lcd(0x27, 16, 2);
String entered = "";
const String PIN = "1234";

void prompt() { lcd.clear(); lcd.print("Enter PIN:"); lcd.setCursor(0, 1); }

void setup() {
  lock.attach(${sv});
  lock.write(0);
  lcd.init(); lcd.backlight();
  ${ser(B)}
  prompt();
}

void loop() {
  char key = keypad.getKey();
  if (!key) return;
  Serial.print("Key: "); Serial.println(key);
  if (key == '*') { entered = ""; prompt(); }
  else if (key == '#') {
    lcd.clear();
    if (entered == PIN) { lcd.print("Access granted"); lock.write(90); delay(3000); lock.write(0); }
    else { lcd.print("Wrong PIN"); delay(1500); }
    entered = ""; prompt();
  } else { entered += key; lcd.print('*'); }
}
`});
tp('encoder','Rotary encoder counter','Turn the encoder to count up and down; press it to reset.','Input',1,ALL,k=>{const c=k.pin(0),d=k.pin(1),s=k.pin(2);k.add('enc1','enc');k.pow('enc1');k.c('enc1:CLK',k.P(c));k.c('enc1:DT',k.P(d));k.c('enc1:SW',k.P(s));return hdr(k.B,'Rotary encoder counter')+`
const int CLK = ${c}, DT = ${d}, SW = ${s};
int count = 0;
int lastClk;

void setup() {
  pinMode(CLK, INPUT); pinMode(DT, INPUT); pinMode(SW, INPUT_PULLUP);
  ${ser(k.B)}
  lastClk = digitalRead(CLK);
}

void loop() {
  int clk = digitalRead(CLK);
  if (clk != lastClk && clk == LOW) {
    if (digitalRead(DT) != clk) count++; else count--;
    Serial.print("Count: "); Serial.println(count);
  }
  lastClk = clk;
  if (digitalRead(SW) == LOW) { count = 0; Serial.println("Reset"); delay(250); }
}
`});
tp('joystick','Joystick reader','Read the X/Y position and the push button of a joystick.','Input',0,ALL,k=>{const B=k.B,x=k.an(0),y=k.an(1),s=k.pin(0);k.add('joy1','joy');k.pow('joy1','VCC','GND',B.id==='esp32'||B.id==='pico'?k.V3:k.V5);k.c('joy1:HORZ',k.P(x));k.c('joy1:VERT',k.P(y));k.c('joy1:SEL',k.P(s));return hdr(B,'Joystick reader')+`
const int X = ${B.ac(x)}, Y = ${B.ac(y)}, SEL = ${s};

void setup() {
  pinMode(SEL, INPUT_PULLUP);
  ${ser(B)}
}

void loop() {
  int x = analogRead(X), y = analogRead(Y);
  bool pressed = digitalRead(SEL) == LOW;
  Serial.print("X: "); Serial.print(x);
  Serial.print("  Y: "); Serial.print(y);
  Serial.println(pressed ? "  [pressed]" : "");
  delay(200);
}
`});
tp('ir-remote','IR remote control','Press 1, 2, 3 on the remote to switch three LEDs.','Input',1,ALL,k=>{const r=k.pin(0),l1=k.pin(1),l2=k.pin(2),l3=k.pin(3);k.add('ir1','irrecv');k.pow('ir1');k.c('ir1:DAT',k.P(r));k.add('remote1','irremote');k.led(1,'red',l1);k.led(2,'green',l2);k.led(3,'blue',l3);return hdr(k.B,'IR remote control')+`
#include <IRremote.hpp>
const int RECV = ${r};
const int LED1 = ${l1}, LED2 = ${l2}, LED3 = ${l3};

void setup() {
  ${ser(k.B)}
  IrReceiver.begin(RECV, ENABLE_LED_FEEDBACK);
  pinMode(LED1, OUTPUT); pinMode(LED2, OUTPUT); pinMode(LED3, OUTPUT);
  Serial.println("Press 1, 2 or 3 on the remote");
}

void loop() {
  if (IrReceiver.decode()) {
    int code = IrReceiver.decodedIRData.command;
    Serial.print("Code: "); Serial.println(code);
    if (code == 48) digitalWrite(LED1, !digitalRead(LED1));   // key 1
    if (code == 24) digitalWrite(LED2, !digitalRead(LED2));   // key 2
    if (code == 122) digitalWrite(LED3, !digitalRead(LED3));  // key 3
    IrReceiver.resume();
  }
}
`});

/* ================= IoT (ESP32) ================= */
tp('wifi','Wi-Fi connect','ESP32 connects to Wi-Fi and blinks the LED while connecting.','IoT',1,['esp32'],k=>hdr(k.B,'Wi-Fi connect')+`
#include <WiFi.h>
const char* SSID = "Electrofly-Lab";
const char* PASS = "learn-build";

void setup() {
  Serial.begin(115200);
  pinMode(LED_BUILTIN, OUTPUT);
  WiFi.begin(SSID, PASS);
  Serial.print("Connecting");
  while (WiFi.status() != WL_CONNECTED) {
    digitalWrite(LED_BUILTIN, !digitalRead(LED_BUILTIN));
    Serial.print(".");
    delay(250);
  }
  digitalWrite(LED_BUILTIN, HIGH);
  Serial.println();
  Serial.print("Connected! IP address: ");
  Serial.println(WiFi.localIP());
}

void loop() {
  Serial.print("Signal: "); Serial.print(WiFi.RSSI()); Serial.println(" dBm");
  delay(3000);
}
`);
tp('iot-weather','IoT weather node','ESP32 reads a DHT22 and prints data ready to send to the cloud.','IoT',2,['esp32'],k=>{const d=k.pin(9);k.add('dht1','dht');k.pow('dht1','VCC','GND',k.V3);k.c('dht1:SDA',k.P(d));k.add('oled1','oled');k.pow('oled1','3V3','GND',k.V3);k.i2c('oled1','DATA','CLK');return hdr(k.B,'IoT weather node')+`
#include <WiFi.h>
#include <DHT.h>
#include <Adafruit_SSD1306.h>
DHT dht(${d}, DHT22);
Adafruit_SSD1306 display(128, 64, &Wire, -1);

void setup() {
  Serial.begin(115200);
  dht.begin();
  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  WiFi.begin("Electrofly-Lab", "learn-build");
  while (WiFi.status() != WL_CONNECTED) delay(200);
  Serial.print("Online at "); Serial.println(WiFi.localIP());
}

void loop() {
  float t = dht.readTemperature(), h = dht.readHumidity();
  Serial.print("{\\"temp\\":"); Serial.print(t, 1); Serial.print(",\\"hum\\":"); Serial.print(h, 0); Serial.println("}");
  display.clearDisplay(); display.setTextColor(SSD1306_WHITE);
  display.setTextSize(1); display.setCursor(0, 0); display.println("IoT weather node");
  display.setTextSize(2); display.setCursor(0, 18); display.print(t, 1); display.println(" C");
  display.setCursor(0, 42); display.print(h, 0); display.println(" %");
  display.display();
  delay(2000);
}
`});
tp('esp-touch','ESP32 touch & PWM LED','Fade an LED with ESP32 LEDC PWM (ledcAttach / ledcWrite).','IoT',1,['esp32'],k=>{const g=k.pin(0);k.led(1,'green',g);return hdr(k.B,'ESP32 PWM LED')+`
const int LED = ${g};

void setup() {
  Serial.begin(115200);
  ledcAttach(LED, 5000, 8);   // pin, frequency, resolution
}

void loop() {
  for (int d = 0; d <= 255; d += 5) { ledcWrite(LED, d); delay(10); }
  for (int d = 255; d >= 0; d -= 5) { ledcWrite(LED, d); delay(10); }
  Serial.println("fade");
}
`});

/* ---------- expand: one entry per board ---------- */
const OUT=[];
for(const t of T)for(const b of t.boards){const B=BD[b];try{const k=K(B);const code=t.fn(k);const parts=[[b+'1',b,{}],...k.parts];const conns=k.conns.map(([x,y])=>[x.replace(/^B:/,b+'1:'),y.replace(/^B:/,b+'1:')]);
  OUT.push({id:t.key+'-'+b,key:t.key,t:t.t,d:t.d,cat:t.cat,lvl:t.lvl,board:b,boardName:B.name,parts,conns,code})}catch(e){}}
window.EFTPL=OUT;window.EFTPL_BOARDS=BD;
})();
