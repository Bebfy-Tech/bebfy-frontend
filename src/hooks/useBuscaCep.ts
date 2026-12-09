import {useEffect,useRef,useState} from 'react';
import {consultarCep,normalizarCep} from '../services/cep';
import type {EnderecoCep} from '../services/cep';
type Situacao='idle'|'buscando'|'encontrado'|'inexistente'|'erro';
export function useBuscaCep(valor:string,aplicar:(d:EnderecoCep)=>void){
 const cep=normalizarCep(valor),[tentativa,setTentativa]=useState(0),[situacao,setSituacao]=useState<Situacao>('idle');
 const atual=useRef<AbortController|null>(null),callback=useRef(aplicar);
 useEffect(()=>{callback.current=aplicar},[aplicar]);
 useEffect(()=>{
  if(!cep){setSituacao('idle');return}
  const ac=new AbortController();atual.current=ac;setSituacao('buscando');
  const timer=window.setTimeout(()=>{
   consultarCep(cep,ac.signal).then(r=>{
    if(ac.signal.aborted)return;
    if(!r){setSituacao('inexistente');return}
    callback.current(r);setSituacao('encontrado');
   }).catch(()=>{if(!ac.signal.aborted)setSituacao('erro')});
  },350);
  return()=>{window.clearTimeout(timer);ac.abort();if(atual.current===ac)atual.current=null};
 },[cep,tentativa]);
 function cancelar(){atual.current?.abort();setSituacao('idle')}
 return {situacao,cancelar,repetir:()=>setTentativa(v=>v+1),valido:cep!==null};
}
