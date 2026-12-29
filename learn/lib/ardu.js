/* Electrofly Circuit Studio — Arduino C/C++ interpreter.
   Compiles an Arduino sketch (common subset of C/C++) to JavaScript generator functions
   and runs it against a virtual Arduino UNO (pins, timers, Serial and common libraries). */
(function(){
'use strict';

/* ================= BOARDS ================= */
const R=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const BOARDS={
  uno:{id:'uno',name:'Arduino UNO',n:20,avr:1,pwm:[3,5,6,9,10,11],A:R(14,19),adc:10,vref:5,led:13,sda:18,scl:19,irq:{0:2,1:3}},
  nano:{id:'nano',name:'Arduino Nano',n:22,avr:1,pwm:[3,5,6,9,10,11],A:R(14,21),adc:10,vref:5,led:13,sda:18,scl:19,irq:{0:2,1:3},aonly:[20,21]},
  mega:{id:'mega',name:'Arduino Mega 2560',n:70,avr:1,pwm:[...R(2,13),44,45,46],A:R(54,69),adc:10,vref:5,led:13,sda:20,scl:21,irq:{0:2,1:3,2:21,3:20,4:19,5:18}},
  esp32:{id:'esp32',name:'ESP32 DevKit V1',n:40,avr:0,pwm:null,A:[36,null,null,39,32,33,34,35,null,null,4,0,2,15,13,12,14,27,25,26],adc:12,vref:3.3,led:2,sda:21,scl:22,irq:{},
    apins:[0,2,4,12,13,14,15,25,26,27,32,33,34,35,36,39],ionly:[34,35,36,39],nopin:[6,7,8,9,10,11,20,24,28,29,30,31,37,38]},
  pico:{id:'pico',name:'Raspberry Pi Pico',n:30,avr:0,pwm:null,A:[26,27,28,29],adc:10,vref:3.3,led:25,sda:4,scl:5,irq:{},apins:[26,27,28,29],nopin:[23,24,29]}};
let BOARD=BOARDS.uno;
function setBoard(id){BOARD=BOARDS[id]||BOARDS.uno;
  for(let i=0;i<20;i++)delete CONSTS['A'+i];
  BOARD.A.forEach((v,i)=>{if(v!=null)CONSTS['A'+i]=[v,'i16']});
  CONSTS.LED_BUILTIN=[BOARD.led,'i16'];CONSTS.SDA=[BOARD.sda,'i16'];CONSTS.SCL=[BOARD.scl,'i16'];return BOARD}
/* text rewrites for library styles the parser does not read directly */
function preSrc(src){
  src=src.replace(/&\s*Wire\b/g,'0');
  src=src.replace(/\bIrReceiver\s*\.\s*decodedIRData\s*\.\s*(command|address|decodedRawData|protocol|flags)\b/g,(m,k)=>'IrReceiver.ir_'+k+'()');
  const alias={};src=src.replace(/(\w+)\s*\.\s*decode\s*\(\s*&\s*(\w+)\s*\)/g,(m,o,r)=>{alias[r]=o;return o+'.decode()'});
  for(const r in alias)src=src.replace(new RegExp('\\b'+r+'\\s*\\.\\s*(value|command|address|bits|decode_type)\\b','g'),(m,k)=>alias[r]+'.ir_'+k+'()');
  src=src.replace(/\bF\s*\(\s*("(?:[^"\\]|\\.)*")\s*\)/g,'$1');
  return src}

/* ================= TOKENIZER / PREPROCESSOR ================= */
class CErr extends Error{constructor(msg,line){super(msg);this.line=line}}
const OPS=['<<=','>>=','...','->','::','++','--','<<','>>','<=','>=','==','!=','&&','||','+=','-=','*=','/=','%=','&=','|=','^=','+','-','*','/','%','<','>','=','!','~','&','|','^','?',':',';',',','.','(',')','[',']','{','}'];
function tokenize(src){
  const toks=[],incl=[],defs={};let i=0,line=1;const n=src.length;
  let lineStart=true;
  while(i<n){
    const c=src[i];
    if(c==='\n'){line++;i++;lineStart=true;continue}
    if(c===' '||c==='\t'||c==='\r'){i++;continue}
    if(c==='/'&&src[i+1]==='/'){while(i<n&&src[i]!=='\n')i++;continue}
    if(c==='/'&&src[i+1]==='*'){i+=2;while(i<n&&!(src[i]==='*'&&src[i+1]==='/')){if(src[i]==='\n')line++;i++}i+=2;continue}
    if(c==='#'&&lineStart){
      let j=i;let text='';
      while(j<n&&src[j]!=='\n'){if(src[j]==='\\'&&src[j+1]==='\n'){line++;j+=2;continue}text+=src[j];j++}
      const ln=line;i=j;
      const m=text.match(/^#\s*(\w+)\s*(.*)$/);
      if(m){
        const d=m[1],rest=m[2].replace(/\/\/.*$/,'').replace(/\/\*.*?\*\//g,'').trim();
        if(d==='include'){const mm=rest.match(/[<"]([^>"]+)[>"]/);if(mm)incl.push(mm[1])}
        else if(d==='define'){const mm=rest.match(/^(\w+)(\([^)]*\))?\s*(.*)$/);
          if(mm){if(mm[2])throw new CErr('Function-style #define macros are not supported — write a normal function instead.',ln);
            defs[mm[1]]=tokenize(mm[3]||'').toks.map(t=>({...t,line:ln}))}}
      }
      continue}
    lineStart=false;
    if(/[0-9]/.test(c)||(c==='.'&&/[0-9]/.test(src[i+1]))){
      let m=src.slice(i).match(/^(0[xX][0-9a-fA-F]+|0[bB][01]+|[0-9]*\.[0-9]+([eE][+-]?[0-9]+)?|[0-9]+\.([eE][+-]?[0-9]+)?|[0-9]+[eE][+-]?[0-9]+|[0-9]+)([uUlLfF]*)/);
      const s=m[1];let v,fl=false;
      if(/^0[xX]/.test(s))v=parseInt(s,16);else if(/^0[bB]/.test(s))v=parseInt(s.slice(2),2);
      else if(/[.eE]/.test(s)){v=parseFloat(s);fl=true}else if(/^0[0-7]+$/.test(s))v=parseInt(s,8);else v=parseInt(s,10);
      if(/[fF]/.test(m[4])&&!/^0[xX]/.test(s))fl=true;
      toks.push({t:'num',v,fl,u:/[uU]/.test(m[4]),l:/[lL]/.test(m[4]),line});i+=m[0].length;continue}
    if(/[A-Za-z_]/.test(c)){let j=i;while(j<n&&/[A-Za-z0-9_]/.test(src[j]))j++;toks.push({t:'id',v:src.slice(i,j),line});i=j;continue}
    if(c==='"'){let j=i+1,s='';while(j<n&&src[j]!=='"'){if(src[j]==='\n')throw new CErr('Missing closing " on this string.',line);if(src[j]==='\\'){s+=esc(src[j+1]);j+=2}else s+=src[j++]}
      // adjacent string literal concatenation
      const last=toks[toks.length-1];if(last&&last.t==='str')last.v+=s;else toks.push({t:'str',v:s,line});i=j+1;continue}
    if(c==="'"){let j=i+1,s;if(src[j]==='\\'){s=esc(src[j+1]);j+=2}else s=src[j++];if(src[j]!=="'")throw new CErr("Character constants hold one character, like 'A'.",line);toks.push({t:'chr',v:s.charCodeAt(0),line});i=j+1;continue}
    let op=null;for(const o of OPS)if(src.startsWith(o,i)){op=o;break}
    if(!op)throw new CErr(`Unexpected character "${c}".`,line);
    toks.push({t:'op',v:op,line});i+=op.length}
  return{toks,incl,defs}}
function esc(ch){return{n:'\n',t:'\t',r:'\r','0':'\0','\\':'\\','"':'"',"'":"'"}[ch]??ch}
function expandMacros(toks,defs){const out=[];const rec=(t,depth)=>{if(t.t==='id'&&defs[t.v]&&depth<20){for(const x of defs[t.v])rec({...x,line:t.line},depth+1)}else out.push(t)};for(const t of toks)rec(t,0);return out}

/* ================= TYPES ================= */
const INT={i8:1,u8:1,i16:1,u16:1,i32:1,u32:1,char:1,bool:1};
const isInt=t=>!!INT[t],isNum=t=>isInt(t)||t==='f';
const SIZE={i8:1,u8:1,char:1,bool:1,i16:2,u16:2,i32:4,u32:4,f:4,S:6};
const CLASSES={Servo:'Servo',LiquidCrystal_I2C:'LCD',LiquidCrystal:'LCD',Adafruit_LiquidCrystal:'LCD',Adafruit_NeoPixel:'Neo',DHT:'DHT',String:'S',ESP32Servo:'Servo',Adafruit_SSD1306:'OLED',Keypad:'Keypad',Stepper:'Stepper',IRrecv:'IR',decode_results:'IRres',MPU6050:'MPU',HX711:'HX711',NewPing:'NewPing'};
const TYPEWORDS=new Set(['void','int','long','short','unsigned','signed','float','double','bool','boolean','char','byte','word','String','size_t','uint8_t','int8_t','uint16_t','int16_t','uint32_t','int32_t','uint64_t','int64_t','const','static','volatile','auto','unsigned_long']);
function isTypeStart(tk){return tk&&tk.t==='id'&&(TYPEWORDS.has(tk.v)||CLASSES[tk.v])}
function promote(a,b){if(a==='f'||b==='f')return'f';if(a==='u32'||b==='u32')return'u32';if(a==='i32'||b==='i32')return'i32';if(a==='u16'||b==='u16')return'u16';return'i16'}
const WRAP={i8:'RT.w8s',u8:'RT.w8',i16:'RT.w16s',u16:'RT.w16',i32:'RT.w32s',u32:'RT.w32',char:'RT.w8s',bool:'RT.wb'};

/* ================= PARSER → JS CODEGEN ================= */
function compile(src,board){
  if(board)setBoard(board);
  src=preSrc(src);
  const pre=tokenize(src);
  const toks=expandMacros(pre.toks,pre.defs);
  let p=0;const peek=(o=0)=>toks[p+o],next=()=>toks[p++];
  const lineNow=()=>(toks[p]||toks[toks.length-1]||{line:1}).line;
  const err=(m,tk)=>{throw new CErr(m,(tk||toks[p]||toks[toks.length-1]||{line:1}).line)};
  const isOp=(v,o=0)=>{const t=peek(o);return t&&t.t==='op'&&t.v===v};
  const isId=(v,o=0)=>{const t=peek(o);return t&&t.t==='id'&&t.v===v};
  const expect=(v)=>{const t=next();if(!t||t.v!==v||t.t==='str')err(`Expected "${v}"${t?` before "${t.t==='str'?'"'+t.v+'"':t.v}"`:' at the end of the code'}. Check for a missing ${v===';'?'semicolon':v}.`,t||toks[toks.length-1]);return t};
  const ident=()=>{const t=next();if(!t||t.t!=='id')err(`Expected a name here${t?` but found "${t.v}"`:''}.`,t);return t.v};

  // symbol tables
  const globals={};const funcs={};let scopes=[];let curFn=null;let tmpN=0,maxTmp=0;const statics=[];
  const lookup=name=>{for(let i=scopes.length-1;i>=0;i--)if(scopes[i][name])return scopes[i][name];return globals[name]};
  const declare=(name,info,tk)=>{const sc=scopes.length?scopes[scopes.length-1]:globals;if(sc[name]&&scopes.length&&sc[name].scope===scopes.length)err(`"${name}" is already declared in this block.`,tk);info.scope=scopes.length;sc[name]=info;return info};
  const tmp=()=>{const n='__t'+(tmpN++);if(tmpN>maxTmp)maxTmp=tmpN;return n};

  function parseType(){
    let q={unsigned:false,signed:false,long:0,short:false,const:false,static:false},base=null,tk=peek();
    while(peek()&&peek().t==='id'){const v=peek().v;
      if(v==='const'){q.const=true;p++}else if(v==='static'){q.static=true;p++}else if(v==='volatile'||v==='register'||v==='inline'){p++}
      else if(v==='unsigned'){q.unsigned=true;p++}else if(v==='signed'){q.signed=true;p++}else if(v==='long'){q.long++;p++}else if(v==='short'){q.short=true;p++}
      else if(!base&&(TYPEWORDS.has(v)||CLASSES[v])){base=v;p++}else break}
    let t;
    if(!base){if(q.long)t=q.unsigned?'u32':'i32';else if(q.short)t=q.unsigned?'u16':'i16';else if(q.unsigned)t='u16';else if(q.signed)t='i16';else err('Expected a type such as int, float or void.',tk)}
    else switch(base){
      case'int':t=q.long?(q.unsigned?'u32':'i32'):(q.unsigned?'u16':'i16');break;
      case'char':t=q.unsigned?'u8':'char';break;
      case'double':case'float':t='f';break;
      case'bool':case'boolean':t='bool';break;
      case'byte':case'uint8_t':t='u8';break;case'int8_t':t='i8';break;
      case'word':case'uint16_t':t='u16';break;case'int16_t':t='i16';break;
      case'uint32_t':case'size_t':case'uint64_t':t='u32';break;case'int32_t':case'int64_t':t='i32';break;
      case'void':t='void';break;case'String':t='S';break;case'auto':t='auto';break;
      default:t=CLASSES[base]?'obj:'+base:base}
    let ptr=0;while(isOp('*')){p++;ptr++;while(isId('const'))p++}
    if(ptr){if(t==='char')t='S';else if(ptr)err('Pointers are not supported in Circuit Studio yet — use arrays or global variables instead.',tk)}
    if(isOp('&')){err('Reference parameters (&) are not supported yet — return a value or use a global variable.',peek())}
    return{t,const:q.const,static:q.static}}

  /* ---------- expressions: each returns {c, t, lv?} ---------- */
  const BIN=[['||'],['&&'],['|'],['^'],['&'],['==','!='],['<','>','<=','>='],['<<','>>'],['+','-'],['*','/','%']];
  function cvt(e,to){
    if(!to||to==='auto'||to==='void')return e.c;
    const f=e.t;
    if(to==='S'){if(f==='S')return e.c;return`RT.str(${e.c},'${f}')`}
    if(to==='f'){if(f==='S'||f==='arr')err('Cannot use text where a number is expected.');return f==='f'?e.c:`(${e.c})`}
    if(isInt(to)){if(f==='S')err('Cannot store text in a number variable — use toInt() to convert.');if(f===to)return e.c;
      if(to==='bool')return`(${e.c}?1:0)`;
      if(f==='f')return`${WRAP[to]}(Math.trunc(${e.c}))`;
      const RG={bool:[0,1],u8:[0,255],char:[-128,127],i8:[-128,127],i16:[-32768,32767],u16:[0,65535],i32:[-2147483648,2147483647],u32:[0,4294967295]};
      const a=RG[f],b=RG[to];if(a&&b&&a[0]>=b[0]&&a[1]<=b[1])return e.c;
      return`${WRAP[to]}(${e.c})`}
    if(to.startsWith('obj:'))return e.c;
    return e.c}
  function expr(){return assign()}
  function exprList(){const a=[expr()];while(isOp(',')){p++;a.push(expr())}if(a.length===1)return a[0];return{c:'('+a.map(x=>x.c).join(',')+')',t:a[a.length-1].t}}
  function assign(){
    const lhsStart=p;const l=ternary();
    const t=peek();
    if(t&&t.t==='op'&&['=','+=','-=','*=','/=','%=','&=','|=','^=','<<=','>>='].includes(t.v)){
      p++;if(!l.lv)err('The left side of "'+t.v+'" must be a variable.',t);
      if(l.const)err(`"${l.name}" is const and cannot be changed.`,t);
      const r=assign();
      if(t.v==='='){
        if(l.t==='arr')err('Arrays cannot be assigned all at once — set each element.',t);
        return l.lv(cvt(r,l.t),l.t)}
      const op=t.v.slice(0,-1);
      if(op==='+'&&l.t==='S')return l.lvop(cur=>`(${cur}+RT.str(${r.c},'${r.t}'))`);
      const rt=promote(l.t==='char'?'i16':l.t,r.t);
      return l.lvop(cur=>cvt({c:binc(op,{c:cur,t:l.t},r,rt),t:rt},l.t))}
    return l}
  function binc(op,a,b,rt){
    if(rt==='f'){if(op==='%')return`RT.fmod(${a.c},${b.c})`;if(['&','|','^','<<','>>'].includes(op))err('Bitwise operators need whole numbers, not floats.');return`(${a.c}${op}${b.c})`}
    const w=WRAP[rt];
    if(op==='/')return`${w}(RT.idiv(${a.c},${b.c}))`;
    if(op==='%')return`${w}(RT.imod(${a.c},${b.c}))`;
    if(op==='*')return`${w}(RT.imul(${a.c},${b.c}))`;
    if(op==='>>')return rt[0]==='u'?`${w}((${a.c})>>>(${b.c}))`:`${w}((${a.c})>>(${b.c}))`;
    if(op==='<<')return`${w}(RT.shl(${a.c},${b.c}))`;
    return`${w}((${a.c})${op}(${b.c}))`}
  function ternary(){const c=binary(0);if(isOp('?')){p++;const a=assign();expect(':');const b=assign();
      let t=a.t===b.t?a.t:(a.t==='S'||b.t==='S')?'S':promote(a.t,b.t);
      return{c:`(${c.c}?${cvt(a,t)}:${cvt(b,t)})`,t}}return c}
  function binary(lv){
    if(lv>=BIN.length)return unary();
    let a=binary(lv+1);
    while(peek()&&peek().t==='op'&&BIN[lv].includes(peek().v)){
      const op=next().v,b=binary(lv+1);
      if(op==='&&'||op==='||'){a={c:`((${a.c})${op}(${b.c})?1:0)`,t:'bool'};continue}
      if(['==','!=','<','>','<=','>='].includes(op)){
        if(a.t==='S'||b.t==='S'){a={c:`(RT.str(${a.c},'${a.t}')${op==='=='?'===':op==='!='?'!==':op}RT.str(${b.c},'${b.t}')?1:0)`,t:'bool'};continue}
        let ac=a.c,bc=b.c;
        // C compares signed against unsigned by converting; keep simple numeric compare
        a={c:`((${ac})${op==='=='?'===':op==='!='?'!==':op}(${bc})?1:0)`,t:'bool'};continue}
      if(op==='+'&&(a.t==='S'||b.t==='S')){a={c:`(RT.str(${a.c},'${a.t}')+RT.str(${b.c},'${b.t}'))`,t:'S'};continue}
      if(a.t==='S'||b.t==='S')err(`The "${op}" operator does not work on text.`);
      const rt=promote(a.t==='char'?'i16':a.t,b.t==='char'?'i16':b.t);
      a={c:binc(op,a,b,rt),t:rt}}
    return a}
  function unary(){
    const t=peek();
    if(t&&t.t==='op'){
      if(t.v==='!'){p++;const e=unary();return{c:`(${e.c}?0:1)`,t:'bool'}}
      if(t.v==='-'){p++;const e=unary();if(e.t==='f')return{c:`(-(${e.c}))`,t:'f'};const rt=promote(e.t==='char'?'i16':e.t,'i16');return{c:`${WRAP[rt]}(-(${e.c}))`,t:rt}}
      if(t.v==='+'){p++;return unary()}
      if(t.v==='~'){p++;const e=unary();const rt=promote(e.t,'i16');return{c:`${WRAP[rt]}(~(${e.c}))`,t:rt}}
      if(t.v==='++'||t.v==='--'){p++;const e=unary();if(!e.lv)err(`"${t.v}" needs a variable.`,t);const d=t.v==='++'?'+':'-';
        return e.lvop(cur=>e.t==='f'?`(${cur}${d}1)`:`${WRAP[e.t]||''}(${cur}${d}1)`)}
      if(t.v==='&'||t.v==='*')err('Pointers are not supported in Circuit Studio yet.',t);
      if(t.v==='('&&isTypeStart(peek(1))&&!(peek(1).v==='String'&&isOp('(',2))){
        // cast
        const save=p;p++;let ty;try{ty=parseType()}catch(e){p=save;return postfix()}
        if(!isOp(')')){p=save;return postfix()}p++;const e=unary();return{c:cvt(e,ty.t),t:ty.t}}
    }
    if(t&&t.t==='id'&&t.v==='sizeof'){p++;expect('(');let sz;
      if(isTypeStart(peek())&&isOp(')',1)){const ty=parseType();sz=SIZE[ty.t]||2}
      else{const save=p;const e=expr();sz=e.size!=null?e.size:(SIZE[e.t]||2);void save}
      expect(')');return{c:String(sz),t:'u16'}}
    return postfix()}
  function postfix(){
    let e=primary();
    for(;;){
      const t=peek();if(!t||t.t!=='op')break;
      if(t.v==='['){p++;const i=expr();expect(']');
        if(e.t==='S'){e={c:`RT.chAt(${e.c},${i.c})`,t:'char'};continue}
        if(e.t!=='arr')err('Only arrays can be used with [ ].',t);
        const arrC=e.c,et=e.et,dims=e.dims.slice(1),isConst=e.const;
        if(dims.length){e={c:`${arrC}[${i.c}]`,t:'arr',et,dims,const:isConst,size:dims.reduce((a,b)=>a*b,1)*(SIZE[et]||2)};continue}
        const ic=i.c;
        e={c:`RT.ag(${arrC},${ic})`,t:et,const:isConst,size:SIZE[et]||2,
          lv:(v)=>({c:`RT.as(${arrC},${ic},${v})`,t:et}),
          lvop:(f)=>{const ti=tmp();return{c:`(${ti}=${ic},RT.as(${arrC},${ti},${f(`RT.ag(${arrC},${ti})`)}))`,t:et}},
          post:(d)=>{const ti=tmp(),tv=tmp();return{c:`(${ti}=${ic},${tv}=RT.ag(${arrC},${ti}),RT.as(${arrC},${ti},${et==='f'?`${tv}${d}1`:`${WRAP[et]}(${tv}${d}1)`}),${tv})`,t:et}}};
        continue}
      if(t.v==='++'||t.v==='--'){p++;if(!e.post)err(`"${t.v}" needs a variable.`,t);e=e.post(t.v[0]);continue}
      if(t.v==='.'||t.v==='->'){p++;const m=ident();
        if(isOp('(')){p++;const args=callArgs();e=method(e,m,args,t);continue}
        err(`"${m}" is not a value you can read — did you mean ${m}()?`,t)}
      break}
    return e}
  function callArgs(){const a=[];if(isOp(')')){p++;return a}a.push(expr());while(isOp(',')){p++;a.push(expr())}expect(')');return a}
  function varRef(name,info){
    const js=info.js;
    if(info.cval!=null)return{c:String(info.cval),t:info.t,const:true,name,size:SIZE[info.t]||2};
    if(info.t==='arr')return{c:js,t:'arr',et:info.et,dims:info.dims,const:info.const,size:info.dims.reduce((a,b)=>a*b,1)*(SIZE[info.et]||2)};
    const t=info.t;
    return{c:js,t,const:info.const,name,size:SIZE[t]||2,
      lv:(v)=>({c:`(${js}=${v})`,t}),
      lvop:(f)=>({c:`(${js}=${f(js)})`,t}),
      post:(d)=>{const tv=tmp();return{c:`(${tv}=${js},${js}=${t==='f'?`${tv}${d}1`:`${WRAP[t]}(${tv}${d}1)`},${tv})`,t}}}}
  function primary(){
    const t=next();if(!t)err('The code ends too early — check for a missing } or ).');
    if(t.t==='num'){const fl=t.fl;return{c:String(t.v),t:fl?'f':(t.u&&t.l)||t.v>2147483647?'u32':t.l||t.v>32767?(t.u?'u32':'i32'):t.u?'u16':'i16'}}
    if(t.t==='str')return{c:JSON.stringify(t.v),t:'S'};
    if(t.t==='chr')return{c:String(t.v),t:'char'};
    if(t.t==='op'&&t.v==='('){const e=exprList();expect(')');return e.lv?e:{c:`(${e.c})`,t:e.t,size:e.size}}
    if(t.t==='op'&&t.v==='{')err('A { … } list can only be used to set up an array.',t);
    if(t.t!=='id')err(`Unexpected "${t.v}".`,t);
    const name=t.v;
    if(name==='true')return{c:'1',t:'bool'};if(name==='false')return{c:'0',t:'bool'};
    if(name==='Serial'||name==='Wire'||name==='Serial1'||name==='Serial2'){return{c:name==='Wire'?'RT.Wire':'RT.Serial',t:'obj:'+name}}
    if(name==='IrReceiver'||name==='WiFi'){return{c:name==='WiFi'?'RT.WiFi':'RT.IrRx',t:'obj:'+name}}
    // type-style casts: int(x), float(x), String(x)
    if(isOp('(')&&(['int','float','double','byte','long','char','word','bool','boolean','String','unsigned'].includes(name))){
      p++;const args=callArgs();
      if(name==='String'){if(!args.length)return{c:'""',t:'S'};return{c:args.length>1?`RT.strB(${args[0].c},'${args[0].t}',${args[1].c})`:`RT.str(${args[0].c},'${args[0].t}')`,t:'S'}}
      const ty={int:'i16',float:'f',double:'f',byte:'u8',long:'i32',char:'char',word:'u16',bool:'bool',boolean:'bool',unsigned:'u16'}[name];
      if(args.length!==1)err(`${name}() takes one value.`,t);
      if(args[0].t==='S')err(`Use .toInt() or .toFloat() to turn text into a number.`,t);
      return{c:cvt(args[0],ty),t:ty}}
    if(isOp('(')){p++;const args=callArgs();return call(name,args,t)}
    const info=lookup(name);
    if(info)return varRef(name,info);
    if(CONSTS[name]!=null)return{c:String(CONSTS[name][0]),t:CONSTS[name][1]};
    if(funcs[name]){if(funcs[name].params.length)err(`"${name}" is a function — call it with ${name}().`,t);return{c:'f_'+name,t:'fn'}}
    err(`"${name}" was not declared. Check the spelling, or declare it first (for example: int ${name} = 0;).`,t)}

  /* ---------- builtin function calls ---------- */
  function A(args,n,name,tk){if(typeof n==='number'?args.length!==n:(args.length<n[0]||args.length>n[1]))err(`${name}() takes ${typeof n==='number'?n:n[0]+' to '+n[1]} value${(typeof n==='number'?n:n[1])===1?'':'s'}, but got ${args.length}.`,tk)}
  function call(name,args,tk){
    const f=funcs[name];
    if(f){if(args.length!==f.params.length)err(`${name}() expects ${f.params.length} value${f.params.length===1?'':'s'}, but got ${args.length}.`,tk);
      return{c:`(yield* f_${name}(${args.map((a,i)=>f.params[i].t==='arr'?a.c:cvt(a,f.params[i].t)).join(',')}))`,t:f.ret}}
    const c=args.map(a=>a.c);
    const num=(i,t='f')=>cvt(args[i],t);
    switch(name){
      case'pinMode':A(args,2,name,tk);return{c:`RT.pinMode(${c[0]},${c[1]})`,t:'void'};
      case'digitalWrite':A(args,2,name,tk);return{c:`RT.digitalWrite(${c[0]},${c[1]})`,t:'void'};
      case'digitalRead':A(args,1,name,tk);return{c:`RT.digitalRead(${c[0]})`,t:'i16'};
      case'analogRead':A(args,1,name,tk);return{c:`RT.analogRead(${c[0]})`,t:'i16'};
      case'analogWrite':A(args,2,name,tk);return{c:`RT.analogWrite(${c[0]},${num(1,'i16')})`,t:'void'};
      case'analogReference':return{c:'0',t:'void'};
      case'analogReadResolution':return{c:`RT.adcRes(${c[0]})`,t:'void'};
      case'analogWriteResolution':case'analogWriteFrequency':return{c:'0',t:'void'};
      case'makeKeymap':A(args,1,name,tk);return{c:c[0],t:args[0].t,et:args[0].et,dims:args[0].dims};
      case'ledcSetup':return{c:`RT.ledcSetup(${c.join(',')})`,t:'f'};
      case'ledcAttachPin':return{c:`RT.ledcAttachPin(${c.join(',')})`,t:'void'};
      case'ledcAttach':return{c:`RT.ledcAttach(${c.join(',')})`,t:'bool'};
      case'ledcAttachChannel':return{c:`RT.ledcAttach(${c[0]},${c[1]},${c[2]},${c[3]})`,t:'bool'};
      case'ledcWrite':A(args,2,name,tk);return{c:`RT.ledcWrite(${c[0]},${num(1,'i32')})`,t:'void'};
      case'ledcWriteTone':return{c:`RT.ledcTone(${c[0]},${num(1)})`,t:'void'};
      case'ledcDetachPin':case'ledcDetach':return{c:'0',t:'void'};
      case'touchRead':return{c:`RT.touchRead(${c[0]})`,t:'u16'};
      case'hallRead':return{c:'0',t:'i16'};
      case'temperatureRead':return{c:'45.5',t:'f'};
      case'delay':A(args,1,name,tk);return{c:`(yield RT.dly(${num(0)}))`,t:'void'};
      case'delayMicroseconds':A(args,1,name,tk);return{c:`(yield RT.dly(${num(0)}/1000))`,t:'void'};
      case'yield':return{c:`(yield 0)`,t:'void'};
      case'millis':A(args,0,name,tk);return{c:`RT.millis()`,t:'u32'};
      case'micros':A(args,0,name,tk);return{c:`RT.micros()`,t:'u32'};
      case'tone':A(args,[2,3],name,tk);return{c:`RT.tone(${c[0]},${num(1)}${args[2]?','+num(2):''})`,t:'void'};
      case'noTone':A(args,1,name,tk);return{c:`RT.noTone(${c[0]})`,t:'void'};
      case'pulseIn':A(args,[2,3],name,tk);return{c:`RT.pulseIn(${c[0]},${c[1]}${args[2]?','+num(2):''})`,t:'u32'};
      case'map':A(args,5,name,tk);return{c:`RT.w32s(RT.map(${args.map(a=>cvt(a,'i32')).join(',')}))`,t:'i32'};
      case'constrain':{A(args,3,name,tk);const t=args.some(a=>a.t==='f')?'f':promote(args[0].t,'i16');return{c:`RT.constrain(${c.join(',')})`,t}}
      case'min':case'max':{A(args,2,name,tk);const t=args.some(a=>a.t==='f')?'f':promote(args[0].t,args[1].t);return{c:`Math.${name}(${c.join(',')})`,t}}
      case'abs':{A(args,1,name,tk);const t=args[0].t==='f'?'f':promote(args[0].t,'i16');return{c:`Math.abs(${c[0]})`,t}}
      case'sq':{A(args,1,name,tk);const t=args[0].t==='f'?'f':promote(args[0].t,'i16');return{c:t==='f'?`((${c[0]})**2)`:`${WRAP[t]}(RT.imul(${c[0]},${c[0]}))`,t}}
      case'pow':A(args,2,name,tk);return{c:`Math.pow(${c.join(',')})`,t:'f'};
      case'sqrt':case'sin':case'cos':case'tan':case'asin':case'acos':case'atan':case'exp':case'log':case'log10':case'fabs':case'floor':case'ceil':case'atan2':case'fmin':case'fmax':case'hypot':
        return{c:`Math.${name==='fabs'?'abs':name==='fmin'?'min':name==='fmax'?'max':name}(${c.join(',')})`,t:'f'};
      case'round':case'lround':A(args,1,name,tk);return{c:`RT.round(${c[0]})`,t:'i32'};
      case'random':A(args,[1,2],name,tk);return{c:`RT.random(${args.map(a=>cvt(a,'i32')).join(',')})`,t:'i32'};
      case'randomSeed':return{c:`RT.randomSeed(${c[0]||0})`,t:'void'};
      case'bitRead':A(args,2,name,tk);return{c:`(((${c[0]})>>(${c[1]}))&1)`,t:'i16'};
      case'bit':return{c:`(1<<(${c[0]}))`,t:'i32'};
      case'highByte':return{c:`(((${c[0]})>>8)&255)`,t:'u8'};case'lowByte':return{c:`((${c[0]})&255)`,t:'u8'};
      case'isDigit':case'isAlpha':case'isAlphaNumeric':case'isSpace':case'isUpperCase':case'isLowerCase':case'isPunct':return{c:`RT.${name}(${c[0]})`,t:'bool'};
      case'toUpperCase':case'toLowerCase':return{c:`RT.${name}(${c[0]})`,t:'char'};
      case'digitalPinToInterrupt':return{c:`RT.pin2irq(${c[0]})`,t:'i16'};
      case'attachInterrupt':{A(args,3,name,tk);const fn=toks[p-1-0];return{c:`RT.attachInterrupt(${c[0]},${args[1].fnRef||c[1]},${c[2]})`,t:'void'}}
      case'detachInterrupt':return{c:`RT.detachInterrupt(${c[0]})`,t:'void'};
      case'interrupts':case'noInterrupts':return{c:'0',t:'void'};
      case'setup':case'loop':break;
    }
    if(lookup(name))err(`"${name}" is a variable, not a function.`,tk);
    err(`"${name}()" is not a known function. Check the spelling, or define it (for example: void ${name}() { … }).`,tk)}
  function method(e,m,args,tk){
    const c=args.map(a=>a.c);
    if(e.t==='S'){
      const mut={toUpperCase:1,toLowerCase:1,trim:1,replace:1,concat:1,remove:1};
      if(mut[m]){if(!e.lv)err(`${m}() changes the String, so it must be used on a String variable.`,tk);
        if(m==='concat')return e.lv(`(${e.c}+RT.str(${c[0]},'${args[0].t}'))`,'S');
        return e.lv(`RT.Sm.${m}(${[e.c,...c].join(',')})`,'S')}
      const rt={length:'u16',charAt:'char',indexOf:'i16',lastIndexOf:'i16',substring:'S',toInt:'i32',toFloat:'f',equals:'bool',equalsIgnoreCase:'bool',startsWith:'bool',endsWith:'bool',compareTo:'i16',c_str:'S',isEmpty:'bool'}[m];
      if(!rt)err(`Strings don't have a ${m}() function.`,tk);
      return{c:`RT.Sm.${m}(${[e.c,...args.map(a=>a.t==='char'?`String.fromCharCode(${a.c})`:a.c)].join(',')})`,t:rt}}
    if(!String(e.t).startsWith('obj:'))err(`Only objects such as Serial or lcd have functions you can call with ".${m}()".`,tk);
    const cls=e.t.slice(4);
    if(m==='print'||m==='println'||m==='write'){
      if(m==='write')return{c:`${e.c}.write(${c[0]},'${args[0]?args[0].t:'void'}')`,t:'u16'};
      return{c:`${e.c}.${m}(${args[0]?`${c[0]},'${args[0].t}'`:`"",'S'`}${args[1]?','+c[1]:''})`,t:'u16'}}
    const RET={available:'i16',read:'i16',peek:'i16',parseInt:'i32',parseFloat:'f',readString:'S',readStringUntil:'S',
      readTemperature:'f',readHumidity:'f',computeHeatIndex:'f',Color:'u32',ColorHSV:'u32',gamma32:'u32',numPixels:'u16',getPixelColor:'u32',getBrightness:'u8',
      attached:'bool',readMicroseconds:'i16',
      begin:'i16',getKey:'char',waitForKey:'char',isPressed:'bool',getState:'i16',keyStateChanged:'bool',
      getAngleX:'f',getAngleY:'f',getAngleZ:'f',getAccX:'f',getAccY:'f',getAccZ:'f',getGyroX:'f',getGyroY:'f',getGyroZ:'f',getTemp:'f',getAccAngleX:'f',getAccAngleY:'f',
      get_units:'f',get_value:'f',is_ready:'bool',get_scale:'f',read_average:'i32',
      decode:'bool',ir_command:'u16',ir_address:'u16',ir_decodedRawData:'u32',ir_protocol:'i16',ir_flags:'i16',ir_value:'u32',ir_bits:'i16',ir_decode_type:'i16',
      ping_cm:'u16',ping_in:'u16',ping:'u32',ping_median:'u32',convert_cm:'u16',
      width:'i16',height:'i16',getCursorX:'i16',getCursorY:'i16',getRotation:'i16',
      status:'i16',localIP:'S',RSSI:'i16',macAddress:'S',SSID:'S',isConnected:'bool',softAPIP:'S',
      currentPosition:'i32',distanceToGo:'i32'};
    if(cls==='HX711'&&m==='read')rt='i32';
    let rt=RET[m]||'void';if(cls==='Servo'&&m==='read')rt='i16';
    const casted=(cls==='Neo'||e.t==='obj:Adafruit_NeoPixel')&&(m==='setPixelColor'||m==='fill')?args.map(a=>cvt(a,a.t==='f'?'i32':a.t)):c;
    return{c:`RT.call(${e.c},${JSON.stringify(m)},[${casted.join(',')}])`,t:rt}}

  /* ---------- statements ---------- */
  function guard(){return'if(++RT.ops>RT.opLim)yield -1;'}
  function block(){expect('{');scopes.push({});let out='';while(!isOp('}')){if(!peek())err('Missing } at the end of a block.');out+=stmt()}p++;scopes.pop();return'{'+out+'}'}
  function stmtScoped(){if(isOp('{'))return block();scopes.push({});const s=stmt();scopes.pop();return'{'+s+'}'}
  function stmt(){
    const t=peek();const ln=t.line;const L=`RT.ln=${ln};`;
    if(t.t==='op'&&t.v==='{')return block();
    if(t.t==='op'&&t.v===';'){p++;return''}
    if(t.t==='id')switch(t.v){
      case'if':{p++;expect('(');const c=exprList();expect(')');const a=stmtScoped();let b='';if(isId('else')){p++;b='else '+stmtScoped()}return`${L}if(${c.c})${a}${b}`}
      case'while':{p++;expect('(');const c=exprList();expect(')');const b=stmtScoped();return`${L}while(${c.c}){${guard()}${b}}`}
      case'do':{p++;const b=stmtScoped();if(!isId('while'))err('Expected "while" after do { … }.');p++;expect('(');const c=exprList();expect(')');expect(';');return`${L}do{${guard()}${b}}while(${c.c});`}
      case'for':{p++;expect('(');scopes.push({});let init='';
        if(isOp(';'))p++;else if(isTypeStart(peek())&&!(isId('String')&&isOp('(',1)))init=declStmt(true);else{init=exprList().c;expect(';')}
        const c=isOp(';')?{c:'1'}:exprList();expect(';');const u=isOp(')')?{c:''}:exprList();expect(')');const b=stmtScoped();scopes.pop();
        return`${L}{${init.replace(/;$/,'')};for(;${c.c};${u.c}){${guard()}${b}}}`}
      case'switch':{p++;expect('(');const c=exprList();expect(')');expect('{');scopes.push({});let out=`${L}switch(${c.c}){`;
        while(!isOp('}')){if(isId('case')){p++;const v=ternary();expect(':');out+=`case ${v.c}:`}else if(isId('default')){p++;expect(':');out+='default:'}else out+=stmt()}
        p++;scopes.pop();return out+'}'}
      case'break':p++;expect(';');return'break;';
      case'continue':p++;expect(';');return'continue;';
      case'return':{p++;if(isOp(';')){p++;return'return;'}const e=exprList();expect(';');if(curFn&&curFn.ret==='void')err('This function is void, so it cannot return a value.',t);return`${L}return ${cvt(e,curFn?curFn.ret:'void')};`}
      case'goto':err('goto is not supported.',t);
    }
    if(isTypeStart(t)&&!(isId('String')&&isOp('(',1))&&!(['int','float','long','byte','char','bool','word'].includes(t.v)&&isOp('(',1)))return L+declStmt(false);
    const e=exprList();expect(';');return`${L}${e.c};`}
  let lastCount=0;
  function arrInit(et,dims,tk){
    // returns JS code building a (possibly nested) array
    const build=(d)=>{
      if(d===dims.length){const e=assign();return cvt(e,et)}
      if(isOp('{')){p++;const items=[];while(!isOp('}')){items.push(build(d+1));if(isOp(','))p++;else break}expect('}');
        const n=dims[d];const fill=d+1<dims.length?`RT.mk([${dims.slice(d+1)}],${zero(et)})`:zero(et);
        if(d===0)lastCount=items.length;if(n==null)return`[${items.join(',')}]`;
        if(items.length>n)err(`Too many values for an array of ${n}.`,tk);
        return`RT.pad([${items.join(',')}],${n},()=>${fill})`}
      if(peek()&&peek().t==='str'&&et==='char'){const s=next().v;return JSON.stringify(s)}
      err('Expected { … } with the array values.',tk)};
    return build(0)}
  const zero=t=>t==='S'?'""':'0';
  function declStmt(inFor){
    const tk=peek();const ty=parseType();let out='';
    if(ty.t==='void')err('Variables cannot be void.',tk);
    do{
      const ntk=peek();const name=ident();
      if(isOp('(')&&!inFor&&!ty.t.startsWith('obj:'))err(`Functions must be defined outside other functions. Did you forget a } before "${name}"?`,ntk);
      const dims=[];while(isOp('[')){p++;if(isOp(']')){p++;dims.push(null)}else{const d=ternary();expect(']');let v;try{v=Function('RT','return '+d.c)(RTSTUB);if(!(v>0))throw 0}catch(e){err('Array sizes must be fixed numbers.',ntk)}dims.push(v)}}
      const isStatic=ty.static&&scopes.length>0;
      let js=(scopes.length===0||isStatic)?(isStatic?`s_${curFn.name}_${name}`:`g_${name}`):`v_${name}`;
      if(scopes.length&&!isStatic)js=`v_${name}_${scopes.length}`;
      let init;
      if(ty.t.startsWith('obj:')){
        const cls=ty.t.slice(4);let args=[];
        if(isOp('(')){p++;args=callArgs()}else if(isOp('=')){p++;const cn=ident();if(cn!==cls)err(`Expected ${cls}(…) here.`,ntk);expect('(');args=callArgs()}
        init=`RT.make(${JSON.stringify(cls)},[${args.map(a=>a.c).join(',')}])`;
        declare(name,{t:ty.t,js,const:false},ntk)}
      else if(dims.length){
        let et=ty.t;
        if(et==='char'&&dims.length===1){// char array used as a string
          if(isOp('=')){p++;const s=next();if(s.t!=='str')err('Use a "text" value for a char array.',s);init=JSON.stringify(s.v)}else init='""';
          declare(name,{t:'S',js,const:ty.const},ntk)}
        else{
          if(isOp('=')){p++;const savedP=p;init=arrInit(et,dims,ntk);
            if(dims[0]==null){// count items
              dims[0]=lastCount}}
          else{if(dims.some(d=>d==null))err('Give the array a size, like int values[5];',ntk);init=`RT.mk([${dims}],${zero(et)})`}
          declare(name,{t:'arr',et,dims,js,const:ty.const},ntk)}}
      else{
        let t=ty.t;let e=null;
        if(isOp('=')){p++;e=assign();if(t==='auto')t=e.t;init=cvt(e,t)}else if(isOp('(')&&t==='S'){p++;const a=callArgs();init=a.length?`RT.str(${a[0].c},'${a[0].t}')`:'""'}
        else{if(t==='auto')err('auto needs a starting value.',ntk);init=zero(t)}
        const inf=declare(name,{t,js,const:ty.const},ntk);if(ty.const&&init&&isNum(t)&&!/yield|RT\.(?!w)/.test(init)){try{const v=Function('RT','return '+init)(RTSTUB);if(typeof v==='number'&&isFinite(v))inf.cval=v}catch(e){}}}
      if(isStatic){statics.push(`let ${js}=${init};`)}
      else if(scopes.length===0)out+=`${js}=${init};`;
      else out+=`let ${js}=${init};`;
      if(!isOp(','))break;p++}while(true);
    expect(';');return out}
  function topCount(code){let d=0,n=0,inS=false;for(let i=0;i<code.length;i++){const ch=code[i];if(inS){if(ch==='\\')i++;else if(ch==='"')inS=false;continue}if(ch==='"'){inS=true;continue}if(ch==='['||ch==='('){d++;if(d===1&&ch==='['){n=code[i+1]===']'?0:1}}else if(ch===']'||ch===')')d--;else if(ch===','&&d===1)n++}return n}

  /* ---------- top level ---------- */
  // pass 1: collect function signatures so calls before definitions work
  {const save=p;let depth=0;
    while(p<toks.length){const t=peek();
      if(t.t==='op'&&t.v==='{'){depth++;p++;continue}if(t.t==='op'&&t.v==='}'){depth--;p++;continue}
      if(depth===0&&isTypeStart(t)){const st=p;try{const ty=parseType();if(peek()&&peek().t==='id'&&isOp('(',1)){const name=ident();p++;const params=[];
          if(isId('void')&&isOp(')',1))p++;
          while(!isOp(')')){const pty=parseType();let pn=peek().t==='id'?ident():'_'+params.length;let isArr=false;while(isOp('[')){p++;while(!isOp(']'))p++;p++;isArr=true}params.push({t:isArr?'arr':pty.t,et:pty.t,name:pn});if(isOp(','))p++;else if(!isOp(')'))break}
          p++;if(isOp('{')||isOp(';')){if(funcs[name]&&isOp('{')&&funcs[name].defined)throw new CErr(`The function ${name}() is defined twice.`,t.line);funcs[name]=funcs[name]||{params,ret:ty.t,name};if(isOp('{'))funcs[name].defined=true}continue}}catch(e){if(e instanceof CErr&&/defined twice/.test(e.message))throw e}p=st+1;continue}
      p++}
    p=save}
  let gcode='',fcode='';
  while(p<toks.length){
    const t=peek();
    if(t.t==='op'&&t.v===';'){p++;continue}
    if(t.t==='id'&&(t.v==='using'||t.v==='typedef'||t.v==='struct'||t.v==='enum'||t.v==='class'||t.v==='template'))err(`"${t.v}" is not supported in Circuit Studio yet.`,t);
    if(!isTypeStart(t))err(`Unexpected "${t.v}" here. Code outside functions must be a variable or a function definition.`,t);
    const st=p;const ty=parseType();
    if(peek()&&peek().t==='id'&&isOp('(',1)&&!ty.t.startsWith('obj:')){
      const name=ident();p++;const f=funcs[name];curFn=f;scopes=[{}];tmpN=0;maxTmp=0;
      const pnames=[];
      if(isId('void')&&isOp(')',1))p++;
      let k=0;while(!isOp(')')){const ptk=peek();const pty=parseType();let pn=peek().t==='id'?ident():'_'+k;let isArr=false,dims=[];while(isOp('[')){p++;if(isOp(']')){dims.push(null)}else{const d=ternary();dims.push(+d.c)}expect(']');isArr=true}
        const js='p_'+pn;pnames.push(js);
        if(isArr)scopes[0][pn]={t:'arr',et:pty.t,dims:dims.map(d=>d==null?0:d),js,scope:1};else scopes[0][pn]={t:pty.t,js,scope:1,const:pty.const};
        if(isOp('='))err('Default parameter values are not supported yet.',ptk);
        k++;if(isOp(','))p++;else if(!isOp(')'))err('Expected , or ) in the parameter list.')}
      p++;
      if(isOp(';')){p++;scopes=[];curFn=null;continue}// prototype
      const body=block();
      const tdecl=maxTmp?`let ${Array.from({length:maxTmp},(_,i)=>'__t'+i).join(',')};`:'';
      fcode+=`function* f_${name}(${pnames.join(',')}){${tdecl}${guard()}${body}}\n`;
      scopes=[];curFn=null;continue}
    p=st;const d=declStmt(false);gcode+=d+'\n'}
  if(!funcs.setup||!funcs.setup.defined)throw new CErr('Your sketch needs a setup() function: void setup() { … }',1);
  if(!funcs.loop||!funcs.loop.defined)throw new CErr('Your sketch needs a loop() function: void loop() { … }',1);
  const gnames=Object.values(globals).map(g=>g.js);
  const js=`"use strict";let ${['__t0',...gnames].join(',')};\n${statics.join('\n')}\nfunction* __init(){${gcode}}\n${fcode}\nreturn{init:__init,setup:f_setup,loop:f_loop,isr:{${Object.keys(funcs).filter(n=>funcs[n].defined&&!funcs[n].params.length).map(n=>`${n}:f_${n}`).join(',')}}};`;
  let factory;try{factory=new Function('RT',js)}catch(e){throw new CErr('Internal compile error: '+e.message,1)}
  return{factory,includes:pre.incl,js}}

/* ================= CONSTANTS ================= */
const CONSTS={HIGH:[1,'i16'],LOW:[0,'i16'],INPUT:[0,'i16'],OUTPUT:[1,'i16'],INPUT_PULLUP:[2,'i16'],LED_BUILTIN:[13,'i16'],
  A0:[14,'i16'],A1:[15,'i16'],A2:[16,'i16'],A3:[17,'i16'],A4:[18,'i16'],A5:[19,'i16'],
  DEC:[10,'i16'],HEX:[16,'i16'],BIN:[2,'i16'],OCT:[8,'i16'],PI:[Math.PI,'f'],HALF_PI:[Math.PI/2,'f'],TWO_PI:[Math.PI*2,'f'],DEG_TO_RAD:[Math.PI/180,'f'],RAD_TO_DEG:[180/Math.PI,'f'],EULER:[Math.E,'f'],
  NEO_GRB:[82,'i16'],NEO_RGB:[6,'i16'],NEO_RGBW:[27,'i16'],NEO_GRBW:[210,'i16'],NEO_KHZ800:[0,'i16'],NEO_KHZ400:[256,'i16'],
  DHT11:[11,'i16'],DHT22:[22,'i16'],DHT21:[21,'i16'],AM2301:[21,'i16'],CHANGE:[1,'i16'],FALLING:[2,'i16'],RISING:[3,'i16'],
  LSBFIRST:[0,'i16'],MSBFIRST:[1,'i16'],NULL:[0,'i16'],
  SSD1306_SWITCHCAPVCC:[2,'i16'],SSD1306_EXTERNALVCC:[1,'i16'],SSD1306_WHITE:[1,'i16'],SSD1306_BLACK:[0,'i16'],SSD1306_INVERSE:[2,'i16'],WHITE:[1,'i16'],BLACK:[0,'i16'],INVERSE:[2,'i16'],
  ENABLE_LED_FEEDBACK:[1,'i16'],DISABLE_LED_FEEDBACK:[0,'i16'],NEC:[8,'i16'],
  WL_CONNECTED:[3,'i16'],WL_DISCONNECTED:[6,'i16'],WL_IDLE_STATUS:[0,'i16'],WL_CONNECT_FAILED:[4,'i16'],WIFI_STA:[1,'i16'],WIFI_AP:[2,'i16'],WIFI_AP_STA:[3,'i16'],
  NO_KEY:[0,'char'],PRESSED:[1,'i16'],RELEASED:[2,'i16'],HOLD:[3,'i16'],IDLE:[0,'i16']};


/* ================= RUNTIME ================= */
const w8=x=>x&255,w8s=x=>(x<<24)>>24,w16=x=>x&65535,w16s=x=>(x<<16)>>16,w32=x=>x>>>0,w32s=x=>x|0,wb=x=>x?1:0;
function fmtNum(v,t,arg){
  if(t==='S')return String(v);
  if(t==='char'&&arg==null)return String.fromCharCode(v&255);
  if(t==='f'){const d=arg==null?2:arg;if(!isFinite(v))return isNaN(v)?'nan':(v>0?'inf':'-inf');return v.toFixed(d)}
  if(t==='bool')return String(v?1:0);
  if(arg===16||arg===2||arg===8){let u=v<0?(t==='i32'?v>>>0:(t==='i8'||t==='char')?v&255:v&65535):v;return u.toString(arg).toUpperCase()}
  return String(v)}
class Runtime{
  constructor(hw){
    this.hw=hw;this.t=0;this.ops=0;this.opLim=400;this.ln=0;
    this.B=BOARD;const NP=BOARD.n;this.np=NP;this.adcBits=BOARD.adc;this.ledc={};this.ledcPin={};
    this.mode=new Array(NP).fill(0);this.out=new Array(NP).fill(0);this.pwm=new Array(NP).fill(-1);this.toneF=new Array(NP).fill(0);this.toneEnd=new Array(NP).fill(0);
    this.objs=[];this.serIn='';this.seed=1;this.isrs=[];this.lastLvl=new Array(NP).fill(-1);
    const self=this;
    this.w8=w8;this.w8s=w8s;this.w16=w16;this.w16s=w16s;this.w32=w32;this.w32s=w32s;this.wb=wb;
    this.Serial={begin(){},end(){},print(v,t,a){const s=fmtNum(v,t,a);hw.serial(s);return s.length},println(v,t,a){const s=fmtNum(v,t,a)+'\r\n';hw.serial(s);return s.length},
      write(v,t){const s=t==='S'?v:String.fromCharCode(v&255);hw.serial(s);return s.length},flush(){},setTimeout(){},
      available(){return self.serIn.length},read(){if(!self.serIn.length)return -1;const c=self.serIn.charCodeAt(0);self.serIn=self.serIn.slice(1);return c},peek(){return self.serIn.length?self.serIn.charCodeAt(0):-1},
      readString(){const s=self.serIn;self.serIn='';return s},readStringUntil(c){const ch=typeof c==='number'?String.fromCharCode(c):c;const i=self.serIn.indexOf(ch);let s;if(i<0){s=self.serIn;self.serIn=''}else{s=self.serIn.slice(0,i);self.serIn=self.serIn.slice(i+1)}return s},
      parseInt(){const m=self.serIn.match(/-?\d+/);if(!m)return 0;self.serIn=self.serIn.slice(m.index+m[0].length);return parseInt(m[0])},
      parseFloat(){const m=self.serIn.match(/-?\d+(\.\d+)?/);if(!m)return 0;self.serIn=self.serIn.slice(m.index+m[0].length);return parseFloat(m[0])}};
    this.WiFi={_t:-1,_ssid:'',begin(ssid){self.WiFi._t=self.t;self.WiFi._ssid=String(ssid||'');hw.serial&&0;return 1},status(){return self.WiFi._t>=0&&self.t-self.WiFi._t>1500?3:6},isConnected(){return self.WiFi.status()===3?1:0},
      localIP(){return self.WiFi.status()===3?'192.168.1.42':'0.0.0.0'},RSSI(){return -52},macAddress(){return '24:6F:28:E1:0A:42'},SSID(){return self.WiFi._ssid},mode(){},disconnect(){self.WiFi._t=-1},softAP(){return 1},softAPIP(){return '192.168.4.1'},setHostname(){}};
    this.IrRx={_last:null,_pin:-1,begin(p){self.IrRx._pin=p},enableIRIn(){},resume(){},decode(){const q=hw.ir?hw.ir(self.IrRx._pin):null;if(q){self.IrRx._last=q;return 1}return 0},
      ir_command(){return self.IrRx._last?self.IrRx._last.cmd:0},ir_address(){return 0},ir_decodedRawData(){const c=self.IrRx._last?self.IrRx._last.cmd:0;return (((~c&255)<<24)|((c&255)<<16)|(0xFF<<8)|0)>>>0},ir_protocol(){return 8},ir_flags(){return 0},printIRResultShort(){const c=self.IrRx._last?self.IrRx._last.cmd:0;hw.serial(`Protocol=NEC Address=0x0 Command=0x${c.toString(16).toUpperCase()} Raw-Data=0x${self.IrRx.ir_decodedRawData().toString(16).toUpperCase()} 32 bits LSB first\r\n`)}};
    this.Wire={begin(){},beginTransmission(){},endTransmission(){return 0},write(){return 1},requestFrom(){return 0},available(){return 0},read(){return -1},setClock(){}};
    this.Sm={toUpperCase:s=>s.toUpperCase(),toLowerCase:s=>s.toLowerCase(),trim:s=>s.trim(),replace:(s,a,b)=>s.split(typeof a==='number'?String.fromCharCode(a):a).join(typeof b==='number'?String.fromCharCode(b):b),
      remove:(s,i,n)=>n==null?s.slice(0,i):s.slice(0,i)+s.slice(i+n),length:s=>s.length,charAt:(s,i)=>s.charCodeAt(i)||0,indexOf:(s,x,f)=>s.indexOf(typeof x==='number'?String.fromCharCode(x):x,f||0),
      lastIndexOf:(s,x)=>s.lastIndexOf(typeof x==='number'?String.fromCharCode(x):x),substring:(s,a,b)=>s.substring(a,b),toInt:s=>{const m=s.trim().match(/^[-+]?\d+/);return m?parseInt(m[0]):0},
      toFloat:s=>{const v=parseFloat(s);return isNaN(v)?0:v},equals:(s,x)=>s===x?1:0,equalsIgnoreCase:(s,x)=>s.toLowerCase()===String(x).toLowerCase()?1:0,startsWith:(s,x)=>s.startsWith(x)?1:0,endsWith:(s,x)=>s.endsWith(x)?1:0,
      compareTo:(s,x)=>s<x?-1:s>x?1:0,c_str:s=>s,isEmpty:s=>s.length?0:1};
  }
  // helpers used by generated code
  str(v,t){return fmtNum(v,t)}strB(v,t,b){return fmtNum(v,t,b)}
  chAt(s,i){return s.charCodeAt(i)||0}
  idiv(a,b){if(b===0){this.warn('Division by zero');return a>=0?-1:1}return Math.trunc(a/b)}
  imod(a,b){if(b===0){this.warn('Division by zero');return a}return a%b}
  imul(a,b){const r=a*b;if(Number.isSafeInteger(r))return r;return Number(BigInt.asIntN(32,BigInt(Math.trunc(a))*BigInt(Math.trunc(b))))}
  shl(a,b){if(b>=32)return 0;const r=a*2**b;if(Number.isSafeInteger(r))return r;return Number(BigInt.asIntN(32,BigInt(Math.trunc(a))<<BigInt(b)))}
  fmod(a,b){return a%b}
  ag(a,i){if(i<0||i>=a.length){this.warn(`Array index ${i} is outside the array (size ${a.length})`);return 0}return a[i]}
  as(a,i,v){if(i<0||i>=a.length){this.warn(`Array index ${i} is outside the array (size ${a.length})`);return v}a[i]=v;return v}
  mk(dims,z){const f=d=>d===dims.length-1?new Array(dims[d]).fill(z):Array.from({length:dims[d]},()=>f(d+1));return f(0)}
  pad(a,n,f){while(a.length<n)a.push(f());return a}
  warn(m){if(!this._w||this._w[m]===undefined){this._w=this._w||{};this._w[m]=1;this.hw.warn(m+(this.ln?` (line ${this.ln})`:''))}}
  map(x,a,b,c,d){if(b===a)return c;return Math.trunc((x-a)*(d-c)/(b-a))+c}
  constrain(x,a,b){return x<a?a:x>b?b:x}
  round(x){return x>=0?Math.floor(x+.5):Math.ceil(x-.5)}
  randomSeed(s){this.seed=(s>>>0)||1}
  rnd(){let x=this.seed;x^=x<<13;x^=x>>>17;x^=x<<5;this.seed=x>>>0;return this.seed/4294967296}
  random(a,b){if(b===undefined){b=a;a=0}if(b<=a)return a;return a+Math.floor(this.rnd()*(b-a))}
  isDigit(c){return c>=48&&c<=57?1:0}isAlpha(c){return /[A-Za-z]/.test(String.fromCharCode(c))?1:0}isAlphaNumeric(c){return /[A-Za-z0-9]/.test(String.fromCharCode(c))?1:0}
  isSpace(c){return /\s/.test(String.fromCharCode(c))?1:0}isUpperCase(c){return c>=65&&c<=90?1:0}isLowerCase(c){return c>=97&&c<=122?1:0}isPunct(c){return /[!-\/:-@\[-`{-~]/.test(String.fromCharCode(c))?1:0}
  toUpperCase(c){return String.fromCharCode(c).toUpperCase().charCodeAt(0)}toLowerCase(c){return String.fromCharCode(c).toLowerCase().charCodeAt(0)}
  pin(p){p=Math.trunc(p);const B=this.B;if(!(p>=0&&p<B.n)||(B.nopin&&B.nopin.includes(p))){this.warn(`Pin ${p} does not exist on the ${B.name}`);return -1}return p}
  pinMode(p,m){p=this.pin(p);if(p<0)return;if(m===1&&this.B.ionly&&this.B.ionly.includes(p)){this.warn(`GPIO ${p} is input-only on the ESP32`);return}this.mode[p]=m;if(m!==1){this.pwm[p]=-1}}
  digitalWrite(p,v){p=this.pin(p);if(p<0)return;this.out[p]=v?1:0;this.pwm[p]=-1;if(this.mode[p]===0&&v)this.mode[p]=3/*pull-up via write*/;else if(this.mode[p]===3&&!v)this.mode[p]=0}
  digitalRead(p){p=this.pin(p);if(p<0)return 0;return this.hw.readV(p)>this.B.vref/2?1:0}
  analogRead(p){p=Math.trunc(p);const B=this.B;if(B.avr&&p>=0&&p<B.A.length)p=B.A[p];p=this.pin(p);if(p<0)return 0;const ok=B.avr?B.A.includes(p):B.apins.includes(p);if(!ok){this.warn(`analogRead() needs an analog pin on the ${B.name}`);return 0}this.t+=0.0001;const mx=(1<<this.adcBits)-1;return Math.max(0,Math.min(mx,Math.round(this.hw.readV(p)/B.vref*mx)))}
  adcRes(b){this.adcBits=Math.max(8,Math.min(12,Math.trunc(b)||10))}
  analogWrite(p,v){p=this.pin(p);if(p<0)return;v=Math.max(0,Math.min(255,v));if(this.B.pwm&&!this.B.pwm.includes(p)){this.digitalWrite(p,v>=128);this.warn(`Pin ${p} has no PWM (~) on the ${this.B.name} — use ${this.B.pwm.slice(0,6).join(', ')}… for analogWrite()`);return}
    if(this.mode[p]!==1)this.mode[p]=1;this.pwm[p]=v;this.out[p]=v>0?1:0}
  ledcSetup(ch,f,res){this.ledc[ch]={f,res:res||8,pins:[]};return f}
  ledcAttachPin(pin,ch){const c=this.ledc[ch]=this.ledc[ch]||{f:5000,res:8,pins:[]};c.pins.push(pin);if(this.mode[pin]!==1)this.mode[pin]=1}
  ledcAttach(pin,f,res){this.ledcPin[pin]={f,res:res||8};if(this.mode[pin]!==1)this.mode[pin]=1;return 1}
  ledcWrite(x,d){const set=(pin,res)=>{const v=Math.round(Math.max(0,Math.min(1,d/((1<<res)-1)))*255);this.mode[pin]=1;this.pwm[pin]=v;this.out[pin]=v>0?1:0};
    if(this.ledcPin[x])return set(x,this.ledcPin[x].res);const c=this.ledc[x];if(c){c.pins.forEach(p=>set(p,c.res));return}set(x,8)}
  ledcTone(x,f){const c=this.ledc[x];const pins=c?c.pins:[x];pins.forEach(p=>{this.toneF[p]=f;this.toneEnd[p]=Infinity;this.mode[p]=1})}
  touchRead(p){return this.hw.touch?this.hw.touch(p):60}
  dly(ms){return Math.max(0,+ms||0)}
  millis(){return Math.floor(this.t)>>>0}
  micros(){return Math.floor(this.t*1000)>>>0}
  tone(p,f,d){p=this.pin(p);if(p<0)return;this.toneF[p]=f;this.toneEnd[p]=d?this.t+d:Infinity;if(this.mode[p]!==1)this.mode[p]=1}
  noTone(p){p=this.pin(p);if(p<0)return;this.toneF[p]=0;this.out[p]=0}
  pulseIn(p,lvl,to){p=this.pin(p);if(p<0)return 0;const us=this.hw.pulseIn(p,lvl,to==null?1000000:to);this.t+=(us||(to==null?1000000:to))/1000;return us}
  make(cls,args){const C=LIBS[cls];if(!C)throw new Error(cls+' is not supported');const o=new C(this,args);this.objs.push(o);return o}
  call(o,m,args){if(!o||typeof o[m]!=='function'){throw new Error(`${o&&o.constructor?o.constructor.label:'This object'} has no ${m}() function`)}return o[m](...args)}
  attachInterrupt(n,fn,mode){const pin=this.B.avr&&this.B.irq[n]!=null&&n<6&&!(this.B.id!=='mega'&&n>1)?this.B.irq[n]:n;if(typeof fn!=='function'){this.warn('attachInterrupt needs the name of a void function with no parameters');return}this.isrs=this.isrs.filter(x=>x.pin!==pin);this.isrs.push({pin,fn,mode,last:-1})}
  pin2irq(p){const B=this.B;if(!B.avr)return p;for(const k in B.irq)if(B.irq[k]===p&&(B.id==='mega'||+k<2))return +k;return -1}
  detachInterrupt(n){const pin=this.B.avr&&this.B.irq[n]!=null&&n<6&&!(this.B.id!=='mega'&&n>1)?this.B.irq[n]:n;this.isrs=this.isrs.filter(x=>x.pin!==pin)}
  tickTones(){for(let i=0;i<this.np;i++)if(this.toneF[i]&&this.t>=this.toneEnd[i])this.toneF[i]=0}
}
/* ---------- libraries ---------- */
class Servo{constructor(rt){this.rt=rt;this.pin=-1;this.angle=90;this.us=1500}
  attach(p,mn,mx){this.pin=p;this.mn=mn||544;this.mx=mx||2400;return 1}detach(){this.pin=-1}attached(){return this.pin>=0?1:0}
  write(a){if(a>=544){this.writeMicroseconds(a);return}this.angle=Math.max(0,Math.min(180,a));this.us=this.mn+(this.mx-this.mn)*this.angle/180}
  writeMicroseconds(us){this.us=us;this.angle=Math.max(0,Math.min(180,(us-this.mn)/(this.mx-this.mn)*180))}
  read(){return Math.round(this.angle)}readMicroseconds(){return Math.round(this.us)}}
Servo.label='Servo';
class LCD{constructor(rt,args){this.rt=rt;this.kind=args.length>=6?'par':'i2c';this.pins=this.kind==='par'?args:[];this.cols=args.length===3?args[1]:16;this.rows=args.length===3?args[2]:2;this.buf=new Uint8Array(80).fill(32);this.cx=0;this.cy=0;this.bl=this.kind==='par'?1:0;this.on=0;this.dirty=1;this.cursor=0;this.blinkOn=0;this.custom={}}
  init(){this.begin(this.cols,this.rows)}begin(c,r){if(c)this.cols=c;if(r)this.rows=r;this.on=1;this.clear();if(this.kind==='par')this.bl=1}
  clear(){this.buf.fill(32);this.cx=0;this.cy=0;this.dirty=1}home(){this.cx=0;this.cy=0}
  setCursor(c,r){this.cx=c;this.cy=Math.min(r,this.rows-1)}
  backlight(){this.bl=1;this.dirty=1}noBacklight(){this.bl=0;this.dirty=1}setBacklight(v){this.bl=v?1:0;this.dirty=1}
  display(){this.on=1;this.dirty=1}noDisplay(){this.on=0;this.dirty=1}cursor(){this.cursor=1}noCursor(){this.cursor=0}blink(){this.blinkOn=1}noBlink(){this.blinkOn=0}
  scrollDisplayLeft(){for(let r=0;r<this.rows;r++){const o=r*40;for(let c=0;c<39;c++)this.buf[o+c]=this.buf[o+c+1];this.buf[o+39]=32}this.dirty=1}
  scrollDisplayRight(){for(let r=0;r<this.rows;r++){const o=r*40;for(let c=39;c>0;c--)this.buf[o+c]=this.buf[o+c-1];this.buf[o]=32}this.dirty=1}
  createChar(){}leftToRight(){}rightToLeft(){}autoscroll(){}noAutoscroll(){}
  put(s){for(const ch of s){if(this.cx<40){this.buf[this.cy*40+this.cx]=ch.charCodeAt(0)&255;this.cx++}}this.dirty=1}
  print(v,t,a){const s=fmtNum(v,t,a);this.put(s);return s.length}println(v,t,a){return this.print(v,t,a)}write(v,t){this.put(t==='S'?v:String.fromCharCode(v&255));return 1}
  chars(){const out=new Uint8Array(this.cols*this.rows);for(let r=0;r<this.rows;r++)for(let c=0;c<this.cols;c++)out[r*this.cols+c]=this.on?this.buf[r*40+c]:32;return out}}
LCD.label='lcd';
class Neo{constructor(rt,args){this.rt=rt;this.n=args[0]||0;this.pin=args[1]==null?6:args[1];this.px=Array.from({length:this.n},()=>[0,0,0]);this.shown=this.px.map(c=>c.slice());this.br=255;this.ver=0}
  begin(){}show(){this.shown=this.px.map(c=>c.map(x=>Math.round(x*(this.br+1)/256)));this.ver++}clear(){this.px.forEach(c=>c.fill(0))}
  setPin(p){this.pin=p}updateLength(n){this.n=n;this.px=Array.from({length:n},()=>[0,0,0])}
  setBrightness(b){this.br=b&255}getBrightness(){return this.br}numPixels(){return this.n}
  setPixelColor(i,r,g,b){if(i<0||i>=this.n)return;if(g===undefined){const c=r>>>0;this.px[i]=[(c>>16)&255,(c>>8)&255,c&255]}else this.px[i]=[r&255,g&255,b&255]}
  getPixelColor(i){const c=this.px[i]||[0,0,0];return((c[0]<<16)|(c[1]<<8)|c[2])>>>0}
  fill(c,first,count){first=first||0;count=count||this.n-first;for(let i=first;i<first+count&&i<this.n;i++)this.setPixelColor(i,c)}
  Color(r,g,b){return(((r&255)<<16)|((g&255)<<8)|(b&255))>>>0}
  ColorHSV(h,s,v){h=(h||0)&65535;s=s==null?255:s;v=v==null?255:v;const hh=h/65536*6,i=Math.floor(hh),f=hh-i;const p=v*(1-s/255),q=v*(1-s/255*f),t=v*(1-s/255*(1-f));const[r,g,b]=[[v,t,p],[q,v,p],[p,v,t],[p,q,v],[t,p,v],[v,p,q]][i%6];return this.Color(Math.round(r),Math.round(g),Math.round(b))}
  gamma32(c){const g=x=>Math.round(Math.pow(x/255,2.6)*255);return this.Color(g((c>>16)&255),g((c>>8)&255),g(c&255))}}
Neo.label='strip';
class DHT{constructor(rt,args){this.rt=rt;this.pin=args[0];this.type=args[1]||22}begin(){}
  readTemperature(f){const d=this.rt.hw.dht(this.pin);if(!d)return NaN;this.rt.t+=(this.type===11?1:2);return f?d.t*9/5+32:d.t}
  readHumidity(){const d=this.rt.hw.dht(this.pin);if(!d)return NaN;return d.h}
  computeHeatIndex(t,h,f){if(f===0||f===false)t=t*9/5+32;let hi=0.5*(t+61+((t-68)*1.2)+(h*0.094));if(hi>79)hi=-42.379+2.04901523*t+10.14333127*h-.22475541*t*h-.00683783*t*t-.05481717*h*h+.00122874*t*t*h+.00085282*t*h*h-.00000199*t*t*h*h;return f===0||f===false?(hi-32)*5/9:hi}}
DHT.label='dht';
/* OLED SSD1306 with Adafruit_GFX drawing */
let FONT=null;
function font(){if(FONT)return FONT;FONT={};try{const cv=document.createElement('canvas');cv.width=8;cv.height=10;const x=cv.getContext('2d',{willReadFrequently:true});
  for(let c=32;c<127;c++){x.clearRect(0,0,8,10);x.fillStyle='#fff';x.font='bold 8px monospace';x.textBaseline='top';x.fillText(String.fromCharCode(c),0,0);
    const d=x.getImageData(0,0,6,8).data;const g=[];for(let yy=0;yy<8;yy++)for(let xx=0;xx<5;xx++)if(d[(yy*6+xx)*4+3]>110)g.push([xx,yy]);FONT[c]=g}}catch(e){}return FONT}
class OLED{constructor(rt,args){this.rt=rt;this.w=args[0]||128;this.h=args[1]||64;this.buf=new Uint8Array(this.w*this.h);this.shown=new Uint8Array(this.w*this.h);this.ver=0;this.cx=0;this.cy=0;this.ts=1;this.fg=1;this.bg=-1;this.wrap=1;this.inv=0;this.on=0}
  begin(){this.on=1;return 1}clearDisplay(){this.buf.fill(0)}display(){this.shown.set(this.buf);this.ver++}
  px(x,y,c){x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=this.w||y>=this.h)return;const i=y*this.w+x;this.buf[i]=c===2?1-this.buf[i]:c?1:0}
  drawPixel(x,y,c){this.px(x,y,c)}fillScreen(c){this.buf.fill(c?1:0)}
  drawLine(x0,y0,x1,y1,c){x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);const dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;let e=dx+dy,n=0;for(;;){this.px(x0,y0,c);if(x0===x1&&y0===y1||++n>4000)break;const e2=2*e;if(e2>=dy){e+=dy;x0+=sx}if(e2<=dx){e+=dx;y0+=sy}}}
  drawFastHLine(x,y,w,c){for(let i=0;i<w;i++)this.px(x+i,y,c)}drawFastVLine(x,y,h,c){for(let i=0;i<h;i++)this.px(x,y+i,c)}
  drawRect(x,y,w,h,c){this.drawFastHLine(x,y,w,c);this.drawFastHLine(x,y+h-1,w,c);this.drawFastVLine(x,y,h,c);this.drawFastVLine(x+w-1,y,h,c)}
  fillRect(x,y,w,h,c){for(let j=0;j<h;j++)for(let i=0;i<w;i++)this.px(x+i,y+j,c)}
  drawCircle(x0,y0,r,c){for(let a=0;a<360;a+=Math.max(1,30/Math.max(1,r)))this.px(x0+r*Math.cos(a*Math.PI/180),y0+r*Math.sin(a*Math.PI/180),c)}
  fillCircle(x0,y0,r,c){for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++)if(x*x+y*y<=r*r+r*.8)this.px(x0+x,y0+y,c)}
  drawRoundRect(x,y,w,h,r,c){this.drawRect(x,y,w,h,c)}fillRoundRect(x,y,w,h,r,c){this.fillRect(x,y,w,h,c)}
  drawTriangle(a,b,c2,d,e,f,c){this.drawLine(a,b,c2,d,c);this.drawLine(c2,d,e,f,c);this.drawLine(e,f,a,b,c)}
  fillTriangle(x0,y0,x1,y1,x2,y2,c){const mnx=Math.min(x0,x1,x2),mxx=Math.max(x0,x1,x2),mny=Math.min(y0,y1,y2),mxy=Math.max(y0,y1,y2);const s=(ax,ay,bx,by,px,py)=>(bx-ax)*(py-ay)-(by-ay)*(px-ax);for(let y=mny;y<=mxy;y++)for(let x=mnx;x<=mxx;x++){const d1=s(x0,y0,x1,y1,x,y),d2=s(x1,y1,x2,y2,x,y),d3=s(x2,y2,x0,y0,x,y);if(!((d1<0||d2<0||d3<0)&&(d1>0||d2>0||d3>0)))this.px(x,y,c)}}
  setTextSize(s){this.ts=Math.max(1,Math.trunc(s)||1)}setTextColor(c,bg){this.fg=c;this.bg=bg==null?-1:bg}setCursor(x,y){this.cx=x;this.cy=y}setTextWrap(w){this.wrap=w}setRotation(){}setFont(){}cp437(){}
  getCursorX(){return this.cx}getCursorY(){return this.cy}width(){return this.w}height(){return this.h}getRotation(){return 0}
  invertDisplay(i){this.inv=i?1:0;this.ver++}dim(){}ssd1306_command(){}startscrollright(){}startscrollleft(){}stopscroll(){}startscrolldiagright(){}startscrolldiagleft(){}
  ch(c){const F=font(),k=this.ts;if(c===10){this.cx=0;this.cy+=8*k;return}if(c===13)return;if(this.wrap&&this.cx+6*k>this.w){this.cx=0;this.cy+=8*k}
    if(this.bg>=0)this.fillRect(this.cx,this.cy,6*k,8*k,this.bg);for(const[x,y]of(F[c]||[]))for(let i=0;i<k;i++)for(let j=0;j<k;j++)this.px(this.cx+x*k+i,this.cy+y*k+j,this.fg);this.cx+=6*k}
  put(s){for(const ch of s)this.ch(ch.charCodeAt(0))}
  print(v,t,a){const s=fmtNum(v,t,a);this.put(s);return s.length}println(v,t,a){const s=fmtNum(v,t,a);this.put(s+'\n');return s.length+1}write(v,t){this.put(t==='S'?v:String.fromCharCode(v&255));return 1}
  drawChar(x,y,c,col,bg,size){const o=[this.cx,this.cy,this.fg,this.bg,this.ts];this.cx=x;this.cy=y;this.fg=col;this.bg=bg===col?-1:bg;this.ts=size||1;this.ch(c&255);[this.cx,this.cy,this.fg,this.bg,this.ts]=o}
  drawBitmap(x,y,bm,w,h,c){if(!bm||!bm.length)return;const bw=Math.ceil(w/8);for(let j=0;j<h;j++)for(let i=0;i<w;i++)if((bm[j*bw+(i>>3)]<<(i&7))&128)this.px(x+i,y+j,c)}}
OLED.label='display';
class Keypad{constructor(rt,args){this.rt=rt;this.map=args[0];this.rows=args[3]||4;this.cols=args[4]||4;this.st=0;this.k=0}
  key(rc){if(!rc)return 0;const r=this.map&&this.map[rc[0]];const v=r?r[rc[1]]:0;return v||0}
  getKey(){const e=this.rt.hw.keypad?this.rt.hw.keypad():null;if(e){this.k=this.key(e);this.st=1;return this.k}return 0}
  waitForKey(){const k=this.getKey();if(!k)this.rt.t+=20;return k}
  getState(){return this.st}isPressed(c){return this.k===c?1:0}keyStateChanged(){return 0}setDebounceTime(){}setHoldTime(){}addEventListener(){}}
Keypad.label='keypad';
class Stepper{constructor(rt,args){this.rt=rt;this.spr=args[0]||200;this.rpm=10;this.pos=0;this.pins=args.slice(1)}
  setSpeed(r){this.rpm=Math.max(.1,+r||1)}step(n){n=Math.trunc(n);this.pos+=n;this.rt.t+=Math.abs(n)*60000/(this.spr*this.rpm)}
  angle(){return this.pos/this.spr*360}}
Stepper.label='stepper';
class IR{constructor(rt,args){this.rt=rt;this.pin=args[0]}enableIRIn(){this.rt.IrRx._pin=this.pin}begin(){this.rt.IrRx._pin=this.pin}resume(){}
  decode(){const q=this.rt.hw.ir?this.rt.hw.ir(this.pin):null;if(q){this.last=q;return 1}return 0}
  ir_value(){const c=this.last?this.last.cmd:0;return (0x00FF0000|((c&255)<<8)|(~c&255))>>>0}ir_command(){return this.last?this.last.cmd:0}ir_address(){return 0}ir_bits(){return 32}ir_decode_type(){return 1}}
IR.label='irrecv';
class IRres{constructor(){}}IRres.label='results';
class MPU{constructor(rt){this.rt=rt}begin(){return 0}calcOffsets(){this.rt.t+=1000}calcGyroOffsets(){this.rt.t+=1000}update(){}setAddress(){}
  d(){return (this.rt.hw.mpu&&this.rt.hw.mpu())||{x:0,y:0,z:0,t:24,gx:0,gy:0,gz:0}}
  getAngleX(){return this.d().x}getAngleY(){return this.d().y}getAngleZ(){return this.d().z}
  getAccX(){return Math.sin(this.d().y*Math.PI/180)}getAccY(){return -Math.sin(this.d().x*Math.PI/180)}getAccZ(){return Math.cos(this.d().x*Math.PI/180)*Math.cos(this.d().y*Math.PI/180)}
  getAccAngleX(){return this.d().x}getAccAngleY(){return this.d().y}getGyroX(){return this.d().gx}getGyroY(){return this.d().gy}getGyroZ(){return this.d().gz}getTemp(){return this.d().t}}
MPU.label='mpu';
class HX711{constructor(rt){this.rt=rt;this.k=1;this.off=0}begin(){}is_ready(){return 1}set_scale(k){this.k=k==null?1:(+k||1)}get_scale(){return this.k}set_offset(o){this.off=o}power_up(){}power_down(){}
  raw(){const g=(this.rt.hw.hx711&&this.rt.hw.hx711())||0;return Math.round(g*420+8000)}
  read(){return this.raw()}read_average(){return this.raw()}tare(){this.off=this.raw();this.rt.t+=200}get_value(){return this.raw()-this.off}get_units(){return (this.raw()-this.off)/this.k}}
HX711.label='scale';
class NewPing{constructor(rt,args){this.rt=rt;this.trig=args[0];this.echo=args[1]==null?args[0]:args[1];this.max=args[2]||500}
  ping(){const us=this.rt.hw.pulseIn(this.echo,1,30000)||0;this.rt.t+=Math.max(1,us/1000);return us}ping_cm(){const us=this.ping();const cm=Math.round(us/57);return cm>this.max?0:cm}ping_in(){return Math.round(this.ping()/146)}ping_median(n){return this.ping()}convert_cm(us){return Math.round(us/57)}}
NewPing.label='sonar';
const LIBS={Servo,ESP32Servo:Servo,LiquidCrystal_I2C:LCD,LiquidCrystal:LCD,Adafruit_LiquidCrystal:LCD,Adafruit_NeoPixel:Neo,DHT,Adafruit_SSD1306:OLED,Keypad,Stepper,IRrecv:IR,decode_results:IRres,MPU6050:MPU,HX711,NewPing};

/* ================= SCHEDULER ================= */
class Program{
  constructor(src,hw,board){
    this.c=compile(src,board||'uno');this.rt=new Runtime(hw);this.hw=hw;
    this.prog=this.c.factory(this.rt);
    const isrMap=this.prog.isr;
    this.gen=null;this.phase='init';this.wake=0;this.done=false;this.error=null;
    try{const g=this.prog.init();let r;let guard=0;do{r=g.next();if(++guard>1e6)break}while(!r.done)}catch(e){this.fail(e)}
    this.gen=this.prog.setup();this.phase='setup'}
  fail(e){this.error=e;this.done=true;this.hw.error((e&&e.message)||String(e),this.rt.ln)}
  runISRs(){const rt=this.rt;for(const x of rt.isrs){const v=rt.hw.readV(x.pin)>2.5?1:0;if(x.last<0){x.last=v;continue}if(v!==x.last){const rise=v>x.last;x.last=v;
      if(x.mode===1||(x.mode===3&&rise)||(x.mode===2&&!rise)){try{const g=x.fn();let r,k=0;do{r=g.next();k++}while(!r.done&&k<1e5)}catch(e){this.fail(e)}}}}}
  // advance simulated time to `target` ms, spending at most `budget` ms of real CPU
  advance(target,budget){
    const rt=this.rt,t0=performance.now();
    while(!this.done&&rt.t<target){
      if(this.wake>rt.t){const nt=Math.min(this.wake,target);rt.t=nt;rt.tickTones();if(rt.isrs.length)this.runISRs();if(rt.t<this.wake)break}
      let r;try{r=this.gen.next()}catch(e){this.fail(e);break}
      if(r.done){if(this.phase==='setup'){this.phase='loop'}this.gen=this.prog.loop();rt.ops+=20;if(rt.ops>rt.opLim){rt.ops=0;rt.t+=0.05}continue}
      const v=r.value;
      if(v===-1){rt.ops=0;rt.t+=0.6}else this.wake=rt.t+v;
      rt.tickTones();if(rt.isrs.length)this.runISRs();
      if(performance.now()-t0>budget)return false}
    return true}
}
const RTSTUB={w8,w8s,w16,w16s,w32,w32s,wb,idiv:(a,b)=>Math.trunc(a/b),imod:(a,b)=>a%b,imul:(a,b)=>a*b,shl:(a,b)=>a*2**b,fmod:(a,b)=>a%b};
window.EFARDU={compile,Program,CErr,fmtNum,BOARDS,setBoard};
})();
