export type EnderecoCep={cep:string;logradouro:string;bairro:string;cidade:string;uf:string};
const ufs=new Set('AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' '));
export function normalizarCep(v:string){return /^[0-9]{5}-?[0-9]{3}$/.test(v)?v.replace('-',''):null}
const cache=new Map<string,{data:EnderecoCep;ate:number}>();
export async function consultarCep(valor:string,signal?:AbortSignal):Promise<EnderecoCep|null>{
 const cep=normalizarCep(valor);
 if(!cep)throw new Error('CEP inválido.');
 if(signal?.aborted)throw new DOMException('Consulta cancelada.','AbortError');
 const anterior=cache.get(cep);
 if(anterior&&anterior.ate>Date.now())return {...anterior.data};
 cache.delete(cep);
 const ac=new AbortController();
 const cancelar=()=>ac.abort();
 signal?.addEventListener('abort',cancelar,{once:true});
 const timeout=setTimeout(cancelar,5000);
 try{
  const r=await fetch('https://viacep.com.br/ws/'+cep+'/json/',{signal:ac.signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',headers:{Accept:'application/json'}});
  if(!r.ok)throw new Error('Consulta indisponível.');
  const v:unknown=await r.json();
  if(!v||typeof v!=='object'||Array.isArray(v))throw new Error('Resposta inválida.');
  const d=v as Record<string,unknown>;
  if(d.erro===true||d.erro==='true')return null;
  if(typeof d.cep!=='string'||normalizarCep(d.cep)!==cep||typeof d.logradouro!=='string'||typeof d.bairro!=='string'||typeof d.localidade!=='string'||typeof d.uf!=='string'||!ufs.has(d.uf)||!d.localidade.trim()||d.logradouro.length>160||d.bairro.length>80||d.localidade.length>80)throw new Error('Resposta inválida.');
  if(ac.signal.aborted)throw new DOMException('Consulta cancelada.','AbortError');
  const data={cep,logradouro:d.logradouro.trim(),bairro:d.bairro.trim(),cidade:d.localidade.trim(),uf:d.uf};
  if(cache.size>=100){const primeiro=cache.keys().next().value;if(primeiro!==undefined)cache.delete(primeiro)}
  cache.set(cep,{data,ate:Date.now()+15*60*1000});
  return {...data};
 }finally{clearTimeout(timeout);signal?.removeEventListener('abort',cancelar)}
}

/** Keep number and complement user-supplied; provider's complement is not a unit number. */
export function montarEnderecoCep(d:EnderecoCep,numero:string,complemento:string){
 const logradouro=d.logradouro.trim(),n=numero.trim(),c=complemento.trim();
 return [logradouro&&n?logradouro+', '+n:logradouro||n,c,d.bairro,d.cidade+' - '+d.uf,'CEP '+d.cep.slice(0,5)+'-'+d.cep.slice(5)].filter(Boolean).join(', ');
}
