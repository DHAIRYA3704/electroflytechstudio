/* Electrofly Circuit Studio — Arduino C/C++ interpreter.
   Compiles an Arduino sketch (common subset of C/C++) to JavaScript generator functions
   and runs it against a virtual Arduino UNO (pins, timers, Serial and common libraries). */
(function(){
'use strict';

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
const CLASSES={Servo:'Servo',LiquidCrystal_I2C:'LCD',LiquidCrystal:'LCD',Adafruit_LiquidCrystal:'LCD',Adafruit_NeoPixel:'Neo',DHT:'DHT',String:'S'};
const TYPEWORDS=new Set(['void','int','long','short','unsigned','signed','float','double','bool','boolean','char','byte','word','String','size_t','uint8_t','int8_t','uint16_t','int16_t','uint32_t','int32_t','uint64_t','int64_t','const','static','volatile','auto','unsigned_long']);
function isTypeStart(tk){return tk&&tk.t==='id'&&(TYPEWORDS.has(tk.v)||CLASSES[tk.v])}
function promote(a,b){if(a==='f'||b==='f')return'f';if(a==='u32'||b==='u32')return'u32';if(a==='i32'||b==='i32')return'i32';if(a==='u16'||b==='u16')return'u16';return'i16'}
const WRAP={i8:'RT.w8s',u8:'RT.w8',i16:'RT.w16s',u16:'RT.w16',i32:'RT.w32s',u32:'RT.w32',char:'RT.w8s',bool:'RT.wb'};

/* ================= PARSER → JS CODEGEN ================= */
function compile(src){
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
    if(name==='Serial'||name==='Wire'||name==='Serial1'){return{c:name==='Wire'?'RT.Wire':'RT.Serial',t:'obj:'+name}}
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
      case'analogReference':case'analogReadResolution':return{c:'0',t:'void'};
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
      case'digitalPinToInterrupt':return{c:`(${c[0]})`,t:'i16'};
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
      attached:'bool',readMicroseconds:'i16'};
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
  LSBFIRST:[0,'i16'],MSBFIRST:[1,'i16'],NULL:[0,'i16']};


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
    this.mode=new Array(20).fill(0);this.out=new Array(20).fill(0);this.pwm=new Array(20).fill(-1);this.toneF=new Array(20).fill(0);this.toneEnd=new Array(20).fill(0);
    this.objs=[];this.serIn='';this.seed=1;this.isrs=[];this.lastLvl=new Array(20).fill(-1);
    const self=this;
    this.w8=w8;this.w8s=w8s;this.w16=w16;this.w16s=w16s;this.w32=w32;this.w32s=w32s;this.wb=wb;
    this.Serial={begin(){},end(){},print(v,t,a){const s=fmtNum(v,t,a);hw.serial(s);return s.length},println(v,t,a){const s=fmtNum(v,t,a)+'\r\n';hw.serial(s);return s.length},
      write(v,t){const s=t==='S'?v:String.fromCharCode(v&255);hw.serial(s);return s.length},flush(){},setTimeout(){},
      available(){return self.serIn.length},read(){if(!self.serIn.length)return -1;const c=self.serIn.charCodeAt(0);self.serIn=self.serIn.slice(1);return c},peek(){return self.serIn.length?self.serIn.charCodeAt(0):-1},
      readString(){const s=self.serIn;self.serIn='';return s},readStringUntil(c){const ch=typeof c==='number'?String.fromCharCode(c):c;const i=self.serIn.indexOf(ch);let s;if(i<0){s=self.serIn;self.serIn=''}else{s=self.serIn.slice(0,i);self.serIn=self.serIn.slice(i+1)}return s},
      parseInt(){const m=self.serIn.match(/-?\d+/);if(!m)return 0;self.serIn=self.serIn.slice(m.index+m[0].length);return parseInt(m[0])},
      parseFloat(){const m=self.serIn.match(/-?\d+(\.\d+)?/);if(!m)return 0;self.serIn=self.serIn.slice(m.index+m[0].length);return parseFloat(m[0])}};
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
  pin(p){p=Math.trunc(p);if(!(p>=0&&p<20)){this.warn(`Pin ${p} does not exist on the Arduino UNO`);return -1}return p}
  pinMode(p,m){p=this.pin(p);if(p<0)return;this.mode[p]=m;if(m!==1){this.pwm[p]=-1}}
  digitalWrite(p,v){p=this.pin(p);if(p<0)return;this.out[p]=v?1:0;this.pwm[p]=-1;if(this.mode[p]===0&&v)this.mode[p]=3/*pull-up via write*/;else if(this.mode[p]===3&&!v)this.mode[p]=0}
  digitalRead(p){p=this.pin(p);if(p<0)return 0;return this.hw.readV(p)>2.5?1:0}
  analogRead(p){p=Math.trunc(p);if(p>=0&&p<=5)p+=14;p=this.pin(p);if(p<14){if(p>=0)this.warn('analogRead() works on pins A0–A5');return 0}this.t+=0.0001;return Math.max(0,Math.min(1023,Math.round(this.hw.readV(p)/5*1023)))}
  analogWrite(p,v){p=this.pin(p);if(p<0)return;v=Math.max(0,Math.min(255,v));if(![3,5,6,9,10,11].includes(p)){this.digitalWrite(p,v>=128);this.warn(`Pin ${p} has no PWM (~) — use 3, 5, 6, 9, 10 or 11 for analogWrite()`);return}
    if(this.mode[p]!==1)this.mode[p]=1;this.pwm[p]=v;this.out[p]=v>0?1:0}
  dly(ms){return Math.max(0,+ms||0)}
  millis(){return Math.floor(this.t)>>>0}
  micros(){return Math.floor(this.t*1000)>>>0}
  tone(p,f,d){p=this.pin(p);if(p<0)return;this.toneF[p]=f;this.toneEnd[p]=d?this.t+d:Infinity;if(this.mode[p]!==1)this.mode[p]=1}
  noTone(p){p=this.pin(p);if(p<0)return;this.toneF[p]=0;this.out[p]=0}
  pulseIn(p,lvl,to){p=this.pin(p);if(p<0)return 0;const us=this.hw.pulseIn(p,lvl,to==null?1000000:to);this.t+=(us||(to==null?1000000:to))/1000;return us}
  make(cls,args){const C=LIBS[cls];if(!C)throw new Error(cls+' is not supported');const o=new C(this,args);this.objs.push(o);return o}
  call(o,m,args){if(!o||typeof o[m]!=='function'){throw new Error(`${o&&o.constructor?o.constructor.label:'This object'} has no ${m}() function`)}return o[m](...args)}
  attachInterrupt(n,fn,mode){const pin=n===0?2:n===1?3:n;if(typeof fn!=='function'){this.warn('attachInterrupt needs the name of a void function with no parameters');return}this.isrs=this.isrs.filter(x=>x.pin!==pin);this.isrs.push({pin,fn,mode,last:-1})}
  detachInterrupt(n){const pin=n===0?2:n===1?3:n;this.isrs=this.isrs.filter(x=>x.pin!==pin)}
  tickTones(){for(let i=0;i<20;i++)if(this.toneF[i]&&this.t>=this.toneEnd[i])this.toneF[i]=0}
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
const LIBS={Servo,LiquidCrystal_I2C:LCD,LiquidCrystal:LCD,Adafruit_LiquidCrystal:LCD,Adafruit_NeoPixel:Neo,DHT};

/* ================= SCHEDULER ================= */
class Program{
  constructor(src,hw){
    this.c=compile(src);this.rt=new Runtime(hw);this.hw=hw;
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
window.EFARDU={compile,Program,CErr,fmtNum};
})();
