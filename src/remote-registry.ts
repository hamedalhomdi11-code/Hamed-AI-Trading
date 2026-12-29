export type RemoteStrategy={id:string;name:string;file:string;engine:string;enabled:boolean;status:string;markets:string[];timeframes:string[];indicatorIds:string[];description?:string;definition?:{parameters?:Record<string,number>;validation?:Record<string,unknown>};loadError?:string};
export type RemoteIndicator={id:string;name:string;group:string;operation:string;source:string;defaultPeriod:number;enabled:boolean;displayOnChart?:boolean;version?:string};
export type RemoteRegistry<T>={schemaVersion:number;registryVersion:number;updatedAt:string;refreshSeconds?:number;strategies?:T[];indicators?:T[]};
const OWNER='hamedalhomdi11-code',REPO='Hamed-AI-Trading',BRANCH='main';
async function read<T>(path:string):Promise<T>{
 const url='https://raw.githubusercontent.com/'+OWNER+'/'+REPO+'/'+BRANCH+'/'+path+'?v='+Date.now();
 const response=await fetch(url,{cache:'no-store',mode:'cors',headers:{'Cache-Control':'no-cache'}});
 if(!response.ok)throw new Error(path+' returned HTTP '+response.status);
 const text=await response.text();try{return JSON.parse(text) as T;}catch{throw new Error(path+' returned invalid JSON');}
}
export type RegistrySnapshot={strategies:RemoteStrategy[];indicators:RemoteIndicator[];strategyVersion:number;indicatorVersion:number;fetchedAt:number;strategyUpdatedAt:string;indicatorUpdatedAt:string};
export async function fetchRegistries():Promise<RegistrySnapshot>{
 const [s,i]=await Promise.all([read<RemoteRegistry<RemoteStrategy>>('strategies/registry.json'),read<RemoteRegistry<RemoteIndicator>>('indicators/registry.json')]);
 if(!Array.isArray(s.strategies)||!Array.isArray(i.indicators))throw new Error('Registry schema invalid: strategies/indicators array missing');
 const strategies=await Promise.all(s.strategies.map(async item=>{
  if(!item.file)return {...item,loadError:'Strategy definition path is missing'};
  try{return {...item,definition:await read<RemoteStrategy['definition']>(item.file),loadError:undefined};}
  catch(e){return {...item,loadError:e instanceof Error?e.message:'Could not load strategy definition'};}
 }));
 return {strategies,indicators:i.indicators,strategyVersion:s.registryVersion,indicatorVersion:i.registryVersion,fetchedAt:Date.now(),strategyUpdatedAt:s.updatedAt,indicatorUpdatedAt:i.updatedAt};
}
