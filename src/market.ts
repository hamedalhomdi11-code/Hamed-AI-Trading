export type Candle={time:number,open:number,high:number,low:number,close:number,volume:number};
export type MarketFrame='1m'|'5m'|'15m'|'1h'|'4h'|'1d';
const intervals:MarketFrame[]=['1m','5m','15m','1h','4h','1d'];

export async function candles(symbol:string, interval:MarketFrame, limit=260):Promise<Candle[]>{
 const url=new URL('https://api.binance.com/api/v3/klines');
 url.searchParams.set('symbol',symbol);
 url.searchParams.set('interval',interval);
 url.searchParams.set('limit',String(limit));
 const r=await fetch(url,{cache:'no-store'});
 if(!r.ok)throw new Error('Binance HTTP '+r.status);
 const rows=await r.json() as any[][];
 return rows.map(x=>({time:Number(x[0])/1000,open:+x[1],high:+x[2],low:+x[3],close:+x[4],volume:+x[5]}));
}

export function ema(values:number[],period:number){
 const k=2/(period+1);
 let v=values[0]??0;
 return values.map((x,i)=>{v=i===0?x:x*k+v*(1-k);return v});
}

export function rsi(values:number[],period=14){
 if(values.length<=period)return 50;
 let gains=0,losses=0;
 for(let i=values.length-period;i<values.length;i++){
  const d=values[i]-values[i-1];
  if(d>0)gains+=d;else losses-=d;
 }
 if(losses===0)return 100;
 if(gains===0)return 0;
 const rs=(gains/period)/(losses/period);
 return 100-100/(1+rs);
}

function atrSeries(cs:Candle[],period=14){
 const tr=cs.map((c,i)=>{
  if(i===0)return c.high-c.low;
  const prev=cs[i-1].close;
  return Math.max(c.high-c.low,Math.abs(c.high-prev),Math.abs(c.low-prev));
 });
 const out:number[]=Array(cs.length).fill(0);
 if(cs.length<=period)return out;
 let value=tr.slice(1,period+1).reduce((a,b)=>a+b,0)/period;
 out[period]=value;
 for(let i=period+1;i<cs.length;i++){
  value=(value*(period-1)+tr[i])/period;
  out[i]=value;
 }
 return out;
}

function adx(cs:Candle[],period=14){
 if(cs.length<period*2+2)return 0;
 const tr:number[]=[],plus:number[]=[],minus:number[]=[];
 for(let i=1;i<cs.length;i++){
  const up=cs[i].high-cs[i-1].high;
  const down=cs[i-1].low-cs[i].low;
  plus.push(up>down&&up>0?up:0);
  minus.push(down>up&&down>0?down:0);
  tr.push(Math.max(cs[i].high-cs[i].low,Math.abs(cs[i].high-cs[i-1].close),Math.abs(cs[i].low-cs[i-1].close)));
 }
 const dx:number[]=[];
 for(let i=period-1;i<tr.length;i++){
  const start=i-period+1;
  const trSum=tr.slice(start,i+1).reduce((a,b)=>a+b,0);
  if(trSum<=0){dx.push(0);continue;}
  const p=100*plus.slice(start,i+1).reduce((a,b)=>a+b,0)/trSum;
  const m=100*minus.slice(start,i+1).reduce((a,b)=>a+b,0)/trSum;
  dx.push(p+m===0?0:100*Math.abs(p-m)/(p+m));
 }
 return dx.length?dx.slice(-period).reduce((a,b)=>a+b,0)/Math.min(period,dx.length):0;
}

function average(values:number[]){
 return values.length?values.reduce((a,b)=>a+b,0)/values.length:0;
}

/**
 * Trend + pullback/breakout continuation.
 * Signals use only completed candles. This is a conservative experimental
 * filter, not a claim of positive expectancy or a guaranteed win rate.
 */
export function signal(cs:Candle[],params:Record<string,number>={}){
 const closed=cs.slice(0,-1);
 if(closed.length<220)return null;

 const closes=closed.map(x=>x.close);
 const e20=ema(closes,params.emaFast??20),e50=ema(closes,params.emaMedium??50),e200=ema(closes,params.emaSlow??200);
 const lastIndex=closed.length-1;
 const last=closed[lastIndex],prev=closed[lastIndex-1];
 const atr=atrSeries(closed,params.atrPeriod??14)[lastIndex];
 if(!atr||!Number.isFinite(atr)||last.close<=0)return null;

 const momentum=rsi(closes,params.rsiPeriod??14);
 const strength=adx(closed,params.adxPeriod??14);
 const atrPct=atr/last.close;
 // Avoid flat markets and extreme volatility where fixed paper fills are fragile.
 if(strength<(params.minAdx??19)||atrPct<(params.minAtrPct??0.00035)||atrPct>(params.maxAtrPct??0.035))return null;

 const trendUp=e20[lastIndex]>e50[lastIndex]&&e50[lastIndex]>e200[lastIndex]&&e50[lastIndex]>e50[lastIndex-(params.trendSlopeLookback??5)];
 const trendDown=e20[lastIndex]<e50[lastIndex]&&e50[lastIndex]<e200[lastIndex]&&e50[lastIndex]<e50[lastIndex-5];
 if(!trendUp&&!trendDown)return null;

 const prior=closed.slice(Math.max(0,lastIndex-(params.breakoutLookback??20)),lastIndex);
 if(prior.length<(params.breakoutLookback??20))return null;
 const priorHigh=Math.max(...prior.map(x=>x.high));
 const priorLow=Math.min(...prior.map(x=>x.low));
 const priorVolume=average(closed.slice(Math.max(0,lastIndex-20),lastIndex).map(x=>x.volume));
 const volumeRatio=priorVolume>0?last.volume/priorVolume:0;
 const candleRange=Math.max(last.high-last.low,Number.EPSILON);
 const bodyRatio=Math.abs(last.close-last.open)/candleRange;
 const bullishCandle=last.close>last.open&&last.close>prev.high&&bodyRatio>=(params.confirmationBodyRatio??0.38);
 const bearishCandle=last.close<last.open&&last.close<prev.low&&bodyRatio>=0.38;

 const pullbackBuy=last.low<=e20[lastIndex]+atr*0.20&&last.close>e20[lastIndex]&&bullishCandle&&momentum>=51&&momentum<=69&&volumeRatio>=(params.pullbackVolumeRatio??0.80);
 const breakoutBuy=last.close>priorHigh&&bullishCandle&&momentum>=55&&momentum<=72&&volumeRatio>=(params.breakoutVolumeRatio??1.15)&&last.close-e20[lastIndex]<=atr*2;
 const pullbackSell=last.high>=e20[lastIndex]-atr*0.20&&last.close<e20[lastIndex]&&bearishCandle&&momentum>=31&&momentum<=49&&volumeRatio>=0.80;
 const breakoutSell=last.close<priorLow&&bearishCandle&&momentum>=28&&momentum<=45&&volumeRatio>=1.15&&e20[lastIndex]-last.close<=atr*2;

 const buy=trendUp&&(pullbackBuy||breakoutBuy);
 const sell=trendDown&&(pullbackSell||breakoutSell);
 if(!buy&&!sell)return null;

 const side=buy?'BUY' as const:'SELL' as const;
 // ATR-sized protective stop and a minimum 1.6R target.
 const stopDistance=atr*(params.stopAtr??1.5);
 const targetDistance=atr*(params.targetAtr??2.4);
 const setupType=(buy?(breakoutBuy?'breakout':'pullback'):(breakoutSell?'breakout':'pullback'));
 const trendScore=Math.min(12,Math.max(0,(strength-19)*0.65));
 const volumeScore=Math.min(8,Math.max(0,(volumeRatio-0.8)*12));
 const candleScore=Math.min(5,bodyRatio*5);
 const setupScore=setupType==='breakout'?5:3;
 const score=Math.round(Math.min(95,70+trendScore+volumeScore+candleScore+setupScore));

 return {
  side,
  entry:last.close,
  stop:side==='BUY'?last.close-stopDistance:last.close+stopDistance,
  target:side==='BUY'?last.close+targetDistance:last.close-targetDistance,
  rsi:momentum,
  time:last.time,
  score
 };
}

export const frames=intervals;
