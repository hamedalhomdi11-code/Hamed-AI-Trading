import type {Candle} from './market';
import type {RemoteIndicator} from './remote-registry';
const mean=(a:number[])=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
const ema=(a:number[],p:number)=>{const k=2/(p+1);let v=a[0]??0;return a.map((x,i)=>(v=i===0?x:x*k+v*(1-k)))};
const rolling=(a:number[],p:number)=>a.map((_,i)=>i+1<p?NaN:mean(a.slice(i+1-p,i+1)));
export function calculateIndicator(cs:Candle[],indicator:RemoteIndicator):number[]{
 const p=Math.max(1,indicator.defaultPeriod||14),cl=cs.map(x=>x.close),hi=cs.map(x=>x.high),lo=cs.map(x=>x.low),vol=cs.map(x=>x.volume);
 switch(indicator.operation){
  case 'sma':case 'bollinger':return rolling(cl,p);
  case 'ema':return ema(cl,p);
  case 'wma':return cl.map((_,i)=>{if(i+1<p)return NaN;const a=cl.slice(i+1-p,i+1);return a.reduce((s,v,j)=>s+v*(j+1),0)/(p*(p+1)/2)});
  case 'rsi':return cl.map((_,i)=>{if(i<p)return NaN;let up=0,dn=0;for(let j=i-p+1;j<=i;j++){const d=cl[j]-cl[j-1];if(d>0)up+=d;else dn-=d;}return dn===0?100:100-100/(1+up/dn)});
  case 'macd':{const f=ema(cl,12),s=ema(cl,26);return f.map((v,i)=>v-s[i]);}
  case 'atr':return rolling(cs.map((c,i)=>i===0?c.high-c.low:Math.max(c.high-c.low,Math.abs(c.high-cs[i-1].close),Math.abs(c.low-cs[i-1].close))),p);
  case 'adx':return cs.map((_,i)=>{if(i<p)return NaN;let tr=0,plus=0,minus=0;for(let j=i-p+1;j<=i;j++){if(j===0)continue;const up=hi[j]-hi[j-1],dn=lo[j-1]-lo[j];tr+=Math.max(hi[j]-lo[j],Math.abs(hi[j]-cl[j-1]),Math.abs(lo[j]-cl[j-1]));if(up>dn&&up>0)plus+=up;if(dn>up&&dn>0)minus+=dn;}const a=tr?100*plus/tr:0,b=tr?100*minus/tr:0;return a+b?100*Math.abs(a-b)/(a+b):0});
  case 'stochastic':return cs.map((_,i)=>{if(i+1<p)return NaN;const h=Math.max(...hi.slice(i+1-p,i+1)),l=Math.min(...lo.slice(i+1-p,i+1));return h===l?50:100*(cl[i]-l)/(h-l)});
  case 'cci':return cs.map((_,i)=>{if(i+1<p)return NaN;const tp=cs.slice(i+1-p,i+1).map(x=>(x.high+x.low+x.close)/3),m=mean(tp),md=mean(tp.map(x=>Math.abs(x-m)));return md?(tp[tp.length-1]-m)/(.015*md):0});
  case 'roc':return cl.map((v,i)=>i<p?NaN:(v/cl[i-p]-1)*100);
  case 'obv':{let total=0;return cl.map((v,i)=>{if(i>0)total+=v>cl[i-1]?vol[i]:v<cl[i-1]?-vol[i]:0;return total})}
  case 'vwap':{let pv=0,v=0;return cs.map(x=>{const t=(x.high+x.low+x.close)/3;pv+=t*x.volume;v+=x.volume;return v?pv/v:t})}
  case 'mfi':return cs.map((_,i)=>{if(i<p)return NaN;let pos=0,neg=0;for(let j=i-p+1;j<=i;j++){if(j===0)continue;const t=(hi[j]+lo[j]+cl[j])/3,prev=(hi[j-1]+lo[j-1]+cl[j-1])/3,m=t*vol[j];if(t>prev)pos+=m;else neg+=m;}return neg===0?100:100-100/(1+pos/neg)});
  case 'williams-r':return cs.map((_,i)=>{if(i+1<p)return NaN;const h=Math.max(...hi.slice(i+1-p,i+1)),l=Math.min(...lo.slice(i+1-p,i+1));return h===l?-50:-100*(h-cl[i])/(h-l)});
  default:return cl.map(()=>NaN);
 }
}
export function indicatorPoints(cs:Candle[],indicator:RemoteIndicator){const values=calculateIndicator(cs,indicator);return values.map((value,i)=>({time:cs[i].time,value})).filter(x=>Number.isFinite(x.value));}
