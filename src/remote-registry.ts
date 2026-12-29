export type RemoteStrategy = {id:string;name:string;file:string;engine:string;enabled:boolean;status:string;markets:string[];timeframes:string[];description?:string;definition?:{parameters?:Record<string,number>;validation?:Record<string,unknown>}};
export type RemoteIndicator = {id:string;name:string;group:string;operation:string;source:string;defaultPeriod:number;enabled:boolean;displayOnChart?:boolean;version?:string};
export type RemoteRegistry<T> = {schemaVersion:number;registryVersion:number;updatedAt:string;refreshSeconds?:number;strategies?:T[];indicators?:T[]};
const OWNER='hamedalhomdi11-code', REPO='Hamed-AI-Trading', BRANCH='main';
const base=(path:string,version:number)=>`https://raw.githubusercontent.com/${OWNER}/${REPO}/${BRANCH}/${path}?v=${version}&_=${Date.now()}`;
async function read<T>(path:string,version:number):Promise<T>{
 const response=await fetch(base(path,version),{cache:'no-store',headers:{'Cache-Control':'no-cache'}});
 if(!response.ok)throw new Error(`Registry fetch failed: ${path} (${response.status})`);
 return response.json() as Promise<T>;
}
export type RegistrySnapshot={strategies:RemoteStrategy[];indicators:RemoteIndicator[];strategyVersion:number;indicatorVersion:number;fetchedAt:number};
export async function fetchRegistries():Promise<RegistrySnapshot>{
 const [s,i]=await Promise.all([
  read<RemoteRegistry<RemoteStrategy>>('strategies/registry.json',Date.now()),
  read<RemoteRegistry<RemoteIndicator>>('indicators/registry.json',Date.now())
 ]);
 if(!Array.isArray(s.strategies)||!Array.isArray(i.indicators))throw new Error('Invalid remote registry schema');
 const strategies=await Promise.all(s.strategies.map(async item=>{try{return {...item,definition:await read<RemoteStrategy['definition']>(item.file,s.registryVersion)}}catch{return item}}));\n return {strategies,indicators:i.indicators,strategyVersion:s.registryVersion,indicatorVersion:i.registryVersion,fetchedAt:Date.now()};
}
