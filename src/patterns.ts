import type {Candle} from './market';
export type CandlePattern={time:number;position:'aboveBar'|'belowBar';color:string;shape:'circle'|'arrowUp'|'arrowDown';text:string};
export function detectCandlePatterns(candles:Candle[]):CandlePattern[]{
 const out:CandlePattern[]=[];
 for(let i=1;i<candles.length;i++){
  const c=candles[i],p=candles[i-1];
  const range=Math.max(c.high-c.low,Number.EPSILON),body=Math.abs(c.close-c.open);
  const upper=c.high-Math.max(c.open,c.close),lower=Math.min(c.open,c.close)-c.low;
  const bullish=c.close>c.open,bearish=c.close<c.open;
  if(body/range<=0.1)out.push({time:c.time,position:'aboveBar',color:'#e6bd67',shape:'circle',text:'Doji'});
  if(lower>=Math.max(body*2,range*0.45)&&upper<=range*0.2&&bullish)out.push({time:c.time,position:'belowBar',color:'#35d2a7',shape:'arrowUp',text:'Hammer'});
  if(upper>=Math.max(body*2,range*0.45)&&lower<=range*0.2&&bearish)out.push({time:c.time,position:'aboveBar',color:'#ff7189',shape:'arrowDown',text:'Shooting Star'});
  if(bearish&&p.close<p.open&&c.open>=p.close&&c.close<=p.open&&body>Math.abs(p.close-p.open))out.push({time:c.time,position:'belowBar',color:'#35d2a7',shape:'arrowUp',text:'Bullish Engulfing'});
  if(bullish&&p.close>p.open&&c.open<=p.close&&c.close>=p.open&&body>Math.abs(p.close-p.open))out.push({time:c.time,position:'aboveBar',color:'#ff7189',shape:'arrowDown',text:'Bearish Engulfing'});
 }
 return out.slice(-80);
}
export function supportResistance(candles:Candle[]):{support:number|null;resistance:number|null}{
 const bars=candles.slice(-80);if(bars.length<10)return {support:null,resistance:null};
 const lows:number[]=[],highs:number[]=[];
 for(let i=2;i<bars.length-2;i++){
  if(bars[i].low<bars[i-1].low&&bars[i].low<bars[i-2].low&&bars[i].low<bars[i+1].low&&bars[i].low<bars[i+2].low)lows.push(bars[i].low);
  if(bars[i].high>bars[i-1].high&&bars[i].high>bars[i-2].high&&bars[i].high>bars[i+1].high&&bars[i].high>bars[i+2].high)highs.push(bars[i].high);
 }
 const last=bars[bars.length-1].close;
 return {support:lows.filter(x=>x<last).sort((a,b)=>b-a)[0]??null,resistance:highs.filter(x=>x>last).sort((a,b)=>a-b)[0]??null};
}
