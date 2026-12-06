// 自動テスト：index.html の <script id="core"> だけを取り出して、各単元を1000回ずつ動かす
// 使い方: node test.js         （全学年）
//         node test.js 6       （6年だけ）
//         node test.js 2       （2年だけ。3年は 3、4年は 4、5年は 5）
const fs=require('fs');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const core=html.split('<script id="core">')[1].split('</script>')[0];
const UNITS=new Function(core+';return UNITS;')();
const ONLY=process.argv[2]?+process.argv[2]:null;
const N=1000;let fail=0;const err=(u,m,p)=>{fail++;if(fail<40)console.log(`✗ ${u.id} ${m}`,p?JSON.stringify({q:p.q,ans:p.ans,wrong:p.wrong}).slice(0,400):'')};

/* ---- 分数の計算（問題づくりとは別に作った、答えの確かめ用） ---- */
const G=(a,b)=>{a=Math.abs(a);b=Math.abs(b);while(b){const t=a%b;a=b;b=t}return a};
const Q=(n,d=1)=>{if(d<0){n=-n;d=-d}const g=G(n,d)||1;return{n:n/g,d:d/g}};
const add=(x,y)=>Q(x.n*y.d+y.n*x.d,x.d*y.d),sub=(x,y)=>Q(x.n*y.d-y.n*x.d,x.d*y.d),mul=(x,y)=>Q(x.n*y.n,x.d*y.d),div=(x,y)=>Q(x.n*y.d,x.d*y.n);
const num=s=>{const [i,f='']=s.split('.');return Q(+(i+f),10**f.length)};
// 式（数・小数・＋−×÷・かっこ）を分数で計算する
function evalEx(s){const tk=s.match(/\d+(?:\.\d+)?|[-+*/()]/g);let i=0;
  const prim=()=>{const t=tk[i++];if(t==='('){const v=expr();i++;return v}return num(t)};
  const term=()=>{let v=prim();while(tk[i]==='*'||tk[i]==='/'){const o=tk[i++],w=prim();v=o==='*'?mul(v,w):div(v,w)}return v};
  const expr=()=>{let v=term();while(tk[i]==='+'||tk[i]==='-'){const o=tk[i++],w=term();v=o==='+'?add(v,w):sub(v,w)}return v};
  return expr()}
// 答えの文字を分数に
const ansQ=(p)=>{const a=p.ans;if(p.type==='frac'){const [n,d=1]=a.split('/').map(Number);return Q(n,d)}if(p.type==='ratio'){const [x,y]=a.split(':').map(Number);return Q(x,y)}return num(a)};

// 正解を別の方法で計算し直す（1年の式の問題）
function recompute(q){const m=q.replace(/<[^>]+>/g,'').match(/^(\d+) ([＋−]) (\d+)(?: ([＋−]) (\d+))? ＝ □$/);if(!m)return null;
  let v=+m[1];v=m[2]==='＋'?v+ +m[3]:v- +m[3];if(m[4])v=m[4]==='＋'?v+ +m[5]:v- +m[5];return v}

// 答えの形のチェック
function okForm(type,v){
  if(type==='int')return /^\d+$/.test(v);
  if(type==='dec')return /^(0|[1-9]\d*)(\.\d*[1-9])?$/.test(v);
  if(type==='frac'){const m=v.match(/^([1-9]\d*)(?:\/(\d+))?$/);if(!m)return false;if(m[2]){const d=+m[2];return d>1&&G(+m[1],d)===1}return true}
  if(type==='u2')return /^\d+:\d+$/.test(v)&&v!=='0:0';
  if(type==='ratio'){const m=v.match(/^([1-9]\d*):([1-9]\d*)$/);return !!m&&G(+m[1],+m[2])===1}
  return true}

for(const u of UNITS){if(ONLY&&u.grade!==ONLY)continue;const keys=new Set();let recomputed=0;
  for(let i=0;i<N;i++){let p;try{p=u.gen(null)}catch(e){err(u,'例外 '+e.message+' '+e.stack.split('\n')[1]);continue}
    keys.add(p.key.replace(/0\.\d+$/,'')+p.ans);
    if(!p.q||p.ans===undefined||p.ans==='')err(u,'問題文か正解がない',p);
    if(!okForm(p.type,p.ans))err(u,`正解の形がおかしい（${p.type}）`,p);
    if(p.type==='int'&&u.grade===1&&+p.ans>120)err(u,'1年の範囲外（120超）',p);
    if(p.type==='int'&&u.grade===2&&+p.ans>10000)err(u,'2年の範囲外（10000超）',p);
    if(p.type==='u2'&&(!Array.isArray(p.labs)||p.labs.length!==2))err(u,'単位のラベルがない',p);
    if(p.type==='time'){const[h,m]=p.ans.split(':').map(Number);if(!(h>=1&&h<=12&&m>=0&&m<60))err(u,'時刻がおかしい',p)}
    if(p.type==='choice'&&p.choices.indexOf(p.ans)<0)err(u,'正解が選択肢にない',p);
    if(p.type==='choice'&&new Set(p.choices).size!==p.choices.length)err(u,'選択肢が重複',p);
    for(const v in p.wrong){if(v===p.ans)err(u,'まちがい候補が正解と同じ',p);if(!okForm(p.type,v))err(u,'まちがい候補の形がおかしい '+v,p);
      if(u.kinds.indexOf(p.wrong[v].k)<0)err(u,'未登録のまちがいの種類 '+p.wrong[v].k,p);if(!p.wrong[v].m)err(u,'原因の説明がない',p)}
    if(p.redKind&&u.kinds.indexOf(p.redKind)<0)err(u,'未登録の種類（約分）'+p.redKind,p);
    if(p.formKind&&u.kinds.indexOf(p.formKind)<0)err(u,'未登録の種類（帯分数・仮分数）'+p.formKind,p);
    if(p.type==='int'&&p.ans.length>13)err(u,'整数の答えが13けたをこえる',p);
    if(!Array.isArray(p.hint)||p.hint.length!==4||p.hint.some(h=>!h))err(u,'ヒント（段2〜5）がそろっていない',p);
    if(!p.sol)err(u,'解き方がない',p);
    if(/undefined|NaN|Infinity|\[object/.test(p.q+p.sol+p.hint.join('')+JSON.stringify(p.wrong)+(p.fig||'')))err(u,'undefined/NaN が表示される',p);
    const rc=u.grade===1?recompute(p.q):null;if(rc!=null){recomputed++;if(String(rc)!==p.ans)err(u,`正解ちがい（再計算=${rc}）`,p);if(rc<0)err(u,'答えが負',p)}
    if(p.ex){recomputed++;const a=evalEx(p.ex),b=ansQ(p);if(a.n!==b.n||a.d!==b.d)err(u,`正解ちがい（再計算=${a.n}/${a.d} 式=${p.ex}）`,p)}
  }
  // ねらうまちがいを指定したとき、その種類の候補が入っているか（約分のまちがいは redKind で判定）
  const tgt={};for(const k of u.kinds){let hit=0;for(let i=0;i<300;i++){const p=u.gen(k);if(p.redKind===k||p.formKind===k||Object.values(p.wrong).some(w=>w.k===k))hit++}tgt[k]=hit;if(hit<270)err(u,`ねらい「${k}」の命中 ${hit}/300`)}
  const tv=Object.values(tgt);
  console.log(`${u.id} ${u.name.padEnd(16,'　')} 種類の多さ=${keys.size} 再計算=${recomputed} ねらい=${tv.length>8?`最低${Math.min(...tv)}（${tv.length}種類）`:tv.join('/')}`);
  if(keys.size<15)err(u,'同じ問題ばかり（'+keys.size+'種類）');
}
const n=UNITS.filter(u=>!ONLY||u.grade===ONLY).length;
console.log(fail?`\n✗ ${fail}件の問題あり`:`\n✓ すべて合格（${n}単元×${N}回）`);process.exit(fail?1:0);
