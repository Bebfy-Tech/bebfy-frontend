import {useState} from 'react';
import {useBuscaCep} from '../hooks/useBuscaCep';
import {montarEnderecoCep,normalizarCep} from '../services/cep';
import type {EnderecoCep} from '../services/cep';
import './busca-cep.css';
type Props={disabled?:boolean;enderecoAtual?:string|null;cep?:string|null;onCepChange?:(cep:string)=>void;onAplicar:(endereco:string,dados:EnderecoCep)=>void};
/** Existing text addresses have no structured number/complement. Never silently overwrite them. */
export function BuscaCepEndereco({disabled=false,enderecoAtual,cep,onCepChange,onAplicar}:Props){
 const [local,setLocal]=useState(''),[consultar,setConsultar]=useState(false),[resultado,setResultado]=useState<EnderecoCep|null>(null),[numero,setNumero]=useState(''),[complemento,setComplemento]=useState(''),[aplicado,setAplicado]=useState(false);
 const valor=cep===undefined?local:cep??'';
 const busca=useBuscaCep(consultar?valor:'',setResultado);
 const encontrado=resultado&&normalizarCep(valor)===resultado.cep?resultado:null;
 const mudar=(v:string)=>{
  busca.cancelar();setResultado(null);setAplicado(false);setConsultar(true);setNumero('');setComplemento('');
  const novo=v.replace(/\D/g,'').slice(0,8);
  if(onCepChange)onCepChange(novo);else setLocal(novo);
 };
 const texto=encontrado?montarEnderecoCep(encontrado,numero,complemento):'';
 function aplicar(){
  if(disabled||!encontrado||busca.situacao!=='encontrado'||!texto||texto.length>500)return;
  if(enderecoAtual?.trim()&&enderecoAtual.trim()!==texto&&!window.confirm('Substituir o endereço atual pelo endereço localizado? Confira número e complemento antes de confirmar.'))return;
  onAplicar(texto,encontrado);setAplicado(true);
 }
 return <div className="bf-cep-assist">
  <label>{onCepChange?'CEP':'Buscar endereço pelo CEP'}<input type="text" inputMode="numeric" autoComplete="off" maxLength={9} value={valor.replace(/\D/g,'').slice(0,8).replace(/^(\d{5})(\d)/,'$1-$2')} disabled={disabled} onChange={e=>mudar(e.target.value)} placeholder="00000-000"/></label>
  <small role="status">{busca.situacao==='buscando'?'Consultando CEP...':busca.situacao==='erro'?'Consulta indisponível. Preencha manualmente.':busca.situacao==='inexistente'?'CEP não encontrado. Confira o código ou preencha manualmente.':aplicado?'Endereço aplicado. Confira os dados antes de salvar.':encontrado?'Endereço localizado. Complete e aplique os dados.':'Informe oito dígitos para localizar o endereço.'}</small>
  {normalizarCep(valor)&&busca.situacao!=='buscando'&&!encontrado&&<button type="button" className="fd-secondary" disabled={disabled} onClick={()=>{setConsultar(true);busca.repetir()}}>Consultar CEP</button>}
  {busca.situacao==='buscando'&&<button type="button" className="fd-secondary" disabled={disabled} onClick={()=>{busca.cancelar();setConsultar(false)}}>Preencher manualmente</button>}
  {encontrado&&busca.situacao==='encontrado'&&<div className="bf-cep-preview">
   <p>{[encontrado.logradouro,encontrado.bairro,encontrado.cidade+' - '+encontrado.uf].filter(Boolean).join(', ')}</p>
   {(!encontrado.logradouro||!encontrado.bairro)&&<small>CEP genérico: complete a rua e o bairro no campo de endereço após aplicar.</small>}
   <div className="bf-cep-fields"><label>Número<input type="text" maxLength={20} disabled={disabled} value={numero} onChange={e=>{setNumero(e.target.value);setAplicado(false)}}/></label><label>Complemento<input type="text" maxLength={100} disabled={disabled} value={complemento} onChange={e=>{setComplemento(e.target.value);setAplicado(false)}}/></label></div>
   <button type="button" className="fd-secondary" disabled={disabled||aplicado||texto.length>500} onClick={aplicar}>Aplicar endereço</button>
  </div>}
 </div>
}
