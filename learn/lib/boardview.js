/* Electrofly Learn Lab — interactive 360° board viewer
   Real board artwork (Wokwi elements, MIT) baked onto a 3D PCB with header pins.
   Drag to spin, scroll / pinch to zoom, tap any pin to fly in and read what it does. */
(function () {
  'use strict';
  const WK = 'https://cdn.jsdelivr.net/npm/@wokwi/elements@1.9.2/dist/wokwi-elements.bundle.min.js';
  const BOARDS = {
    uno:   { tag: 'wokwi-arduino-uno',     name: 'Arduino UNO R3',     sock: true,  side: '#0b5f73', chip: 'ATmega328P · 5 V · 16 MHz' },
    nano:  { tag: 'wokwi-arduino-nano',    name: 'Arduino Nano',       sock: false, side: '#0b4f86', chip: 'ATmega328P · 5 V · 16 MHz' },
    mega:  { tag: 'wokwi-arduino-mega',    name: 'Arduino Mega 2560',  sock: true,  side: '#0b5f73', chip: 'ATmega2560 · 5 V · 16 MHz' },
    esp32: { tag: 'wokwi-esp32-devkit-v1', name: 'ESP32 DevKit V1',    sock: false, side: '#16181c', chip: 'ESP32 · 3.3 V · Wi-Fi + Bluetooth' },
    pico:  { tag: 'wokwi-pi-pico',         name: 'Raspberry Pi Pico',  sock: false, side: '#1f7a3a', chip: 'RP2040 · 3.3 V · dual-core 133 MHz' }
  };
  const C = (tag, name, chip) => ({ tag, name, chip, comp: true });
  const E = (ef, name, chip) => ({ ef, name, chip, comp: true });
  Object.assign(BOARDS, {
    hcsr04: C('wokwi-hc-sr04', 'HC-SR04 ultrasonic sensor', '5 V · 2–400 cm · Trig/Echo'),
    pir: C('wokwi-pir-motion-sensor', 'HC-SR501 PIR motion sensor', '5–20 V in · 3.3 V digital out'),
    ldr: C('wokwi-photoresistor-sensor', 'LDR light sensor module', '3.3–5 V · analog AO + digital DO'),
    dht22: C('wokwi-dht22', 'DHT22 temperature & humidity', '3.3–5 V · single-wire data'),
    dht11: C('wokwi-dht22', 'DHT11 temperature & humidity', '3.3–5 V · single-wire data'),
    mpu6050: C('wokwi-mpu6050', 'MPU6050 gyro + accelerometer', '3.3–5 V · I²C'),
    mq2: C('wokwi-gas-sensor', 'MQ-2 gas / smoke sensor', '5 V · analog AO + digital DO'),
    mq135: C('wokwi-gas-sensor', 'MQ-135 air-quality sensor', '5 V · analog AO + digital DO'),
    sound: C('wokwi-small-sound-sensor', 'Sound sensor (KY-038)', '3.3–5 V · analog + digital'),
    flame: C('wokwi-flame-sensor', 'Flame sensor', '3.3–5 V · IR 760–1100 nm'),
    tilt: C('wokwi-tilt-switch', 'SW-520D tilt switch', 'digital · needs pull-up'),
    encoder: C('wokwi-ky-040', 'KY-040 rotary encoder', '5 V · CLK / DT / SW'),
    pot: C('wokwi-potentiometer', 'Potentiometer 10 kΩ', 'analog voltage divider'),
    joy: C('wokwi-analog-joystick', 'Joystick module', '2 analog axes + push button'),
    btn: C('wokwi-pushbutton', 'Push button', 'digital input · use INPUT_PULLUP'),
    keypad: C('wokwi-membrane-keypad', '4×4 matrix keypad', '8 wires · Keypad library'),
    irrx: C('wokwi-ir-receiver', 'VS1838B IR receiver', '38 kHz · IRremote library'),
    hx711: C('wokwi-hx711', 'Load cell + HX711', '24-bit ADC · DT / SCK'),
    sg90: C('wokwi-servo', 'SG90 micro servo', '4.8–6 V · 0–180° · PWM 50 Hz'),
    mg996r: C('wokwi-servo', 'MG996R metal servo', '4.8–7.2 V · high torque · PWM'),
    byj: C('wokwi-stepper-motor', '28BYJ-48 stepper motor', '5 V · 2048 steps/rev'),
    nema17: C('wokwi-stepper-motor', 'NEMA 17 stepper motor', '1.8°/step · bipolar'),
    led: C('wokwi-led', 'LED (5 mm)', '≈2 V · 20 mA · needs resistor'),
    rgbled: C('wokwi-rgb-led', 'RGB LED', '3 colours · common cathode/anode'),
    ws2812: C('wokwi-led-ring', 'WS2812B NeoPixel ring', '5 V · single data wire'),
    lcd1602: C('wokwi-lcd1602', '16×2 LCD', '5 V · I²C backpack'),
    lcd2004: C('wokwi-lcd2004', '20×4 LCD', '5 V · I²C backpack'),
    ili9341: C('wokwi-ili9341', '2.4" TFT ILI9341', '3.3 V · SPI · 240×320'),
    seg7: C('wokwi-7segment', '7-segment display', 'common cathode / anode'),
    relay: E('relay', 'Relay module', '5 V coil · up to 10 A 250 V AC'),
    l298n: E('l298n', 'L298N motor driver', '5–35 V motors · 2 A per channel'),
    soil: E('soil', 'Soil moisture sensor', '3.3–5 V · analog + digital'),
    ir: E('irobs', 'IR obstacle sensor', '3.3–5 V · digital OUT'),
    tcrt: E('irobs', 'TCRT5000 IR line sensor', '3.3–5 V · digital OUT'),
    touch: E('touch', 'TTP223 touch button', '2–5.5 V · digital SIG'),
    water: E('water', 'Water level sensor', '3.3–5 V · analog S'),
    lm35: E('lm35', 'LM35 temperature sensor', '10 mV/°C · analog'),
    bo: E('motor', 'BO motor', '3–12 V DC gear motor')
  });
  let wkReady = null;
  function loadWokwi() {
    if (window.customElements && customElements.get('wokwi-arduino-uno')) return Promise.resolve();
    if (!wkReady) wkReady = new Promise((ok, no) => { const s = document.createElement('script'); s.src = WK; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
    return wkReady;
  }

  /* ---------------- pin knowledge ---------------- */
  const PWM_UNO = [3, 5, 6, 9, 10, 11], PWM_MEGA = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 44, 45, 46];
  function avrDesc(b, nm) {
    const N = nm.replace(/\.\d+$/, '');
    if (N === 'GND') return ['Ground', ['power'], 'Ground (0 V). Every module and sensor must share this ground with the board, or readings will be wrong.'];
    if (N === '5V') return ['5 V output', ['power'], 'Regulated 5 V from USB or the on-board regulator. Powers sensors and modules; keep the total under about 500 mA.'];
    if (N === '3.3V' || N === '3V3') return ['3.3 V output', ['power'], 'Low-current 3.3 V supply (about 50 mA) for 3.3 V sensors such as some Bluetooth and RF modules.'];
    if (N === 'VIN') return ['VIN – battery input', ['power'], 'Raw supply input. Feed 7–12 V here (for example a 9 V battery) and the regulator makes 5 V for the board.'];
    if (N === 'IOREF') return ['IOREF', ['power'], 'Tells shields what logic voltage the board uses (5 V here).'];
    if (N === 'AREF') return ['AREF – analog reference', ['analog'], 'Optional reference voltage for analogRead(). Leave it unconnected unless you call analogReference(EXTERNAL).'];
    if (/^RESET|RST/.test(N)) return ['RESET', ['control'], 'Pull this pin LOW to restart the program, exactly like pressing the reset button.'];
    let m = N.match(/^A(\d+)$/);
    if (m) {
      const a = +m[1], t = ['analog'], ex = [];
      if (b === 'nano' && a >= 6) return ['A' + a + ' – analog only', t, 'Analog input only (0–1023 for 0–5 V). Unlike A0–A5 it cannot be used as a digital pin.'];
      if ((b === 'uno' || b === 'nano') && a === 4) { t.push('i2c'); ex.push('Also I²C SDA (data) for displays and sensors.'); }
      if ((b === 'uno' || b === 'nano') && a === 5) { t.push('i2c'); ex.push('Also I²C SCL (clock).'); }
      return ['A' + a + ' – analog input', t, 'Reads voltages from 0–5 V as numbers 0–1023 with analogRead(A' + a + '). Can also work as a normal digital pin. ' + ex.join(' ')];
    }
    m = N.match(/^D?(\d+)$/) || N.match(/^(\d+)$/);
    if (m) {
      const d = +m[1], t = ['digital'], ex = [];
      const pwm = (b === 'mega' ? PWM_MEGA : PWM_UNO).indexOf(d) > -1;
      if (pwm) { t.push('pwm'); ex.push('PWM (~): analogWrite() for LED brightness and motor speed.'); }
      if (d === 0) { t.push('serial'); ex.push('RX – receives USB/serial data. Avoid using it while uploading.'); }
      if (d === 1) { t.push('serial'); ex.push('TX – sends serial data. Avoid using it while uploading.'); }
      if (b !== 'mega' && (d === 2 || d === 3)) ex.push('Hardware interrupt pin (attachInterrupt) – great for encoders and buttons.');
      if (b === 'mega' && [2, 3, 18, 19, 20, 21].indexOf(d) > -1) ex.push('Hardware interrupt pin.');
      if (b !== 'mega' && d === 10) { t.push('spi'); ex.push('SPI SS (chip select).'); }
      if (b !== 'mega' && d === 11) { t.push('spi'); ex.push('SPI MOSI.'); }
      if (b !== 'mega' && d === 12) { t.push('spi'); ex.push('SPI MISO.'); }
      if (d === 13) { t.push('led'); ex.push('Connected to the built-in “L” LED' + (b !== 'mega' ? ' and SPI SCK.' : '.')); }
      if (b === 'mega' && d >= 14 && d <= 19) { t.push('serial'); ex.push('Extra hardware serial port (Serial' + (d <= 15 ? 3 : d <= 17 ? 2 : 1) + ' ' + (d % 2 ? 'RX' : 'TX') + ').'); }
      if (b === 'mega' && d === 20) { t.push('i2c'); ex.push('I²C SDA.'); }
      if (b === 'mega' && d === 21) { t.push('i2c'); ex.push('I²C SCL.'); }
      if (b === 'mega' && d >= 50 && d <= 53) { t.push('spi'); ex.push(['SPI MISO.', 'SPI MOSI.', 'SPI SCK.', 'SPI SS.'][d - 50]); }
      return ['D' + d + ' – digital pin', t, 'Digital input/output: digitalWrite() HIGH (5 V) / LOW (0 V), or read buttons and sensors with digitalRead(). ' + ex.join(' ')];
    }
    if (N === 'SDA') return ['SDA – I²C data', ['i2c'], 'I²C data line for OLED/LCD displays, MPU6050 and many sensors.'];
    if (N === 'SCL') return ['SCL – I²C clock', ['i2c'], 'I²C clock line, used together with SDA.'];
    return [N, ['other'], 'Board pin ' + N + '.'];
  }
  function espDesc(nm) {
    const N = nm.replace(/\.\d+$/, '');
    if (N === 'GND') return ['Ground', ['power'], 'Ground (0 V). Share it with every module you connect.'];
    if (N === '3V3') return ['3.3 V output', ['power'], 'Regulated 3.3 V. The ESP32 is a 3.3 V chip: never feed 5 V into its GPIO pins.'];
    if (N === 'VIN') return ['VIN – 5 V input', ['power'], 'Power the board with 5 V here (or it outputs USB 5 V). The regulator makes 3.3 V for the chip.'];
    if (N === 'EN') return ['EN – reset', ['control'], 'Chip enable. Pulling it LOW resets the ESP32, like the EN button.'];
    const alias = { VP: 36, VN: 39, RX0: 3, TX0: 1, RX2: 16, TX2: 17 };
    let g = alias[N] != null ? alias[N] : (N.match(/^D(\d+)$/) ? +N.slice(1) : null);
    if (g == null) return [N, ['other'], 'Board pin ' + N + '.'];
    const t = [], ex = [];
    if (g >= 34) { t.push('input'); ex.push('Input only – no output and no internal pull-up.'); } else { t.push('digital', 'pwm'); ex.push('Digital I/O; any pin can do PWM with ledcWrite()/analogWrite().'); }
    const adc1 = { 36: 0, 37: 1, 38: 2, 39: 3, 32: 4, 33: 5, 34: 6, 35: 7 }, adc2 = { 4: 0, 0: 1, 2: 2, 15: 3, 13: 4, 12: 5, 14: 6, 27: 7, 25: 8, 26: 9 };
    if (adc1[g] != null) { t.push('analog'); ex.push('ADC1 channel ' + adc1[g] + ' (12-bit, 0–4095) – works even with Wi-Fi on.'); }
    if (adc2[g] != null) { t.push('analog'); ex.push('ADC2 channel ' + adc2[g] + ' – not usable while Wi-Fi is on.'); }
    const touch = { 4: 0, 0: 1, 2: 2, 15: 3, 13: 4, 12: 5, 14: 6, 27: 7, 33: 8, 32: 9 };
    if (touch[g] != null) { t.push('touch'); ex.push('Capacitive touch T' + touch[g] + ' (touchRead).'); }
    if (g === 25 || g === 26) { t.push('dac'); ex.push('True analog output (DAC' + (g - 24) + ').'); }
    if (g === 21) { t.push('i2c'); ex.push('Default I²C SDA.'); }
    if (g === 22) { t.push('i2c'); ex.push('Default I²C SCL.'); }
    if (g === 23) { t.push('spi'); ex.push('VSPI MOSI.'); } if (g === 19) { t.push('spi'); ex.push('VSPI MISO.'); } if (g === 18) { t.push('spi'); ex.push('VSPI SCK.'); } if (g === 5) { t.push('spi'); ex.push('VSPI SS.'); }
    if (g === 1 || g === 3) { t.push('serial'); ex.push('USB serial ' + (g === 1 ? 'TX' : 'RX') + ' – used for uploading and Serial Monitor.'); }
    if (g === 16 || g === 17) { t.push('serial'); ex.push('Serial2 ' + (g === 16 ? 'RX' : 'TX') + '.'); }
    if (g === 2) { t.push('led'); ex.push('Built-in blue LED.'); }
    if ([0, 2, 5, 12, 15].indexOf(g) > -1) ex.push('Boot strapping pin – avoid pulling it at power-up.');
    return ['GPIO ' + g + (N !== 'D' + g ? ' (' + N + ')' : ''), t, ex.join(' ')];
  }
  function picoDesc(nm) {
    const N = nm.replace(/\.\d+$/, '');
    if (N === 'GND' || N === 'AGND') return [N === 'AGND' ? 'Analog ground' : 'Ground', ['power'], N === 'AGND' ? 'Quiet ground for the ADC – use it with analog sensors.' : 'Ground (0 V). Share it with every module.'];
    if (N === 'VBUS') return ['VBUS – USB 5 V', ['power'], '5 V straight from the USB connector, handy for 5 V modules when powered over USB.'];
    if (N === 'VSYS') return ['VSYS – main input', ['power'], 'Main power input, 1.8–5.5 V. Connect a battery here.'];
    if (N === '3V3') return ['3.3 V output', ['power'], 'Regulated 3.3 V (up to ~300 mA) for sensors. GPIO pins are 3.3 V only.'];
    if (N === '3V3_EN') return ['3V3_EN', ['control'], 'Pull LOW to switch off the 3.3 V regulator.'];
    if (N === 'ADC_VREF') return ['ADC_VREF', ['analog'], 'Reference voltage for the ADC.'];
    if (N === 'RUN') return ['RUN – reset', ['control'], 'Pull LOW to reset the RP2040.'];
    const m = N.match(/^GP(\d+)$/);
    if (!m) return [N, ['other'], 'Board pin ' + N + '.'];
    const g = +m[1], t = ['digital', 'pwm'], ex = ['3.3 V digital I/O with PWM.'];
    if (g >= 26 && g <= 28) { t.push('analog'); ex.push('ADC' + (g - 26) + ' – analogRead() 0–1023 (12-bit inside).'); }
    if (g === 0 || g === 1) { t.push('serial'); ex.push('Default UART0 ' + (g ? 'RX' : 'TX') + '.'); }
    if (g === 4 || g === 5) { t.push('i2c'); ex.push('Default I²C0 ' + (g === 4 ? 'SDA' : 'SCL') + '.'); }
    if (g >= 16 && g <= 19) { t.push('spi'); ex.push('Default SPI0 ' + ['RX/MISO', 'CS', 'SCK', 'TX/MOSI'][g - 16] + '.'); }
    return ['GP' + g, t, ex.join(' ')];
  }
  function compDesc(id, nm) {
    const N = nm.replace(/\.\d+$/, '').toUpperCase(), P = BOARDS[id] ? BOARDS[id].name : 'This module';
    const R = (t, g, d) => [t, g, d];
    if (/^(GND|G|-|V-|COM-|NEG|CATHODE|C)$/.test(N) && !(id === 'rgbled' && N === 'COM')) return R(N === 'C' ? 'Cathode (−)' : 'Ground', ['power'], N === 'C' ? 'The short leg. Connect to GND (through the resistor on the other leg).' : 'Connect to the board GND. All parts must share the same ground.');
    if (/^(VCC|V\+|\+|5V|3V3|VIN|VDD|PWR|V)$/.test(N)) return R('Power (' + N + ')', ['power'], 'Supply pin for ' + P + '. Use the voltage written on the module (' + (BOARDS[id] && BOARDS[id].chip || '') + ').');
    if (N === 'A' || N === 'ANODE') return R('Anode (+)', ['power'], 'The long leg. Connect to a digital pin through a 220 Ω resistor.');
    if (/^(SIG|S|DATA|DIN|DOUT|IN|DO|OUT|D0)$/.test(N)) return R(N === 'DO' ? 'Digital out (DO)' : N === 'IN' ? 'Signal in' : 'Signal (' + N + ')', ['digital'], N === 'IN' ? 'Control input – drive it from a board pin.' : 'Sends the reading to a board pin. ' + (id === 'sg90' || id === 'mg996r' ? 'Servo control: PWM signal from Servo.write().' : 'Use digitalRead() or the module library.'));
    if (/^(AO|A0|AOUT|S\b)$/.test(N) || N === 'SIG' && /pot/.test(id)) return R('Analog out (AO)', ['analog'], 'Gives a voltage that changes with the reading. Connect to an analog pin and use analogRead().');
    if (N === 'TRIG') return R('TRIG – trigger', ['digital'], 'Send a 10 µs HIGH pulse here to start a distance measurement.');
    if (N === 'ECHO') return R('ECHO – echo', ['digital'], 'Goes HIGH for as long as the sound took to return. pulseIn() ÷ 58 = distance in cm.');
    if (N === 'SDA') return R('SDA – I²C data', ['i2c'], 'I²C data. UNO: A4 · ESP32: GPIO 21 · Pico: GP4.');
    if (N === 'SCL') return R('SCL – I²C clock', ['i2c'], 'I²C clock. UNO: A5 · ESP32: GPIO 22 · Pico: GP5.');
    if (/^(CLK|SCK)$/.test(N)) return R('Clock (' + N + ')', ['digital'], id === 'encoder' ? 'Encoder output A – read it together with DT to know the turn direction.' : 'Clock signal from the board.');
    if (N === 'DT') return R('DT', ['digital'], id === 'encoder' ? 'Encoder output B.' : 'Data out from the HX711 to a digital pin.');
    if (N === 'SW' || N === 'SEL') return R('Push switch', ['digital'], 'Goes LOW when pressed. Use INPUT_PULLUP.');
    if (/^(VERT|HORZ|VRX|VRY)$/.test(N)) return R(N === 'VERT' || N === 'VRY' ? 'Y axis' : 'X axis', ['analog'], 'Joystick position as an analog voltage, about 512 in the centre.');
    if (/^(R|G|B)$/.test(N)) return R({ R: 'Red', G: 'Green', B: 'Blue' }[N] + ' channel', ['pwm'], 'Connect through a 220 Ω resistor to a PWM pin. analogWrite() mixes the colour.');
    if (N === 'COM') return R('Common', ['power'], 'Common cathode → GND, common anode → 5 V.');
    if (/^(PWM)$/.test(N)) return R('PWM signal', ['pwm'], 'Servo control signal from a PWM pin.');
    if (/^[A-H]$|^DP$/.test(N)) return R('Segment ' + N, ['digital'], 'Lights one segment. Connect through a resistor to a digital pin.');
    if (/^[RC]\d$/.test(N)) return R((N[0] === 'R' ? 'Row ' : 'Column ') + N[1], ['digital'], 'Keypad matrix line – connect to any digital pin and use the Keypad library.');
    if (/^(A\+|A-|B\+|B-|A1|A2|B1|B2)$/.test(N)) return R('Coil ' + N, ['power'], 'Stepper coil wire – goes to the driver outputs.');
    if (/^(NO|NC|COM)$/.test(N)) return R(N, ['power'], 'Relay contact. Switch the load between COM and NO (on when active) or NC.');
    if (/^OUT\d$/.test(N)) return R(N, ['power'], 'Motor output – connect a motor wire.');
    if (/^IN\d$|^EN[AB]$/.test(N)) return R(N, ['pwm'], N.indexOf('EN') === 0 ? 'Speed control – PWM pin (or keep the jumper for full speed).' : 'Direction input from a digital pin.');
    if (/^(12V|M1|M2)$/.test(N)) return R(N, ['power'], N === '12V' ? 'Motor battery + (5–12 V).' : 'Motor terminal.');
    return R(N, ['other'], P + ' pin ' + N + '.');
  }
  function describe(b, nm) { return BOARDS[b] && BOARDS[b].comp ? compDesc(b, nm) : b === 'esp32' ? espDesc(nm) : b === 'pico' ? picoDesc(nm) : avrDesc(b, nm); }
  const TAGCOL = { power: '#e3262b', analog: '#18b45a', digital: '#3a7bff', pwm: '#8e44ad', i2c: '#ff8a1f', spi: '#c0392b', serial: '#00a7c7', touch: '#d35fb7', dac: '#16a085', led: '#f1c40f', input: '#7f8c8d', control: '#555', other: '#555' };

  /* ---------------- artwork → texture ---------------- */
  function svgToCanvas(str, aspect, res) {
    return new Promise((ok, no) => { const W = res || 2048, H = Math.round(W / aspect), img = new Image();
      img.onload = () => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.getContext('2d').drawImage(img, 0, 0, W, H); ok(cv); };
      img.onerror = () => no(new Error('render')); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(str); });
  }
  let partsReady = null;
  function picoArt(key, res) {
    if (!partsReady) partsReady = window.EFPARTS ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'lib/parts.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
    return partsReady.then(() => { const P = window.EFPARTS[key || 'pico'], a = P.w / P.h; return svgToCanvas(P.svg(), a, res).then(cv => ({ canvas: cv, aspect: a, pins: P.pins.map(p => ({ name: p.name, u: p.x / P.w, v: p.y / P.h })) })); });
  }
  function artwork(id, res) {
    const B = BOARDS[id];
    if (id === 'pico') return picoArt('pico', res);
    if (B.ef) return picoArt(B.ef, res);
    return loadWokwi().then(() => new Promise((ok, no) => {
      const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;pointer-events:none';
      const el = document.createElement(B.tag); if (B.tag === 'wokwi-led' || B.tag === 'wokwi-rgb-led') el.setAttribute('color', 'red'); if (B.tag === 'wokwi-led-ring') el.setAttribute('pixels', '16'); host.appendChild(el); document.body.appendChild(host);
      const done = () => {
        try {
          const svg = el.shadowRoot && el.shadowRoot.querySelector('svg');
          if (!svg) throw new Error('no svg');
          const r = svg.getBoundingClientRect(), pins = (el.pinInfo || []).map(p => ({ name: p.name, u: p.x / r.width, v: p.y / r.height }));
          const c = svg.cloneNode(true); c.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
          let cssTxt = [].map.call(el.shadowRoot.querySelectorAll('style'), x => x.textContent).join('\n');
          try { (el.shadowRoot.adoptedStyleSheets || []).forEach(sh => { cssTxt += '\n' + [].map.call(sh.cssRules, r => r.cssText).join('\n'); }); } catch (e) {}
          if (cssTxt) { const s2 = document.createElementNS('http://www.w3.org/2000/svg', 'style'); s2.textContent = cssTxt; c.insertBefore(s2, c.firstChild); }
          const lt = svg.querySelectorAll('text,tspan'), ct = c.querySelectorAll('text,tspan');
          lt.forEach((t, i) => { const cs = getComputedStyle(t), d = ct[i]; if (!d) return; d.setAttribute('style', (d.getAttribute('style') || '') + ';font-size:' + cs.fontSize + ';font-family:' + cs.fontFamily.replace(/"/g, "'") + ';font-weight:' + cs.fontWeight + ';fill:' + cs.fill + ';letter-spacing:' + cs.letterSpacing); });
          const W = res || 2048, H = Math.round(W * r.height / r.width);
          c.setAttribute('width', W); c.setAttribute('height', H);
          const img = new Image();
          img.onload = () => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.drawImage(img, 0, 0, W, H); host.remove(); ok({ canvas: cv, pins, aspect: r.width / r.height }); };
          img.onerror = () => { host.remove(); no(new Error('render')); };
          img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c));
        } catch (e) { host.remove(); no(e); }
      };
      (el.updateComplete || Promise.resolve()).then(() => requestAnimationFrame(() => setTimeout(done, 60)));
    }));
  }

  /* ---------------- viewer ---------------- */
  const CSS = `
  .bv{position:absolute;inset:0;border-radius:inherit;overflow:hidden;background:radial-gradient(120% 90% at 50% 15%,#12406b 0,#0a2547 45%,#061630 100%)}
  .bv canvas{display:block;width:100%;height:100%;touch-action:none;cursor:grab}.bv canvas:active{cursor:grabbing}
  .bv .bv-glow{position:absolute;left:50%;top:58%;width:70%;height:30%;transform:translate(-50%,-50%);background:radial-gradient(closest-side,rgba(13,169,209,.35),transparent);pointer-events:none;filter:blur(8px)}
  .bv .bv-top{position:absolute;left:16px;top:14px;right:16px;display:flex;justify-content:space-between;gap:10px;color:#e8f6fd;pointer-events:none}
  .bv .bv-top b{font-size:17px;display:block}.bv .bv-top span{font-size:12.5px;opacity:.75}
  .bv .bv-hint{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);background:rgba(4,18,40,.72);color:#cfeffa;font-size:12.5px;padding:7px 14px;border-radius:999px;border:1px solid rgba(13,169,209,.35);pointer-events:none;white-space:nowrap;transition:opacity .3s}
  .bv .bv-tip{position:absolute;pointer-events:none;background:#0DA9D1;color:#fff;font:700 12px/1 system-ui,sans-serif;padding:6px 9px;border-radius:8px;transform:translate(-50%,-140%);opacity:0;transition:opacity .12s;white-space:nowrap;box-shadow:0 6px 16px rgba(0,0,0,.35)}
  .bv .bv-card{position:absolute;right:14px;bottom:14px;width:min(330px,calc(100% - 28px));background:rgba(255,255,255,.97);color:#0b2545;border-radius:16px;padding:16px 16px 14px;box-shadow:0 18px 40px rgba(0,0,0,.35);transform:translateY(20px) scale(.96);opacity:0;pointer-events:none;transition:.28s cubic-bezier(.2,.9,.3,1.2)}
  .bv .bv-card.on{transform:none;opacity:1;pointer-events:auto}
  .bv .bv-card h4{margin:0 0 4px;font-size:18px}.bv .bv-card .pn{font:700 12px/1 ui-monospace,monospace;color:#0b7fb0}
  .bv .bv-card p{margin:8px 0 10px;font-size:13.5px;line-height:1.5;color:#33445e}
  .bv .bv-card .tg{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px}.bv .bv-card .tg i{font-style:normal;font-size:11px;font-weight:800;color:#fff;border-radius:999px;padding:3px 8px;text-transform:uppercase;letter-spacing:.03em}
  .bv .bv-card .row2{display:flex;gap:8px}.bv .bv-card button{border:0;border-radius:999px;padding:8px 14px;font-weight:800;cursor:pointer;background:#0b2545;color:#fff;font-size:13px}.bv .bv-card button.l{background:#e8f3fa;color:#0b2545}
  .bv .bv-load{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#cfeffa;font-size:14px}
  @media(max-width:640px){.bv .bv-card{left:10px;right:10px;width:auto;bottom:10px}.bv .bv-hint{font-size:11.5px}}`;
  let css = false;

  function Viewer(stage) {
    if (!css) { const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); css = true; }
    const T = window.THREE;
    const root = document.createElement('div'); root.className = 'bv';
    root.innerHTML = '<div class="bv-glow"></div><div class="bv-top"><div><b class="bv-name"></b><span class="bv-chip"></span></div><span class="bv-count"></span></div><div class="bv-load">Loading 3D board…</div><div class="bv-tip"></div><div class="bv-hint">Drag to spin 360° · scroll to zoom · tap any pin</div><div class="bv-card"><div class="pn"></div><h4></h4><div class="tg"></div><p></p><div class="row2"><button class="l bv-prev">‹ Prev</button><button class="l bv-next">Next ›</button><button class="bv-back">Full view</button></div></div>';
    stage.appendChild(root);
    const q = s => root.querySelector(s);
    const ren = new T.WebGLRenderer({ antialias: true, alpha: true });
    ren.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); ren.outputEncoding = T.sRGBEncoding;
    root.insertBefore(ren.domElement, root.firstChild);
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 0.05, 200);
    scene.add(new T.HemisphereLight(0xdff6ff, 0x0a1a33, 0.85));
    const key = new T.DirectionalLight(0xffffff, 0.95); key.position.set(4, 9, 6); scene.add(key);
    const rim = new T.DirectionalLight(0x5fd3ff, 0.55); rim.position.set(-6, 3, -5); scene.add(rim);
    const shadow = new T.Mesh(new T.CircleGeometry(1, 48), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = -0.62; scene.add(shadow);
    let grp = null, pins = [], board = '', st = { th: 0.6, ph: 0.9, d: 18, tx: 0, ty: 0, tz: 0 }, go = Object.assign({}, st), focus = -1, idleT = 0, vis = true, dirty = true;
    const markGeo = new T.RingGeometry(0.075, 0.125, 32); markGeo.rotateX(-Math.PI / 2); const markMat = new T.MeshBasicMaterial({ color: 0x0DA9D1, transparent: true, opacity: 0, side: T.DoubleSide, depthTest: false });
    const hiMat = new T.MeshBasicMaterial({ color: 0xffd400 });
    let D0 = 13; function fit() { D0 = 13 / Math.min(1, cam.aspect * 0.85); if (focus < 0) go.d = D0; }
    function size() { const w = stage.clientWidth, h = stage.clientHeight; ren.setSize(w, h, false); cam.aspect = w / Math.max(1, h); cam.updateProjectionMatrix(); fit(); dirty = true; }
    new ResizeObserver(size).observe(stage); size();
    try { new IntersectionObserver(e => { vis = e[0].isIntersecting; }).observe(stage); } catch (e) {}

    function build(id, art) {
      if (grp) { scene.remove(grp); grp.traverse(o => { if (o.geometry && o.geometry !== markGeo) o.geometry.dispose(); }); }
      grp = new T.Group();
      const B = BOARDS[id], M = 6, L = art.aspect >= 1 ? M : M * art.aspect, W = art.aspect >= 1 ? M / art.aspect : M, th = 0.16;
      const tex = new T.CanvasTexture(art.canvas); tex.encoding = T.sRGBEncoding; tex.anisotropy = ren.capabilities.getMaxAnisotropy();
      let sc = B.side || '#333'; try { const g2 = art.canvas.getContext('2d', { willReadFrequently: true }), cnt = {}; for (let a = 1; a < 8; a++) for (let c2 = 1; c2 < 8; c2++) { const d = g2.getImageData(art.canvas.width * a / 8 | 0, art.canvas.height * c2 / 8 | 0, 1, 1).data; if (d[3] < 200) continue; const k = (d[0] >> 4) + ',' + (d[1] >> 4) + ',' + (d[2] >> 4); cnt[k] = (cnt[k] || 0) + 1; } const top1 = Object.keys(cnt).sort((x, y) => cnt[y] - cnt[x])[0]; if (top1) { const v = top1.split(',').map(n => n * 16 + 8); sc = 'rgb(' + (v[0] * .8 | 0) + ',' + (v[1] * .8 | 0) + ',' + (v[2] * .8 | 0) + ')'; } } catch (e) {}
      const side = new T.MeshStandardMaterial({ color: new T.Color(sc), roughness: 0.6 });
      const top = new T.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.05, transparent: true, alphaTest: 0.5 });
      const bot = new T.MeshStandardMaterial({ color: new T.Color(sc), roughness: 0.7 });
      // the artwork has a transparent outline – draw it on a thin plane, with a slightly inset solid core under it
      if (B.comp) { for (let k = 1; k <= 8; k++) { const lay = new T.Mesh(new T.PlaneGeometry(L, W), new T.MeshStandardMaterial({ map: tex, color: 0x5a6a7a, transparent: true, alphaTest: 0.5 })); lay.rotation.x = -Math.PI / 2; lay.position.y = -k * 0.018; grp.add(lay); } }
      else { const core = new T.Mesh(new T.BoxGeometry(L * 0.985, th, W * 0.97), [side, side, bot, bot, side, side]); core.position.y = -th / 2 - 0.002; grp.add(core); }
      const face = new T.Mesh(new T.PlaneGeometry(L, W), top); face.rotation.x = -Math.PI / 2; face.position.y = 0.001; grp.add(face);
      const under = new T.Mesh(new T.PlaneGeometry(L, W), new T.MeshStandardMaterial({ map: tex, color: 0x334455, transparent: true, alphaTest: 0.5, side: T.BackSide })); under.rotation.x = -Math.PI / 2; under.position.y = -th - 0.003; grp.add(under);
      // header pins
      const gold = new T.MeshStandardMaterial({ color: 0xd8b25a, metalness: 0.9, roughness: 0.3 }), blk = new T.MeshStandardMaterial({ color: 0x15171b, roughness: 0.75 });
      const pinG = new T.BoxGeometry(0.05, 0.62, 0.05), sockG = new T.BoxGeometry(0.235, 0.62, 0.235), spcG = new T.BoxGeometry(0.235, 0.22, 0.235), holeG = new T.BoxGeometry(0.08, 0.02, 0.08);
      pins = [];
      art.pins.forEach(p => {
        const x = (p.u - 0.5) * L, z = (p.v - 0.5) * W, pg = new T.Group(); pg.position.set(x, 0, z);
        if (B.comp) { }
        else if (B.sock) { const s = new T.Mesh(sockG, blk); s.position.y = 0.31; pg.add(s); const h = new T.Mesh(holeG, new T.MeshBasicMaterial({ color: 0x000000 })); h.position.y = 0.625; pg.add(h); }
        else { const s = new T.Mesh(spcG, blk); s.position.y = -th - 0.11; pg.add(s); const m = new T.Mesh(pinG, gold); m.position.y = -th - 0.3; pg.add(m); const tip = new T.Mesh(new T.BoxGeometry(0.05, 0.08, 0.05), gold); tip.position.y = 0.04; pg.add(tip); }
        const mk = new T.Mesh(markGeo, markMat.clone()); mk.position.y = B.sock ? 0.64 : B.comp ? 0.02 : 0.09; mk.renderOrder = 5; pg.add(mk);
        grp.add(pg); pins.push({ name: p.name, g: pg, mk, top: new T.Vector3(x, mk.position.y, z) });
      });
      grp.position.y = 0.15; scene.add(grp);
      shadow.scale.set(L * 0.62, W * 0.9, 1);
      q('.bv-name').textContent = B.name; q('.bv-chip').textContent = B.chip; q('.bv-count').textContent = pins.length + ' pins';
      focus = -1; q('.bv-card').classList.remove('on'); Object.assign(go, { tx: 0, ty: 0, tz: 0, d: D0, ph: 0.9 }); dirty = true;
    }
    function show(id) {
      if (!BOARDS[id]) id = 'uno';
      board = id; q('.bv-load').style.display = 'flex';
      return artwork(id).then(a => { if (board !== id) return; build(id, a); q('.bv-load').style.display = 'none'; });
    }
    /* interaction */
    const cv = ren.domElement; let drag = null, moved = 0, hover = -1;
    const tip = q('.bv-tip');
    function screen(v) { const p = v.clone(); grp.localToWorld(p); p.project(cam); return { x: (p.x + 1) / 2 * cv.clientWidth, y: (1 - p.y) / 2 * cv.clientHeight, z: p.z }; }
    function pick(ex, ey) { if (!grp) return -1; let best = -1, bd = 1e9; const r = cv.getBoundingClientRect(), mx = ex - r.left, my = ey - r.top;
      pins.forEach((p, i) => { const s = screen(p.top); if (s.z > 1) return; const d = Math.hypot(s.x - mx, s.y - my); if (d < bd) { bd = d; best = i; } });
      const lim = Math.max(12, 200 / st.d); return bd < lim ? best : -1; }
    cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, th: go.th, ph: go.ph }; moved = 0; cv.setPointerCapture(e.pointerId); idleT = 0; });
    cv.addEventListener('pointermove', e => {
      if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; moved = Math.max(moved, Math.abs(dx) + Math.abs(dy)); go.th = drag.th - dx * 0.008; go.ph = Math.max(0.12, Math.min(1.5, drag.ph - dy * 0.006)); idleT = 0; q('.bv-hint').style.opacity = 0; return; }
      const h = pick(e.clientX, e.clientY); if (h !== hover) { hover = h; dirty = true; }
      if (h > -1) { const r = cv.getBoundingClientRect(); tip.textContent = pins[h].name.replace(/\.\d+$/, ''); tip.style.left = (e.clientX - r.left) + 'px'; tip.style.top = (e.clientY - r.top) + 'px'; tip.style.opacity = 1; cv.style.cursor = 'pointer'; }
      else { tip.style.opacity = 0; cv.style.cursor = ''; }
    });
    cv.addEventListener('pointerup', e => { const was = drag; drag = null; if (was && moved < 6) { const h = pick(e.clientX, e.clientY); if (h > -1) focusPin(h); } });
    cv.addEventListener('pointerleave', () => { tip.style.opacity = 0; hover = -1; dirty = true; });
    cv.addEventListener('wheel', e => { e.preventDefault(); go.d = Math.max(2.5, Math.min(D0 * 1.6, go.d * (1 + Math.sign(e.deltaY) * 0.12))); idleT = 0; }, { passive: false });
    let pinch = null;
    cv.addEventListener('touchstart', e => { if (e.touches.length === 2) pinch = { d: Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY), z: go.d }; }, { passive: true });
    cv.addEventListener('touchmove', e => { if (pinch && e.touches.length === 2) { const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); go.d = Math.max(2.5, Math.min(D0 * 1.6, pinch.z * pinch.d / d)); } }, { passive: true });
    cv.addEventListener('touchend', () => { pinch = null; });
    function focusPin(i) {
      focus = i; const p = pins[i], w = p.top.clone(); grp.localToWorld(w);
      Object.assign(go, { tx: w.x, ty: w.y, tz: w.z, d: 4.2, ph: Math.min(go.ph, 0.75) }); tip.style.opacity = 0;
      const [title, tags, text] = describe(board, p.name);
      q('.bv-card .pn').textContent = 'PIN ' + p.name.replace(/\.\d+$/, ''); q('.bv-card h4').textContent = title; q('.bv-card p').textContent = text;
      q('.bv-card .tg').innerHTML = tags.map(t => '<i style="background:' + (TAGCOL[t] || '#555') + '">' + t + '</i>').join('');
      q('.bv-card').classList.add('on'); q('.bv-hint').style.opacity = 0; dirty = true;
    }
    function unfocus() { focus = -1; Object.assign(go, { tx: 0, ty: 0, tz: 0, d: D0, ph: 0.9 }); q('.bv-card').classList.remove('on'); dirty = true; }
    q('.bv-back').onclick = unfocus;
    q('.bv-next').onclick = () => focusPin((focus + 1) % pins.length);
    q('.bv-prev').onclick = () => focusPin((focus - 1 + pins.length) % pins.length);
    /* render loop */
    const t0 = performance.now(); let last = t0;
    function frame(now) {
      requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!vis || !grp) return;
      idleT += dt;
      if (!drag && focus < 0 && idleT > 2.5) go.th += dt * 0.35;
      const k = 1 - Math.pow(0.0015, dt);
      ['th', 'ph', 'd', 'tx', 'ty', 'tz'].forEach(n => { st[n] += (go[n] - st[n]) * k; });
      cam.position.set(st.tx + st.d * Math.sin(st.ph) * Math.sin(st.th), st.ty + st.d * Math.cos(st.ph), st.tz + st.d * Math.sin(st.ph) * Math.cos(st.th));
      cam.lookAt(st.tx, st.ty, st.tz);
      const pulse = 0.55 + 0.45 * Math.sin((now - t0) / 260);
      pins.forEach((p, i) => { const on = i === focus || i === hover; p.mk.material.opacity = on ? 1 : (st.d < 7 ? 0.35 : 0); p.mk.material.color.set(i === focus ? 0xffd400 : 0x0DA9D1); p.mk.scale.setScalar(on ? 1.15 + (i === focus ? pulse * 0.35 : 0) : 1); });
      ren.render(scene, cam);
    }
    requestAnimationFrame(frame);
    return { show, unfocus, el: root };
  }

  const VS = new WeakMap(), TH = {};
  window.EFBoardView = {
    boards: BOARDS,
    has: id => !!BOARDS[id],
    mount(stage, id) {
      if (!window.THREE || !window.WebGLRenderingContext) return Promise.reject(new Error('no webgl'));
      let v = VS.get(stage);
      if (!v || !stage.contains(v.el)) { stage.querySelectorAll('.bv').forEach(n => n.remove()); v = Viewer(stage); VS.set(stage, v); }
      return v.show(id);
    },
    thumb(id) {
      if (!BOARDS[id]) return Promise.reject(new Error('none'));
      return TH[id] || (TH[id] = artwork(id, 720).then(a => { const c = document.createElement('canvas'), S = 480; c.width = S; c.height = S * 0.62; const g = c.getContext('2d'), k = Math.min(c.width * 0.86 / a.canvas.width, c.height * 0.86 / a.canvas.height), w = a.canvas.width * k, h = a.canvas.height * k; g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 14; g.shadowOffsetY = 6; g.drawImage(a.canvas, (c.width - w) / 2, (c.height - h) / 2, w, h); return c.toDataURL('image/png'); }));
    }
  };
})();
