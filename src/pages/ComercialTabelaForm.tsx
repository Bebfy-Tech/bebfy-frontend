import {useState,useRef} from 'react';
import {Modal,Notice,mensagemErro} from '../components/ui';
import {comercial} from '../services/comercial';
import type {Tabela,TabelaDados} from '../services/comercial';
export function ComercialTabelaForm({t,onClose,onSaved}:{t?:Tabela;onClose:()=>void;onSaved:()=>void}){
 const [d,setD]=useState<TabelaDados>({nome:t?.nome??'',descricao:t?.descricao??null,ativo:t?.ativo??false,vigenciaInicio:t?.vigenciaInicio?.slice(0,10)??null,vigenciaFim:t?.vigenciaFim?.slice(0,10)??null});
 const [erro,setErro]=useState(''),[busy,setBusy]=useState(false);const lock=useRef(false);
 const set=<K extends keyof TabelaDados>(k:K,v:TabelaDados[K])=>setD(x=>({...x,[k]:v}));
 return <Modal title={t?'Editar tabela':'Nova tabela de preços'} busy={busy} onClose={onClose}><form className="fd-form" onSubmit={async e=>{e.preventDefault();if(lock.current)return;lock.current=true;setBusy(true);setErro('');try{await comercial.salvarTabela(d,t);onSaved()}catch(e){setErro(mensagemErro(e))}finally{lock.current=false;setBusy(false)}}}><Notice message={erro}/><label>Nome<input required minLength={2} maxLength={120} value={d.nome} onChange={e=>set('nome',e.target.value)}/></label><label>Descrição<textarea maxLength={500} value={d.descricao??''} onChange={e=>set('descricao',e.target.value||null)}/></label><div className="ca-grid"><label>Início da vigência<input type="date" value={d.vigenciaInicio??''} onChange={e=>set('vigenciaInicio',e.target.value||null)}/></label><label>Fim da vigência<input type="date" min={d.vigenciaInicio??undefined} value={d.vigenciaFim??''} onChange={e=>set('vigenciaFim',e.target.value||null)}/></label></div><label>Situação<select aria-label="Situação" value={String(d.ativo)} onChange={e=>set('ativo',e.target.value==='true')}><option value="false">Inativa — em preparação</option><option value="true">Ativa</option></select></label><button className="fd-primary" disabled={busy}>Salvar tabela</button></form></Modal>
}
