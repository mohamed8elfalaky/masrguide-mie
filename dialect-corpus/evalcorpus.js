const fs=require('fs');const MIE=require('../mie.js');const data=JSON.parse(fs.readFileSync(__dirname+'/../data/mie-data.json'));
const model=JSON.parse(fs.readFileSync(__dirname+'/../data/'+(process.argv[2]||'mie-model2.json')));const E=new MIE.Engine(data,model);
const f=process.argv[3]||'/tmp/corpus/eval.csv';
const rows=fs.readFileSync(f,'utf8').split('\n').slice(1).filter(Boolean).map(l=>{const m=l.match(/^"((?:[^"\\]|\\.)*)",([a-z_]+),([a-z_]+),/);return m&&[JSON.parse('"'+m[1]+'"'),m[2],m[3]]}).filter(Boolean);
const M={activities:'activities'};const per={},dia={};let ok=0;
rows.forEach(([t,y,d])=>{const c=E.classify(E.extract(t).masked);let p=c.intent;const good=p===y;per[y]=per[y]||[0,0];per[y][1]++;dia[d]=dia[d]||[0,0];dia[d][1]++;if(good){ok++;per[y][0]++;dia[d][0]++}});
const pc=o=>Object.keys(o).sort().map(k=>k+' '+(o[k][0]/o[k][1]*100).toFixed(1)+'% ('+o[k][0]+'/'+o[k][1]+')').join('\n');
console.log('EVAL',rows.length,'overall',(ok/rows.length*100).toFixed(1)+'%');console.log('-- per dialect\n'+pc(dia));console.log('-- per intent\n'+pc(per));
