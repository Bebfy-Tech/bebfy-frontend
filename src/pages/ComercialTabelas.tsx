import {useEffect,useState} from 'react';
import {Notice,mensagemErro} from '../components/ui';
import {comercial} from '../services/comercial';
import type {Tabela,Pagina} from '../services/comercial';
import {ComercialTabelaForm} from './ComercialTabelaForm';
import {ComercialFaixasForm} from './ComercialFaixasForm';
import {ComercialTabelaOperacoes} from './ComercialTabelaOperacoes';
type Acao='editar'|'faixas'|'duplicar'|'reajustar'|'historico';
const data=(s:string|null)=>s?s.slice(0,10).split('-').reverse().join('/'):'Sem limite';
export function ComercialTabelas(){
 const [rows,setRows]=useState<Pagina<Tabela>|null>(null),[page,setPage]=useState(1),[busca,setBusca]=useState(''),[q,setQ]=useState(''),[rev,setRev]=useState(0),[loading,setLoading]=useState(false),[erro,setErro]=useState(''),[ok,setOk]=useState(''),[nova,setNova]=useState(false),[modal,setModal]=useState<{t:Tabela;acao:Acao}|null>(null);
 useEffect(()=>{let live=true;setLoading(true);setErro('');setRows(null);comercial.tabelas(page,q).then(v=>{if(live)setRows(v)}).catch(e=>{if(live)setErro(mensagemErro(e))}).finally(()=>{if(live)setLoading(false)});return()=>{live=false}},[page,q,rev]);
 const close=()=>{setNova(false);setModal(null)};
 const saved=()=>{close();setOk('Operação comercial registrada.');setRev(v=>v+1)};
 return <section className="fd-panel fd-list"><Notice message={erro} onClose={()=>setErro('')}/><Notice message={ok} success onClose={()=>setOk('')}/><div className="fd-list-head"><div><h2>Tabelas de preços</h2><small>Preços por volume, vigência e condições comerciais.</small></div><div className="ca-actions"><button className="fd-secondary" disabled={loading} onClick={()=>setRev(v=>v+1)}>Atualizar</button><button className="fd-primary" onClick={()=>setNova(true)}>Nova tabela</button></div></div><form className="ca-search" onSubmit={e=>{e.preventDefault();setPage(1);setQ(busca)}}><label>Pesquisar tabela<input value={busca} onChange={e=>setBusca(e.target.value)} maxLength={120}/></label><button className="fd-secondary">Buscar</button></form>
 {loading?<p className="fd-empty">Carregando tabelas...</p>:rows&&<><div className="fd-scroll"><table className="fd-table"><thead><tr>{['Tabela','Vigência','Faixas','Clientes','Situação','Ações'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{rows.itens.map(t=><tr key={t.id}><td><b>{t.nome}</b><small>{t.descricao}</small></td><td>{data(t.vigenciaInicio)}<small>Até {data(t.vigenciaFim)}</small></td><td>{t._count?.faixas??0}</td><td>{t._count?.clientes??0}</td><td><span className={'fd-pill '+(t.ativo?'green':'neutral')}>{t.ativo?'Ativa':'Inativa'}</span></td><td><div className="ca-actions">{([['editar','Editar'],['faixas','Faixas e simulação'],['duplicar','Duplicar'],['reajustar','Reajustar'],['historico','Histórico']] as [Acao,string][]).map(([acao,label])=><button key={acao} className="fd-secondary" onClick={()=>setModal({t,acao})}>{label}</button>)}</div></td></tr>)}</tbody></table></div>{!rows.itens.length&&<p className="fd-empty">Nenhuma tabela cadastrada.</p>}<div className="fd-pages"><span>{rows.total} registros · Página {page}</span><div><button className="fd-secondary" disabled={page<=1} onClick={()=>setPage(v=>v-1)}>Anterior</button><button className="fd-secondary" disabled={page*rows.limite>=rows.total} onClick={()=>setPage(v=>v+1)}>Próxima</button></div></div></>}
 {nova&&<ComercialTabelaForm onClose={close} onSaved={saved}/>}
 {modal?.acao==='editar'&&<ComercialTabelaForm t={modal.t} onClose={close} onSaved={saved}/>}
 {modal?.acao==='faixas'&&<ComercialFaixasForm t={modal.t} onClose={close} onSaved={saved}/>}
 {modal&&(modal.acao==='duplicar'||modal.acao==='reajustar'||modal.acao==='historico')&&<ComercialTabelaOperacoes t={modal.t} acao={modal.acao} onClose={close} onSaved={saved}/>}
 </section>
}
