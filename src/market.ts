export type Candle={time:number,open:number,high:number,low:number,close:number,volume:number};
export type MarketFrame='1m'|'5m'|'15m'|'1h'|'4h'|'1d';
const intervals:MarketFrame[]=['1m','5m','15m','1h','4h','1d'];
export async function candles(symbol:string, interval:MarketFrame, limit=160):Promise<Candle[]>{
 const url=new URL('https://api.binance.com/api/v3/klines');url.searchParams.set('symbol',symbol);url.searchParams.set('interval',interval);url.searchParams.set('limit',String(limit));
 const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw new Error('Binance HTTP '+r.status);
 const rows=await r.json() as unknown[][];return rows.map(x=>({time:Number(x[0])/1000,open:+x[1],high:+x[2],low:+x[3],close:+x[4],volume:+x[5]}));
}
export function ema(values:number[],period:number){const k=2/(period+1);let v=values[0]??0;return values.map((x,i)=>{v=i===0?x:x*k+v*(1-k);return v})}
export function rsi(values:number[],period=14){if(values.length<=period)return 50;let gains=0,loss=0;for(let i=values.length-period;i<values.length;i++){const d=values[i]-values[i-1];if(d>0)gains+=d;else loss-=d}if(!loss)return 100;const rs=(gains/period)/(loss/period);return 100-100/(1+rs)}
export function signal(cs:Candle[]){const closed=cs.slice(0,-1);if(closed.length<60)return null;const c=closed.map(x=>x.close),fast=ema(c,9),slow=ema(c,21),last=closed.at(-1)!;const momentum=rsi(c);const bullish=fast.at(-1)!>slow.at(-1)!&&momentum>=52&&momentum<=70;const bearish=fast.at(-1)!<slow.at(-1)!&&momentum<=48&&momentum>=30;if(!bullish&&!bearish)return null;const risk=Math.max(last.close*.002, last.high-last.low);return {side:bullish?'BUY' as const:'SELL' as const,entry:last.close,stop:bullish?last.close-risk:last.close+risk,target:bullish?last.close+risk*2:last.close-risk*2,rsi:momentum,time:last.time,score:Math.round(60+Math.min(25,Math.abs(momentum-50)))}}
export const frames=intervals;