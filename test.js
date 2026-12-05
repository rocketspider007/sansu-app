// 自動テスト：index.html の <script id="core"> だけを取り出して、各単元を1000回ずつ動かす
// 使い方: node test.js
const fs=require('fs');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const core=html.split('<script id="core">')[1].split('</script>')[0];
const UNITS=new Function(core+';return UNITS;')();
const N=1000;let fail=0;const err=(u,m,p)=>{fail++;if(fail<40)console.log(`✗ ${u.id} ${m}`,p?JSON.stringify({q:p.q,ans:p.ans,wrong:p.wrong}).slice(0,300):'')};

// 正解を別の方法で計算し直す（式の問題）
function recompute(q){const m=q.replace(/<[^>]+>/g,'').match(/^(\d+) ([＋−]) (\d+)(?: ([＋−]) (\d+))? ＝ □$/);if(!m)return null;
  let v=+m[1];v=m[2]==='＋'?v+ +m[3]:v- +m[3];if(m[4])v=m[4]==='＋'?v+ +m[5]:v- +m[5];return v}

for(const u of UNITS){const keys=new Set();let recomputed=0;
  for(let i=0;i<N;i++){let p;try{p=u.gen(null)}catch(e){err(u,'例外 '+e.message);continue}
    keys.add(p.key.replace(/0\.\d+$/,'')+p.ans);
    if(!p.q||p.ans===undefined||p.ans==='')err(u,'問題文か正解がない',p);
    if(p.type==='int'){if(!/^\d+$/.test(p.ans))err(u,'正解が整数でない',p);if(+p.ans>120)err(u,'1年の範囲外（120超）',p)}
    if(p.type==='time'){const[h,m]=p.ans.split(':').map(Number);if(!(h>=1&&h<=12&&m>=0&&m<60))err(u,'時刻がおかしい',p)}
    if(p.type==='choice'&&p.choices.indexOf(p.ans)<0)err(u,'正解が選択肢にない',p);
    if(p.type==='choice'&&new Set(p.choices).size!==p.choices.length)err(u,'選択肢が重複',p);
    for(const v in p.wrong){if(v===p.ans)err(u,'まちがい候補が正解と同じ',p);if(u.kinds.indexOf(p.wrong[v].k)<0)err(u,'未登録のまちがいの種類 '+p.wrong[v].k,p);if(!p.wrong[v].m)err(u,'原因の説明がない',p)}
    if(!Array.isArray(p.hint)||p.hint.length!==4||p.hint.some(h=>!h))err(u,'ヒント（段2〜5）がそろっていない',p);
    if(!p.sol)err(u,'解き方がない',p);
    if(/undefined|NaN/.test(p.q+p.sol+p.hint.join('')+JSON.stringify(p.wrong)))err(u,'undefined/NaN が表示される',p);
    const rc=recompute(p.q);if(rc!=null){recomputed++;if(String(rc)!==p.ans)err(u,`正解ちがい（再計算=${rc}）`,p);if(rc<0)err(u,'答えが負',p)}
  }
  // ねらうまちがいを指定したとき、その種類の候補が入っているか
  const tgt={};for(const k of u.kinds){let hit=0;for(let i=0;i<300;i++){const p=u.gen(k);if(Object.values(p.wrong).some(w=>w.k===k))hit++}tgt[k]=hit;if(hit<270)err(u,`ねらい「${k}」の命中 ${hit}/300`)}
  console.log(`${u.id} ${u.name.padEnd(16,'　')} 種類の多さ=${keys.size} 再計算=${recomputed} ねらい=${Object.values(tgt).join('/')}`);
  if(keys.size<15)err(u,'同じ問題ばかり（'+keys.size+'種類）');
}
console.log(fail?`\n✗ ${fail}件の問題あり`:`\n✓ すべて合格（${UNITS.length}単元×${N}回）`);process.exit(fail?1:0);
