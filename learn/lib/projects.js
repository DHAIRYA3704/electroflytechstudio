// Electrofly Learn Lab — Circuit Projects (code shown on each project card)
window.EFCP = {
L01: `// Electrofly Tech Studio — Learn Lab
// Lesson 1: Meet your board — Blink
// electroflytechstudio.in

void setup() {
  pinMode(LED_BUILTIN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  digitalWrite(LED_BUILTIN, HIGH); Serial.println("LED ON");
  delay(500);
  digitalWrite(LED_BUILTIN, LOW);  Serial.println("LED OFF");
  delay(500);
}`,
L03: `// Electrofly Tech Studio — Learn Lab
// Lesson 3: Push button toggle (with debounce)
// electroflytechstudio.in
// Button on pin 2 with a 10k pull-down: reads HIGH when pressed

const int BTN = 2, LED = LED_BUILTIN;
bool on = false, last = LOW;

void setup() {
  pinMode(BTN, INPUT);
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  bool now = digitalRead(BTN);
  if (last == LOW && now == HIGH) {     // just pressed
    on = !on;
    digitalWrite(LED, on);
    Serial.println(on ? "LED is now ON" : "LED is now OFF");
    delay(50);                          // debounce
  }
  last = now;
  delay(5);
}`,
L04: `// Electrofly Tech Studio — Learn Lab
// Lesson 4: Knob & Serial plotter
// electroflytechstudio.in
// Potentiometer wiper on A0, outer legs on 5V and GND

void setup() { Serial.begin(9600); }

void loop() {
  int raw = analogRead(A0);
  float v = raw * 5.0 / 1023.0;
  Serial.print("raw:"); Serial.print(raw);
  Serial.print(" volts:"); Serial.println(v, 2);
  delay(100);
}`,
L05: `// Electrofly Tech Studio — Learn Lab
// Lesson 5: Breathing LED with PWM
// electroflytechstudio.in

const int LED = 9;   // a PWM (~) pin

void setup() {
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  for (int b = 0; b <= 255; b++) { analogWrite(LED, b); delay(6); }
  for (int b = 255; b >= 0; b--) { analogWrite(LED, b); delay(6); }
  Serial.println("one breath");
}`,
L06: `// Electrofly Tech Studio — Learn Lab
// Lesson 6: Buzzer melody
// electroflytechstudio.in

const int BUZ = 8;
int notes[] = {262, 294, 330, 349, 392, 440, 494, 523};

void setup() { Serial.begin(9600); }

void loop() {
  for (int i = 0; i < 8; i++) {
    tone(BUZ, notes[i], 250);
    Serial.print("note "); Serial.print(notes[i]); Serial.println(" Hz");
    delay(300);
  }
  delay(1000);
}`,
L09: `// Electrofly Tech Studio — Learn Lab
// Lesson 9: Ultrasonic distance meter (HC-SR04)
// electroflytechstudio.in
// Trig on pin 6, Echo on pin 7

const int TRIG = 6, ECHO = 7;

void setup() {
  Serial.begin(9600);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
}

void loop() {
  digitalWrite(TRIG, LOW);  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long t = pulseIn(ECHO, HIGH, 30000);   // timeout 30 ms
  float cm = t * 0.0343 / 2;
  Serial.print("Distance: "); Serial.print(cm); Serial.println(" cm");
  delay(200);
}`,
L10: `// Electrofly Tech Studio — Learn Lab
// Lesson 10: Servo sweep
// electroflytechstudio.in

#include <Servo.h>
Servo arm;

void setup() {
  arm.attach(9);
  Serial.begin(9600);
}

void loop() {
  for (int a = 0; a <= 180; a += 2) { arm.write(a); delay(15); }
  for (int a = 180; a >= 0; a -= 2) { arm.write(a); delay(15); }
  Serial.println("sweep done");
}`,
L13: `// Electrofly Tech Studio — Learn Lab
// Lesson 13: 16x2 LCD over I2C
// electroflytechstudio.in
// LCD backpack SDA → A4, SCL → A5

#include <Adafruit_LiquidCrystal.h>
Adafruit_LiquidCrystal lcd(0);

void setup() {
  lcd.begin(16, 2);
  lcd.setBacklight(1);
  lcd.print("Electrofly Lab");
  Serial.begin(9600);
}

void loop() {
  lcd.setCursor(0, 1);
  lcd.print("Uptime ");
  lcd.print(millis() / 1000);
  lcd.print(" s  ");
  Serial.print("Uptime "); Serial.print(millis() / 1000); Serial.println(" s");
  delay(1000);
}`,
L17: `// Electrofly Tech Studio — Learn Lab
// Lesson 17: NeoPixel rainbow (12 LEDs)
// electroflytechstudio.in
// NeoPixel data-in on pin 2

#include <Adafruit_NeoPixel.h>
#define PIN 2
#define NUMPIXELS 12
Adafruit_NeoPixel strip = Adafruit_NeoPixel(NUMPIXELS, PIN, NEO_GRB + NEO_KHZ800);

uint32_t wheel(byte pos) {          // 0-255 colour wheel
  pos = 255 - pos;
  if (pos < 85)  return strip.Color(255 - pos * 3, 0, pos * 3);
  if (pos < 170) { pos -= 85; return strip.Color(0, pos * 3, 255 - pos * 3); }
  pos -= 170; return strip.Color(pos * 3, 255 - pos * 3, 0);
}

void setup() {
  strip.begin();
  strip.setBrightness(80);
  Serial.begin(9600);
}

void loop() {
  for (int j = 0; j < 256; j += 4) {
    for (int i = 0; i < NUMPIXELS; i++)
      strip.setPixelColor(i, wheel((i * 256 / NUMPIXELS + j) & 255));
    strip.show();
    delay(20);
  }
  Serial.println("rainbow cycle");
}`,
P01: `// Electrofly Tech Studio — Learn Lab
// Project: Smart plant moisture meter
// electroflytechstudio.in
// Sensor power on A0, signal on A1; 5 LEDs on pins 8-12 form a bar graph

const int SENSOR_POWER = A0, SENSOR = A1;
const int LEDS[] = {12, 11, 10, 9, 8};   // dry → wet
const char* LEVEL[] = {"Very dry - water now!", "Dry", "OK", "Moist", "Wet"};

void setup() {
  pinMode(SENSOR_POWER, OUTPUT);
  for (int i = 0; i < 5; i++) pinMode(LEDS[i], OUTPUT);
  Serial.begin(9600);
}

void loop() {
  digitalWrite(SENSOR_POWER, HIGH);     // power the probe only while reading
  delay(10);
  int m = analogRead(SENSOR);
  digitalWrite(SENSOR_POWER, LOW);      // reduces corrosion

  int level = constrain(m / 200, 0, 4);
  for (int i = 0; i < 5; i++) digitalWrite(LEDS[i], i == level);

  Serial.print("Moisture: "); Serial.print(m);
  Serial.print("  -> "); Serial.println(LEVEL[level]);
  delay(500);
}`,
P02: `// Electrofly Tech Studio — Learn Lab
// Project: IR remote control decoder + 7-segment display
// electroflytechstudio.in
// IR receiver on pin 2; 4-digit display on I2C (0x70)
// Press any key on the remote: its number shows on the display and the Serial Monitor

#include "Adafruit_LEDBackpack.h"
#include <IRremote.h>

int button = 0;
Adafruit_7segment led_display1 = Adafruit_7segment();

// Keys arrive as 0xiivvBF00 — vv is the key value, ii its bit-inverse.
// Returns -1 if the code does not belong to the Electrofly remote.
int mapCodeToButton(unsigned long code) {
  if ((code & 0x0000FFFF) == 0x0000BF00) {
    code >>= 16;
    if (((code >> 8) ^ (code & 0x00FF)) == 0x00FF) {
      return code & 0xFF;
    }
  }
  return -1;
}

int readInfrared() {
  int result = -1;
  if (IrReceiver.decode()) {
    unsigned long code = IrReceiver.decodedIRData.decodedRawData;
    result = mapCodeToButton(code);
    IrReceiver.resume();
  }
  return result;
}

void setup() {
  led_display1.begin(112);
  IrReceiver.begin(2);
  Serial.begin(9600);
  Serial.println("Electrofly IR decoder ready");
  led_display1.println("----");
  led_display1.writeDisplay();
}

void loop() {
  button = readInfrared();
  if (button >= 0) {
    Serial.print("Remote key: "); Serial.println(button);
    led_display1.println(button);
    led_display1.writeDisplay();
  }
  delay(10);
}`,
P03: `// Electrofly Tech Studio — Learn Lab
// Project: Car parking sensor (ultrasonic + buzzer)
// electroflytechstudio.in
// HC-SR04 Trig → D6, Echo → D7, buzzer + → D8, LED on D13 (built in)
// The closer the object, the faster it beeps. Under 10 cm: continuous tone.

const int TRIG = 6, ECHO = 7, BUZ = 8, LED = 13;

float readCm() {
  digitalWrite(TRIG, LOW);  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long t = pulseIn(ECHO, HIGH, 30000);
  return t ? t * 0.0343 / 2 : 400;
}

void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  float cm = readCm();
  Serial.print("Distance: "); Serial.print(cm); Serial.println(" cm");

  if (cm < 10) {                 // danger: solid tone
    tone(BUZ, 1500);
    digitalWrite(LED, HIGH);
    delay(100);
  } else if (cm < 100) {         // beep faster as it gets closer
    int gap = map(cm, 10, 100, 60, 600);
    tone(BUZ, 1000, 60);
    digitalWrite(LED, HIGH); delay(60);
    digitalWrite(LED, LOW);  delay(gap);
  } else {                       // all clear
    noTone(BUZ);
    digitalWrite(LED, LOW);
    delay(200);
  }
}`,
P04: `// Electrofly Tech Studio — Learn Lab
// Project: Digital thermometer (TMP36 + 16x2 I2C LCD)
// electroflytechstudio.in
// TMP36: left pin → 5V, middle (Vout) → A0, right pin → GND
// LCD I2C backpack: SDA → A4, SCL → A5
// Shows °C and °F; warns when it gets too hot.

#include <Adafruit_LiquidCrystal.h>
Adafruit_LiquidCrystal lcd(0);
const int SENSOR = A0;
const float HOT = 35.0;     // °C alarm level

void setup() {
  lcd.begin(16, 2);
  lcd.setBacklight(1);
  lcd.print("Electrofly Temp");
  Serial.begin(9600);
  delay(800);
}

void loop() {
  int raw = analogRead(SENSOR);
  float volts = raw * 5.0 / 1023.0;
  float c = (volts - 0.5) * 100.0;     // TMP36: 10 mV/°C, 500 mV offset
  float f = c * 9.0 / 5.0 + 32.0;

  lcd.setCursor(0, 0);
  lcd.print(c, 1); lcd.print(" C  "); lcd.print(f, 1); lcd.print(" F  ");
  lcd.setCursor(0, 1);
  lcd.print(c > HOT ? "Too hot!        " : "Normal          ");

  Serial.print("Temp: "); Serial.print(c, 1); Serial.print(" C / ");
  Serial.print(f, 1); Serial.println(" F");
  delay(1000);
}`
};
