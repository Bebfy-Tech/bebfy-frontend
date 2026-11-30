import {useEffect,useState} from 'react';
import {useAuth} from '../contexts/AuthContext';
import {depositoApi} from '../services/depositos';
import type {Deposito} from '../services/depositos';
import {mensagemErro} from './ui';
export function DepositoSelect({value,onChange,operacao,disabled=false,label='Depósito da operação'}:{value:string;onChange:(v:string)=>void;operacao?:'venda'|'compra';disabled?:boolean;label?:string}){
 const {modules}=useAuth(),ativo=modules.MULTI_DEPOSITOS===true;
 const [dados,setDados]=useState<Deposito[]>([]),[erro,setErro]=useState(''),[loading,setLoading]=useState(false);
 useEffect(()=>{if(!ativo)return;let live=true;setLoading(true);depositoApi.listar().then(x=>{if(live)setDados(x)}).catch(e=>{if(live)setErro(mensagemErro(e))}).finally(()=>{if(live)setLoading(false)});return()=>{live=false}},[ativo]);
 if(!ativo)return null;
 const opcoes=dados.filter(d=>d.ativo&&(operacao==='venda'?d.permiteVenda:operacao==='compra'?d.permiteCompra:true));
 return <label>{label}<select aria-label={label} required value={value} disabled={disabled||loading} onChange={e=>onChange(e.target.value)}><option value="">{loading?'Carregando depósitos…':'Selecione o depósito'}</option>{opcoes.map(d=><option key={d.id} value={d.id}>{d.nome} ({d.codigo})</option>)}</select>{erro&&<small role="alert">{erro}</small>}</label>;
}