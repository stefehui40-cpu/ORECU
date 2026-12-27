import {timestamp,completeReceipt} from './core.js';
export function allocate(state,value,now,random=Math.random){
 const date=timestamp(now).date;
 const next=state?.date===date?structuredClone(state):{date,counters:{},used:[]};
 const suffix=date.slice(0,2)+date.slice(3,5)+date.slice(-2);
 const raw=String(value).trim();let number;
 if(/^\d{1,4}$/.test(raw)){
  const prefix=Number(raw),range=10**(5-raw.length),limit=(prefix+1)*range;
  const increment=n=>n+(random()<.5||n+6>=limit?3:6);
  let n=next.counters[raw]===undefined?prefix*range+Math.floor(random()*range/2):increment(next.counters[raw]);
  while(n<limit&&next.used.includes(String(n).padStart(5,'0')+suffix))n=increment(n);
  if(n>=limit)throw Error('Compteur épuisé pour ce préfixe aujourd’hui. Choisissez un autre préfixe.');
  next.counters[raw]=n;number=String(n).padStart(5,'0')+suffix;
 }else{number=completeReceipt(raw,now);if(next.used.includes(number))throw Error('Ce numéro de reçu a déjà été utilisé aujourd’hui. Choisissez un autre numéro ou modifiez le reçu existant.');}
 next.used.push(number);return {state:next,number};
}
export async function reserveNumber(value,now=new Date()){
 if(!globalThis.indexedDB)throw Error('Le stockage du navigateur est indisponible : impossible de réserver un numéro sans doublon.');
 const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('orecu-numbering',1);r.onupgradeneeded=()=>r.result.createObjectStore('daily');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(Error('Impossible d’ouvrir la mémoire des numéros.'));});
 try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction('daily','readwrite'),store=tx.objectStore('daily');let number,error;
  const request=store.get('current');request.onsuccess=()=>{try{const result=allocate(request.result,value,now);number=result.number;store.put(result.state,'current');}catch(e){error=e;tx.abort();}};
  tx.oncomplete=()=>resolve(number);tx.onabort=tx.onerror=()=>reject(error||Error('Le numéro n’a pas pu être mémorisé. Vérifiez le stockage du navigateur.'));
 });}finally{db.close();}
}
