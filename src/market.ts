export type Candle={time:number,open:number,high:number,low:number,close:number,volume:number};
export type MarketFrame='1m'|'5m'|'15m'|'1h'|'4h'|'1d';
const intervals:MarketFrame[]=['1m','5m','15m','1h','4h','1d'];
export async function candles(symbol:string,interval:MarketFrame,limit=260):Promise<Candle[]>{
 const url=new URL('https://api.binance.com/api/v3/klines');url.searchParams.set('symbol',symbol);url.searchParams.set('interval',interval);url.searchParams.set('limit',String(limit));
 const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw new Error('Binance HTTP '+r.status);
 const rows=await r.json() as any[][];return rows.map(x=>({time:Number(x[0])/1000,open:+x[1],high:+x[2],low:+x[3],close:+x[4],volume:+x[5]}));
}
export function ema(values:number[],period:number){const k=2/(period+1);let v=values[0]??0;return values.map((x,i)=>(v=i===0?x:x*k+v*(1-k)));}
export function rsi(values:number[],period=14){if(values.length<=period)return 50;let gains=0,losses=0;for(let i=values.length-period;i<values.length;i++){const d=values[i]-values[i-1];if(d>0)gains+=d;else losses-=d;}if(losses===0)return 100;if(gains===0)return 0;const rs=gains/losses;return 100-100/(1+rs);}
function atrSeries(cs:Candle[],period=14){const tr=cs.map((c,i)=>i===0?c.high-c.low:Math.max(c.high-c.low,Math.abs(c.high-cs[i-1].close),Math.abs(c.low-cs[i-1].close)));const out:number[]=Array(cs.length).fill(0);if(cs.length<=period)return out;let v=tr.slice(1,period+1).reduce((a,b)=>a+b,0)/period;out[period]=v;for(let i=period+1;i<cs.length;i++){v=(v*(period-1)+tr[i])/period;out[i]=v;}return out;}
function adx(cs:Candle[],period=14){if(cs.length<period*2+2)return 0;const tr:number[]=[],plus:number[]=[],minus:number[]=[];for(let i=1;i<cs.length;i++){const up=cs[i].high-cs[i-1].high,down=cs[i-1].low-cs[i].low;plus.push(up>down&&up>0?up:0);minus.push(down>up&&down>0?down:0);tr.push(Math.max(cs[i].high-cs[i].low,Math.abs(cs[i].high-cs[i-1].close),Math.abs(cs[i].low-cs[i-1].close)));}const dx:number[]=[];for(let i=period-1;i<tr.length;i++){const a=i-period+1,t=tr.slice(a,i+1).reduce((x,y)=>x+y,0);const p=t?100*plus.slice(a,i+1).reduce((x,y)=>x+y,0)/t:0,m=t?100*minus.slice(a,i+1).reduce((x,y)=>x+y,0)/t:0;dx.push(p+m?100*Math.abs(p-m)/(p+m):0);}return dx.length?dx.slice(-period).reduce((x,y)=>x+y,0)/Math.min(period,dx.length):0;}
const avg=(a:number[])=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
export type StrategySignal={side:'BUY'|'SELL';entry:number;stop:number;target:number;rsi:number;time:number;score:number;setup:string};
/** Signals are calculated from closed candles only. All engines are experimental. */
export function signal(cs:Candle[],params:Record<string,number>={},engine='trend-pullback-v2'):StrategySignal|null{
 const closed=cs.slice(0,-1);if(closed.length<220)return null;
 const closes=closed.map(x=>x.close),i=closed.length-1,last=closed[i],prev=closed[i-1];
 const fast=ema(closes,params.emaFast??20),mid=ema(closes,params.emaMedium??50),slow=ema(closes,params.emaSlow??200);
 const atr=atrSeries(closed,params.atrPeriod??14)[i];if(!atr||!Number.isFinite(atr)||last.close<=0)return null;
 const momentum=rsi(closes,params.rsiPeriod??14),strength=adx(closed,params.adxPeriod??14),atrPct=atr/last.close;
 if(atrPct<(params.minAtrPct??0.00035)||atrPct>(params.maxAtrPct??0.035))return null;
 const up=fast[i]>mid[i]&&mid[i]>slow[i],down=fast[i]<mid[i]&&mid[i]<slow[i];
 let buy=false,sell=false,setup='';
 if(engine==='trend-pullback-v2'){
  if(strength<(params.minAdx??19))return null;
  const prior=closed.slice(Math.max(0,i-(params.breakoutLookback??20)),i);if(prior.length<(params.breakoutLookback??20))return null;
  const ph=Math.max(...prior.map(x=>x.high)),pl=Math.min(...prior.map(x=>x.low)),vol=avg(closed.slice(Math.max(0,i-20),i).map(x=>x.volume)),vr=vol?last.volume/vol:0;
  const range=Math.max(last.high-last.low,Number.EPSILON),body=Math.abs(last.close-last.open)/range;
  const bull=last.close>last.open&&last.close>prev.high&&body>=(params.confirmationBodyRatio??0.38),bear=last.close<last.open&&last.close<prev.low&&body>=0.38;
  const pb=last.low<=fast[i]+atr*.2&&last.close>fast[i]&&bull&&momentum>=51&&momentum<=69&&vr>=(params.pullbackVolumeRatio??.8);
  const bo=last.close>ph&&bull&&momentum>=55&&momentum<=72&&vr>=(params.breakoutVolumeRatio??1.15)&&last.close-fast[i]<=atr*2;
  const ps=last.high>=fast[i]-atr*.2&&last.close<fast[i]&&bear&&momentum>=31&&momentum<=49&&vr>=.8;
  const bs=last.close<pl&&bear&&momentum>=28&&momentum<=45&&vr>=1.15&&fast[i]-last.close<=atr*2;
  buy=up&&(pb||bo);sell=down&&(ps||bs);setup=bo||bs?'breakout':'pullback';
 }else if(engine==='ema-momentum-v1'){
  if(strength<(params.minAdx??16))return null;
  const macdNow=ema(closes,12)[i]-ema(closes,26)[i],macdPrev=ema(closes,12)[i-1]-ema(closes,26)[i-1];
  buy=up&&macdNow>0&&macdNow>macdPrev&&momentum>=52&&momentum<=72&&last.close>prev.high;
  sell=down&&macdNow<0&&macdNow<macdPrev&&momentum>=28&&momentum<=48&&last.close<prev.low;setup='ema-momentum';
 }else if(engine==='rsi-bollinger-reversal-v1'){
  const window=closes.slice(i-19,i+1),mean=avg(window),sd=Math.sqrt(avg(window.map(x=>(x-mean)**2))),upper=mean+2*sd,lower=mean-2*sd;
  buy=last.close<lower&&momentum<=(params.oversold??30)&&last.close>last.open;
  sell=last.close>upper&&momentum>=(params.overbought??70)&&last.close<last.open;setup='rsi-bollinger-reversal';
 }else return null;
 if(!buy&&!sell)return null;
 const side=buy?'BUY':'SELL',stopD=atr*(params.stopAtr??1.5),targetD=atr*(params.targetAtr??2.4);
 const score=Math.round(Math.min(95,65+Math.min(15,Math.max(0,(strength-15)*.6))+Math.min(10,Math.abs(momentum-50)*.25)+10));
 return {side,entry:last.close,stop:side==='BUY'?last.close-stopD:last.close+stopD,target:side==='BUY'?last.close+targetD:last.close-targetD,rsi:momentum,time:last.time,score,setup};
}
export const frames=intervals;
