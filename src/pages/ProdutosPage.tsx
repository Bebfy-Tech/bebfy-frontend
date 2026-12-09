import {CatalogoBebfy} from '../components/CatalogoBebfy';
import {ProdutosMassa} from '../components/ProdutosMassa';
import {LotesFichaProduto} from '../components/LotesFichaProduto';
import {EmbalagensProduto} from '../components/EmbalagensProduto';
import {HistoricoPrecosProduto} from '../components/HistoricoPrecosProduto';
import { unidadesApi } from '../services/unidades';
import type { Unidade } from '../services/unidades';
import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, ArrowLeft, CalendarClock, Check, ChevronLeft, ChevronRight, Clock, Eye, Grid2X2, Package, Pencil, Plus, RefreshCcw, Save, Search, ShoppingCart, Trash2, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { hasModule } from '../services/moduleAccess';
import { api } from '../services/api';
import { definicoes, montarDados, recursoApi, valor } from '../services/operacional';
import type { Campo, Linha, Valores } from '../services/operacional';
import { dinheiro, dataBR, mensagemErro, MoneyInput, Modal, Notice } from '../components/ui';
import { ProdutoFoto } from '../components/ProdutoFoto';
import './produtos-premium.css';
import {useUnsavedChanges} from '../components/useUnsavedChanges';

const campos=definicoes.produtos.fields;
const metadados={marca:120,fabricante:160,grupo:120,subgrupo:120,descricaoComplementar:2000,ncm:8,cest:7} as const;
const limite=(key:string)=>metadados[key as keyof typeof metadados];
type Filtro='todos'|'ativos'|'inativos'|'baixo'|'validade';
type PaginaProdutos={itens:Linha[];total:number;pagina:number;limite:number;resumo:{total:number;ativos:number;estoqueBaixo:number;proximosVencimento:number}};
type Aba='identificacao'|'comercial'|'estoque'|'historico';
type HistoricoAba='movimentos'|'precos'|'gerencial';
const num=(v:unknown)=>Number(v)||0;
const baixo=(p:Linha)=>Boolean(p.ativo)&&num(p.estoqueAtual)<=num(p.estoqueMinimo);
const margem=(p:Linha|Valores)=>num(p.precoVendaVarejo)>0?(num(p.precoVendaVarejo)-num(p.precoCusto))/num(p.precoVendaVarejo)*100:null;
const percent=(v:number|null)=>v===null?'—':v.toLocaleString('pt-BR',{maximumFractionDigits:2})+'%';
const inicial=():Valores=>Object.fromEntries(campos.map(c=>[c.key,c.type==='checkbox'?false:c.key==='unidadeMedida'?'UN':c.key==='fardoQuantidade'?1:'']));
const draftOf=(p:Linha):Valores=>({...Object.fromEntries(campos.map(c=>{const v=p[c.key];return [c.key,typeof v==='boolean'?v:String(v??'')] as const;})),unidadeMedidaId:String(p.unidadeMedidaId??''),unidadeEmbalagemId:String(p.unidadeEmbalagemId??'')});
const show=(v:unknown)=>v==null||v===''?'—':String(v);

function ProductField({campo,draft,categories,change,disabled=false}:{campo:Campo;draft:Valores;categories:Linha[];change:(key:string,v:string|boolean)=>void;disabled?:boolean}){
 const key=campo.key;const id='produto-'+key;const val=draft[key];
 return <label className={'bp-field '+(key==='nome'||campo.span?'bp-name':'')} htmlFor={id}><span>{campo.label}{campo.required&&<b className="bp-required"> *</b>}</span>
 {campo.type==='checkbox'?<div className="bp-check"><input id={id} type="checkbox" checked={Boolean(val)} disabled={disabled} onChange={e=>change(key,e.target.checked)}/>{val?'Sim':'Não'}</div>:
 campo.type==='select'?<select id={id} value={String(val??'')} onChange={e=>change(key,e.target.value)} disabled={disabled} required={campo.required}><option value="">Selecione...</option>{(campo.resource==='categorias'?categories.map(c=>({value:String(c.id),label:String(c.nome)})):campo.options??[]).map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>:
 campo.type==='number'&&campo.label.includes('(R$)')?<MoneyInput id={id} value={String(val??'')} onValue={v=>change(key,v)} required={campo.required} disabled={disabled}/>:
 campo.type==='textarea'?<textarea id={id} rows={3} maxLength={limite(key)} value={String(val??'')} onChange={e=>change(key,e.target.value)} disabled={disabled}/>:
 key==='ncm'||key==='cest'?<input id={id} type="text" inputMode="numeric" maxLength={limite(key)} placeholder={key==='ncm'?'8 dígitos':'7 dígitos'} value={String(val??'')} onChange={e=>change(key,e.target.value.replace(/\D/g,'').slice(0,limite(key)))} disabled={disabled}/>:
 <input id={id} maxLength={limite(key)} type={campo.type||'text'} value={String(val??'')} onChange={e=>change(key,e.target.value)} required={campo.required} disabled={disabled} min={campo.type==='number'?0:undefined} step={campo.step??(campo.type==='number'?1:undefined)}/>}
 </label>;
}

type FichaGerencial={
 periodo:{inicio:string;fim:string;dias:number};
 compras:{total:number;pagina:number;limite:number;itens:{id:number;unidades:number;valor:string|number;custoUnitario:string|number;recebimento:{id:number;criadoEm:string;compra:{id:number;codigoCompra:string|number|null;fornecedorId:number;fornecedorNome:string|null}}}[]}|null;
 varejo:{linhas:number;quantidadeComercial:number;unidadesEstoqueConhecidas:number;linhasSemConversao:number;valorBrutoItens:string|number}|null;
};
function FichaGerencialProduto({produtoId,comprasAtivas,varejoAtivo}:{produtoId:string;comprasAtivas:boolean;varejoAtivo:boolean}){
 const [dados,setDados]=useState<FichaGerencial|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[rev,setRev]=useState(0);
 const [pagina,setPagina]=useState(1),[dias,setDias]=useState(30);
 useEffect(()=>{
  const controller=new AbortController();let live=true;
  setDados(null);setLoading(true);setError('');
  api.get<FichaGerencial>('/produtos/'+encodeURIComponent(produtoId)+'/ficha-gerencial',{params:{pagina,dias},signal:controller.signal})
   .then(r=>{if(live)setDados(r.data)})
   .catch(e=>{if(live)setError(mensagemErro(e))})
   .finally(()=>{if(live)setLoading(false)});
  return()=>{live=false;controller.abort()};
 },[produtoId,rev,comprasAtivas,varejoAtivo,pagina,dias]);
 const varejo=varejoAtivo?dados?.varejo:null,compras=comprasAtivas?dados?.compras:null;
 return <section className="bp-lotes-ficha" aria-label="Ficha gerencial do produto">
  <div className="bp-lotes-toolbar"><h3>Compras e desempenho</h3><button type="button" className="bp-secondary" disabled={loading} onClick={()=>{setPagina(1);setRev(v=>v+1)}}><RefreshCcw size={15}/> Atualizar ficha</button></div>
  <Notice message={error}/>
  {loading?<p className="bp-note" role="status">Carregando ficha gerencial...</p>:dados&&!error&&<>
   {varejoAtivo&&<><div className="bp-lotes-toolbar"><h3>Desempenho do varejo</h3><label className="bp-field"><span>Período do varejo</span><select value={dias} onChange={e=>setDias(Number(e.target.value))}><option value={7}>7 dias</option><option value={30}>30 dias</option><option value={90}>90 dias</option></select></label></div>{varejo?<><p className="bp-note">Últimos {dados.periodo.dias} dias · {dataBR(dados.periodo.inicio)} a {dataBR(dados.periodo.fim)}. Somente vendas concluídas.</p>
    <div className="bp-summary-grid">{[{n:'Itens de venda',v:varejo.linhas.toLocaleString('pt-BR')},{n:'Unidades de estoque conhecidas',v:varejo.unidadesEstoqueConhecidas.toLocaleString('pt-BR')},{n:'Valor bruto dos itens',v:dinheiro(varejo.valorBrutoItens)}].map(k=><div className="bp-mini" key={k.n}><div><small>{k.n}</small><strong>{k.v}</strong></div></div>)}</div>
    <p className="bp-note">Valor bruto antes do desconto global da venda; não representa receita líquida. Quantidades comerciais podem combinar embalagens diferentes.</p>
    {varejo.linhasSemConversao>0&&<p className="bp-note">{varejo.linhasSemConversao} item(ns) sem conversão histórica registrada; o total de unidades é parcial.</p>}</>:<p className="bp-note">Desempenho indisponível para este acesso.</p>}</>}
   {comprasAtivas&&<><h3>Recebimentos de compras</h3>{compras?<><p className="bp-note">{compras.total} registro(s) válido(s). Página {compras.pagina} de {Math.max(1,Math.ceil(compras.total/compras.limite))}. Estornos não incluídos.</p>
    {compras.itens.length>0?<div className="bp-table-wrap"><table aria-label="Recebimentos do produto"><thead><tr><th>Data</th><th>Fornecedor da compra</th><th>Compra</th><th>Unidades</th><th>Custo unitário</th><th>Valor</th></tr></thead><tbody>{compras.itens.map(i=><tr key={i.id}><td>{dataBR(i.recebimento.criadoEm)}</td><td>{i.recebimento.compra.fornecedorNome||'Não informado'}</td><td>{i.recebimento.compra.codigoCompra??i.recebimento.compra.id}</td><td>{i.unidades.toLocaleString('pt-BR')}</td><td>{dinheiro(i.custoUnitario)}</td><td>{dinheiro(i.valor)}</td></tr>)}</tbody></table></div>:<p className="bp-note">{compras.total?'Nenhum recebimento nesta página.':'Nenhum recebimento de compra válido encontrado.'}</p>}{(compras.total>compras.limite||pagina>1)&&<div className="bp-pagination"><span>Exibindo {compras.itens.length} registro(s)</span><div><button type="button" className="bp-secondary" aria-label="Página anterior de compras" disabled={pagina<=1} onClick={()=>setPagina(p=>p-1)}><ChevronLeft size={16}/></button><button type="button" className="bp-secondary" aria-label="Próxima página de compras" disabled={pagina>=Math.ceil(compras.total/compras.limite)} onClick={()=>setPagina(p=>p+1)}><ChevronRight size={16}/></button></div></div>}</>:<p className="bp-note">Recebimentos indisponíveis para este acesso.</p>}</>}
  </>}
 </section>;
}

type SaldoFicha={depositoId:string;produtoId:number;quantidade:number;reservada:number;avariada:number;quarentena:number;vencidos:number;disponivelVenda:number;deposito:{id:string;nome:string;codigo:string}};
type PaginaSaldosFicha={total:number;pagina:number;limite:number;itens:SaldoFicha[]};
function SaldosFichaProduto({produtoId}:{produtoId:string}){
 const [pagina,setPagina]=useState(1),[rev,setRev]=useState(0),[dados,setDados]=useState<PaginaSaldosFicha|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState('');
 useEffect(()=>{
  const controller=new AbortController();let live=true;
  setDados(null);setLoading(true);setError('');
  api.get<PaginaSaldosFicha>('/depositos/saldos',{params:{produtoId,pagina},signal:controller.signal})
   .then(r=>{if(live)setDados(r.data)})
   .catch(e=>{if(live)setError(mensagemErro(e))})
   .finally(()=>{if(live)setLoading(false)});
  return()=>{live=false;controller.abort()};
 },[produtoId,pagina,rev]);
 const totalPaginas=dados?Math.max(1,Math.ceil(dados.total/dados.limite)):1;
 return <section className="bp-lotes-ficha bp-posicao-ficha" aria-label="Estoque por depósito">
  <div className="bp-lotes-toolbar"><h3>Estoque por depósito</h3><button type="button" className="bp-secondary" onClick={()=>setRev(v=>v+1)} disabled={loading}><RefreshCcw size={15}/> Atualizar saldos</button></div>
  <Notice message={error}/>
  {loading?<p className="bp-note" role="status">Carregando saldos por depósito...</p>:dados&&!error&&<>
   {dados.itens.length>0?<div className="bp-table-wrap"><table aria-label="Saldos do produto por depósito"><thead><tr><th>Depósito</th><th>Físico</th><th>Reservado</th><th>Avariado</th><th>Quarentena</th><th>Vencidos livres</th><th>Disponível para venda</th></tr></thead><tbody>{dados.itens.map(s=><tr key={s.depositoId}><td>{s.deposito.nome}</td><td>{s.quantidade}</td><td>{s.reservada}</td><td>{s.avariada}</td><td>{s.quarentena}</td><td>{s.vencidos}</td><td><strong>{s.disponivelVenda}</strong></td></tr>)}</tbody></table></div>:<p className="bp-note">Nenhum saldo cadastrado nos depósitos autorizados.</p>}
   <p className="bp-note">Quantidades em unidade de estoque. A disponibilidade considera as restrições de saldo e validade; consulte também se o depósito permite vendas.</p>
   {dados.total>dados.limite||pagina>1?<div className="bp-pagination"><span>Página {pagina} de {totalPaginas} · {dados.total} saldos</span><div><button type="button" className="bp-secondary" aria-label="Página anterior de depósitos" disabled={pagina<=1} onClick={()=>setPagina(p=>p-1)}><ChevronLeft size={16}/></button><button type="button" className="bp-secondary" aria-label="Próxima página de depósitos" disabled={pagina>=totalPaginas} onClick={()=>setPagina(p=>p+1)}><ChevronRight size={16}/></button></div></div>:null}
  </>}
 </section>
}

export function ProdutosPage(){
 const {user,modules}=useAuth();
 const canManage=['PROPRIETARIO','ADMINISTRADOR','GERENTE'].includes(user?.cargo||'')||Boolean(user?.permissoes?.includes('PRODUTOS_GERENCIAR'));
 const gestorFicha=['PROPRIETARIO','ADMINISTRADOR','GERENTE'].includes(user?.cargo||'')&&canManage;
 const comprasFicha=hasModule(modules,'COMPRAS_FORNECEDORES');
 const varejoFicha=hasModule(modules,'CAIXA_PDV')&&hasModule(modules,'RELATORIOS_AVANCADOS');
 const fichaAtiva=gestorFicha&&(comprasFicha||varejoFicha);
 const lotesAtivos=hasModule(modules,'ESTOQUE_LOTES');
 const cascosAtivos=hasModule(modules,'VASILHAMES_RETORNAVEIS');
 const [resultado,setResultado]=useState<PaginaProdutos|null>(null),[categories,setCategories]=useState<Linha[]>([]),[unidades,setUnidades]=useState<Unidade[]>([]);
 const [rev,setRev]=useState(0),[listaErro,setListaErro]=useState(''),[refsLoading,setRefsLoading]=useState(true),[refsError,setRefsError]=useState('');
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[erro,setErro]=useState(''),[success,setSuccess]=useState('');
 const [busca,setBusca]=useState(''),[filtro,setFiltro]=useState<Filtro>('todos'),[categoria,setCategoria]=useState(''),[ordem,setOrdem]=useState('nome');
 const [page,setPage]=useState(1),[size,setSize]=useState(8);
 const [selected,setSelected]=useState<Linha|null>(null),[draft,setDraft]=useState<Valores|null>(null),[aba,setAba]=useState<Aba>('identificacao');
 const [historicoAba,setHistoricoAba]=useState<HistoricoAba>('movimentos');
 const [baseline,setBaseline]=useState('');
 const dirty=Boolean(draft&&JSON.stringify(draft)!==baseline);
 const {requestExit,confirmation}=useUnsavedChanges(dirty,busy);
 const [catalogo,setCatalogo]=useState(false);
 const [massa,setMassa]=useState<'editar'|'cadastrar'|null>(null);
 const [massaItens,setMassaItens]=useState<Linha[]|null>(null),[massaErro,setMassaErro]=useState(''),[massaRev,setMassaRev]=useState(0);
 const [target,setTarget]=useState<Linha|null>(null);
 const [history,setHistory]=useState<Linha[]>([]),[historyLoading,setHistoryLoading]=useState(false),[historyError,setHistoryError]=useState('');
 const load=useCallback(async()=>{setRev(v=>v+1);},[]);
 useEffect(()=>{
  let alive=true;setRefsLoading(true);setRefsError('');
  Promise.all([recursoApi.listar('/categorias'),canManage?unidadesApi.listar():Promise.resolve([])]).then(([c,u])=>{if(alive){setCategories(c);setUnidades(u);}}).catch(e=>{if(alive)setRefsError(mensagemErro(e));}).finally(()=>{if(alive)setRefsLoading(false);});
  return()=>{alive=false;};
 },[canManage,rev,user?.id]);
 const filtroEfetivo=(!lotesAtivos&&filtro==='validade'||!canManage&&filtro==='inativos')?'todos':filtro;
 useEffect(()=>{if(filtro!==filtroEfetivo){setFiltro(filtroEfetivo);setPage(1);}},[filtro,filtroEfetivo]);
 useEffect(()=>{
  const controller=new AbortController();let alive=true;setLoading(true);setListaErro('');setResultado(null);
  const timer=window.setTimeout(()=>{
   api.get<PaginaProdutos>(canManage?'/produtos/gestao/paginados':'/produtos/paginados',{params:{pagina:page,limite:size,q:busca.trim(),filtro:filtroEfetivo,categoria,ordem},signal:controller.signal})
    .then(r=>{if(alive)setResultado(r.data);}).catch(e=>{if(alive&&!controller.signal.aborted)setListaErro(mensagemErro(e));}).finally(()=>{if(alive)setLoading(false);});
  },180);
  return()=>{alive=false;window.clearTimeout(timer);controller.abort();};
 },[canManage,user?.id,page,size,busca,filtroEfetivo,categoria,ordem,rev]);
 useEffect(()=>{
  setMassaItens(null);setMassaErro('');
  if(massa!=='editar'||!canManage)return;
  const controller=new AbortController();let alive=true;
  api.get<Linha[]>('/produtos/gestao',{signal:controller.signal}).then(r=>{if(alive)setMassaItens(r.data);}).catch(e=>{if(alive&&!controller.signal.aborted)setMassaErro(mensagemErro(e));});
  return()=>{alive=false;controller.abort();};
 },[massa,canManage,user?.id,massaRev]);
 const total=resultado?.total??0,pages=Math.max(1,Math.ceil(total/size)),current=resultado?.pagina??1,rows=resultado?.itens??[];
 function open(p?:Linha){const initial=p?draftOf(p):{...inicial(),unidadeMedidaId:unidades.find(u=>u.ativo&&u.sigla==='UN')?.id??'',unidadeEmbalagemId:''};setSelected(p??null);setDraft(initial);setBaseline(JSON.stringify(initial));setAba('identificacao');setHistoricoAba('movimentos');setErro('');setSuccess('');setHistory([]);setHistoryError('');}
 function close(){requestExit(()=>{setDraft(null);setSelected(null);setErro('');setSuccess('');});}
 const id=selected?.id;
 useEffect(()=>{if(aba!=='historico'||historicoAba!=='movimentos'||id==null)return;let alive=true;setHistoryLoading(true);setHistoryError('');
  recursoApi.listar('/movimentacoes-estoque').then(r=>{if(alive)setHistory(r.filter(m=>String(m.produtoId)===String(id)));}).catch(e=>{if(alive)setHistoryError(mensagemErro(e));}).finally(()=>{if(alive)setHistoryLoading(false);});return()=>{alive=false;};
 },[aba,historicoAba,id]);
 useEffect(()=>{if(historicoAba==='gerencial'&&!fichaAtiva||historicoAba==='precos'&&!canManage)setHistoricoAba('movimentos');},[historicoAba,fichaAtiva,canManage]);
 const editable=canManage&&(!selected||Boolean(selected.ativo));
 const change=(key:string,v:string|boolean)=>setDraft(d=>d?{...d,[key]:v}:d);
 async function save(e:React.FormEvent){e.preventDefault();if(!draft||!editable||busy)return;
  if(!String(draft.nome??'').trim()){setAba('identificacao');setErro('Informe o nome do produto.');return;}
  if(draft.precoVendaVarejo===''||draft.precoVendaVarejo==null){setAba('comercial');setErro('Informe o preço de varejo.');return;}
  for(const c of campos){if(c.type!=='number'||draft[c.key]===''||draft[c.key]==null)continue;const n=Number(draft[c.key]);if(!Number.isFinite(n)||n<0||(!c.step&&!Number.isInteger(n))){setAba(['precoCusto','precoVendaVarejo','precoVendaAtacado','qtdAtacadoMinima'].includes(c.key)?'comercial':['estoqueAtual','estoqueMinimo'].includes(c.key)?'estoque':'identificacao');setErro('Verifique o valor de '+c.label+'.');return;}}
  for(const key of ['ncm','cest'] as const){const v=String(draft[key]??'').trim();if(v&&!(key==='ncm'?/^\d{8}$/:/^\d{7}$/).test(v)){setAba('identificacao');setErro(key.toUpperCase()+' deve conter '+limite(key)+' dígitos.');return;}}
  const base=unidades.find(u=>u.id===draft.unidadeMedidaId),qtd=Number(draft.fardoQuantidade||1),emb=unidades.find(u=>u.id===draft.unidadeEmbalagemId);
  if(!selected&&(!base||!base.ativo)||selected&&String(draft.unidadeMedidaId??'')!==String(selected.unidadeMedidaId??'')&&(!base||!base.ativo)){setAba('identificacao');setErro('Selecione uma unidade de estoque ativa.');return;}
  if(!Number.isInteger(qtd)||qtd<1){setAba('comercial');setErro('Quantidade por embalagem deve ser inteira e positiva.');return;}
  if(qtd>1&&(!emb||!emb.ativo)&&(!selected||!selected.unidadeEmbalagemId||String(draft.unidadeEmbalagemId??'')!==String(selected.unidadeEmbalagemId))){setAba('comercial');setErro('Selecione uma unidade de embalagem ativa.');return;}
  setBusy(true);setErro('');setSuccess('');
  try{
   const dados=montarDados(campos,draft,Boolean(selected));
   delete dados.unidadeMedida;
   if(base&&(!selected||String(selected.unidadeMedidaId??'')!==base.id))dados.unidadeMedidaId=base.id;
   dados.fardoQuantidade=qtd;
   if(qtd===1)dados.unidadeEmbalagemId=null;else if(emb&&(!selected||String(selected.unidadeEmbalagemId??'')!==emb.id))dados.unidadeEmbalagemId=emb.id;
   // Optional metadata can be cleared explicitly when editing.
   for(const key of Object.keys(metadados)){const value=String(draft[key]??'').trim();if(value)dados[key]=value;else if(selected)dados[key]=null;}
   if(!cascosAtivos)delete dados.retornavel;
   const saved=selected?await recursoApi.editar('/produtos',String(selected.id),dados):await recursoApi.criar('/produtos',dados);
   await load();const merged={...selected,...saved};const next=draftOf(merged);setSelected(merged);setDraft(next);setBaseline(JSON.stringify(next));setSuccess('Produto salvo com sucesso.');
  }catch(e){setErro(mensagemErro(e));}finally{setBusy(false);}
 }
 async function toggle(){if(!target||busy)return;setBusy(true);setErro('');try{
  await api.patch('/produtos/'+encodeURIComponent(String(target.id))+'/situacao',{ativo:!target.ativo});
  setSuccess(target.ativo?'Produto desativado.':'Produto reativado.');
  if(selected?.id===target.id)setSelected({...selected,ativo:!target.ativo});
  setTarget(null);await load();
 }catch(e){setErro(mensagemErro(e));}finally{setBusy(false);}}
 const fields=(keys:string[])=>keys.map(key=>campos.find(c=>c.key===key)).filter((c):c is Campo=>Boolean(c)).filter(c=>c.key!=='retornavel'||cascosAtivos).map(c=><ProductField key={c.key} campo={c} draft={draft!} categories={categories} change={change} disabled={!editable||busy||Boolean(selected&&c.key==='estoqueAtual')}/>);
 const summary=[{n:'Total de produtos',v:resultado?.resumo.total},{n:'Produtos ativos',v:resultado?.resumo.ativos},{n:'Estoque baixo',v:resultado?.resumo.estoqueBaixo},...(lotesAtivos?[{n:'Próx. do vencimento',v:resultado?.resumo.proximosVencimento}]:[])];
 return <div className="bp-page">
 <Notice message={erro} onClose={()=>setErro('')}/><Notice message={success} success onClose={()=>setSuccess('')}/>
 {draft?<form className="bp-ficha" onSubmit={save}>
  <button type="button" className="bp-back" onClick={close} disabled={busy}><ArrowLeft size={16}/> Produtos / Ficha do produto</button>
  <header className="bp-title"><span className="bp-title-icon"><Package size={25}/></span><div><h1>{selected?'Ficha do Produto':'Novo produto'}</h1><p>Cadastre e gerencie todas as informações do produto.</p></div></header>
  <section className="bp-panel bp-ident-header">
   <div className="bp-photo">{selected?.ativo?<ProdutoFoto key={String(selected.id)} produtoId={String(selected.id)} editable={editable}/>:<div className="bp-placeholder"><Package size={42}/><small>{selected?'Produto inativo':'Salve para adicionar foto'}</small></div>}</div>
   <div className="bp-ident-fields">
    <label className="bp-field"><span>Código interno</span><input readOnly value={selected?String(selected.id):'Gerado automaticamente'}/></label>
    {fields(['codigoBarras'])}
    <label className="bp-field"><span>Situação</span><div className="bp-status-field"><span className={selected&&!selected.ativo?'bp-inactive':'bp-active'}>● {selected&&!selected.ativo?'Inativo':'Ativo'}</span>{canManage&&selected&&<button type="button" onClick={()=>setTarget(selected)} disabled={busy}>{selected.ativo?'Desativar':'Reativar'}</button>}</div></label>
    {fields(['nome','categoriaId'])}<label className="bp-field"><span>Unidade de estoque</span>{!editable?<input readOnly value={String(draft.unidadeMedida??'UN')}/>:<select disabled={busy} value={String(draft.unidadeMedidaId??'')} onChange={e=>{const u=unidades.find(x=>x.id===e.target.value);if(u)setDraft(d=>d?{...d,unidadeMedidaId:u.id,unidadeMedida:u.sigla}:d);}}><option value="">{selected?'Anterior: '+String(selected.unidadeMedida??'UN'):'Selecione...'}</option>{unidades.filter(u=>u.ativo||u.id===selected?.unidadeMedidaId).map(u=><option key={u.id} value={u.id} disabled={!u.ativo}>{u.sigla} — {u.descricao}{u.ativo?'':' (inativa)'}</option>)}</select>}</label>
   </div>
  </section>
  <nav className="bp-tabs" aria-label="Seções da ficha">{([{key:'identificacao',label:'Geral',Icon:Package},{key:'estoque',label:'Estoque e lotes',Icon:Grid2X2},{key:'comercial',label:'Preços e embalagens',Icon:ShoppingCart},{key:'historico',label:'Histórico',Icon:Clock}] as const).filter(t=>t.key!=='historico'||selected).map(t=><button key={t.key} type="button" aria-pressed={aba===t.key} onClick={()=>setAba(t.key)}><t.Icon size={17}/>{t.label}</button>)}</nav>
  <div className={"bp-ficha-body "+(aba==='identificacao'?'bp-ficha-geral':'bp-ficha-estoque')}>
   <section className="bp-panel bp-detail">
    <h2>{aba==='identificacao'?'Informações gerais':aba==='comercial'?'Preços e condições comerciais':aba==='estoque'?'Estoque e lotes':'Histórico do produto'}</h2>
    {aba==='identificacao'&&<><div className="bp-fields">{fields(['marca','fabricante','grupo','ml','retornavel'])}</div><details className="bp-ficha-extra"><summary>Informações complementares</summary><div className="bp-fields">{fields(['subgrupo','descricaoComplementar','ncm','cest'])}</div><p className="bp-note">Campos fiscais opcionais. Confira a classificação com a documentação do produto ou seu contador.</p></details></>}

    {aba==='comercial'&&<><div className="bp-fields">{fields(['precoCusto','precoVendaVarejo','precoVendaAtacado','qtdAtacadoMinima'])}<label className="bp-field"><span>Acréscimo sobre custo (%)</span><input type="number" step=".01" min="-100" disabled={!editable||busy||num(draft.precoCusto)<=0} value={num(draft.precoCusto)>0?((num(draft.precoVendaVarejo)/num(draft.precoCusto)-1)*100).toFixed(2):''} onChange={e=>{const n=Number(e.target.value);if(Number.isFinite(n))change('precoVendaVarejo',String(Math.max(0,Math.round(num(draft.precoCusto)*(1+n/100)*100)/100)));}}/></label></div><h2>Unidades e embalagens</h2><div className="bp-fields"><label className="bp-field"><span>Quantidade por embalagem</span><input type="number" min={1} step={1} disabled={!editable||busy} value={String(draft.fardoQuantidade??1)} onChange={e=>change('fardoQuantidade',e.target.value)}/></label>{num(draft.fardoQuantidade)>1&&<label className="bp-field"><span>Unidade de embalagem</span>{!editable?<input readOnly value={String(selected?.unidadeEmbalagemSigla??'FD')}/>:<select disabled={busy} value={String(draft.unidadeEmbalagemId??'')} onChange={e=>change('unidadeEmbalagemId',e.target.value)}><option value="">Selecione...</option>{unidades.filter(u=>u.tipo==='EMBALAGEM'&&(u.ativo||u.id===selected?.unidadeEmbalagemId)).map(u=><option key={u.id} value={u.id} disabled={!u.ativo}>{u.sigla} — {u.descricao}{u.ativo?'':' (inativa)'}</option>)}</select>}</label>}</div></>}
    {aba==='estoque'&&<><div className="bp-fields">{fields(['estoqueAtual','estoqueMinimo'])}</div>{selected&&<p className="bp-note">Para alterar o saldo, use a tela de gestão de estoque.</p>}{selected&&hasModule(modules,'MULTI_DEPOSITOS')&&<SaldosFichaProduto key={String(user?.id)+'-'+String(selected.id)} produtoId={String(selected.id)}/>}{lotesAtivos&&(selected?<LotesFichaProduto key={String(selected.id)} produtoId={String(selected.id)} unidade={String(selected.unidadeMedida??'UN')} multiDepositos={hasModule(modules,'MULTI_DEPOSITOS')}/>:<p className="bp-note">Salve o produto para consultar seus lotes.</p>)}{selected&&<button type="button" className="bp-secondary bp-ficha-link" onClick={()=>{setHistoricoAba('movimentos');setAba('historico')}}>Ver movimentações</button>}</>}
    {aba==='comercial'&&canManage&&selected&&<EmbalagensProduto key={String(selected.id)} produtoId={String(selected.id)} estoque={num(selected.estoqueAtual)} custo={num(selected.precoCusto)} editable={editable&&!busy}/>}
    {aba==='historico'&&<div className="bp-ficha-subtabs" aria-label="Tipos de histórico">{([{key:'movimentos',label:'Movimentações'},{key:'precos',label:'Alterações de preços'},{key:'gerencial',label:'Compras e desempenho'}] as const).filter(t=>t.key==='movimentos'||(t.key==='precos'?canManage&&selected:fichaAtiva&&selected)).map(t=><button type="button" key={t.key} className="bp-secondary" aria-pressed={historicoAba===t.key} onClick={()=>setHistoricoAba(t.key)}>{t.label}</button>)}</div>}
    {aba==='historico'&&historicoAba==='precos'&&canManage&&selected&&<HistoricoPrecosProduto key={String(selected.id)+'-'+String(selected.atualizadoEm??'')} produtoId={String(selected.id)}/>}
    {aba==='historico'&&historicoAba==='gerencial'&&fichaAtiva&&selected&&<FichaGerencialProduto key={String(user?.id)+'-'+String(selected.id)} produtoId={String(selected.id)} comprasAtivas={comprasFicha} varejoAtivo={varejoFicha}/>}
    {aba==='historico'&&historicoAba==='movimentos'&&<div className="bp-lotes"><Notice message={historyError}/>{historyLoading?<p className="bp-note">Carregando histórico...</p>:<><div className="bp-table-wrap"><table><thead><tr><th>Data</th><th>Movimento</th><th>Qtd.</th><th>Motivo</th></tr></thead><tbody>{history.map(m=><tr key={String(m.id)}><td>{dataBR(m.criadoEm)}</td><td>{show(m.tipo).replaceAll('_',' ')}</td><td>{show(m.quantidade)}</td><td>{show(m.motivo)}</td></tr>)}</tbody></table></div>{!history.length&&!historyError&&<p className="bp-note">Nenhuma movimentação manual registrada.</p>}</>}</div>}
   </section>
   {aba==='identificacao'&&<section className="bp-panel bp-detail"><h2>Preços e estoque</h2><dl className="bp-ficha-resumo">{[...(canManage?[{n:'Custo atual',v:dinheiro(draft.precoCusto)}]:[]),{n:'Venda varejo',v:dinheiro(draft.precoVendaVarejo)},{n:'Venda atacado',v:draft.precoVendaAtacado===''?'—':dinheiro(draft.precoVendaAtacado)},...(canManage?[{n:'Margem varejo',v:percent(margem(draft))}]:[]),{n:'Estoque físico total',v:show(draft.estoqueAtual)+' '+String(draft.unidadeMedida??'UN')},{n:'Estoque mínimo',v:show(draft.estoqueMinimo)+' '+String(draft.unidadeMedida??'UN')}].map(k=><div key={k.n}><dt>{k.n}</dt><dd>{k.v}</dd></div>)}</dl><div className="bp-ficha-subtabs"><button type="button" className="bp-secondary" onClick={()=>setAba('comercial')}>Consultar preços</button><button type="button" className="bp-secondary" onClick={()=>setAba('estoque')}>Consultar estoque</button></div></section>}
   {aba==='identificacao'&&selected&&lotesAtivos&&<section className="bp-panel bp-detail bp-ficha-lotes-geral"><LotesFichaProduto key={String(selected.id)} produtoId={String(selected.id)} unidade={String(selected.unidadeMedida??'UN')} multiDepositos={hasModule(modules,'MULTI_DEPOSITOS')}/></section>}
  </div>
  <footer className="bp-ficha-footer"><span className="bf-dirty-label" role="status">{dirty?'Alterações não salvas':''}</span><button type="button" className="bp-secondary" onClick={close} disabled={busy}><X size={17}/>{editable?'Cancelar':'Voltar'}</button>{editable&&<button type="submit" className="bp-primary" disabled={busy}><Save size={18}/>{busy?'Salvando...':'Salvar produto'}</button>}</footer>
 </form>:<>
  <header className="bp-title"><span className="bp-title-icon"><Package size={26}/></span><div><h1>Produtos</h1><p>Cadastre, gerencie seus produtos, preços, estoque e lotes.</p></div><button type="button" className="bp-secondary bp-refresh" disabled={loading} onClick={()=>void load()} aria-label="Atualizar produtos"><RefreshCcw size={17}/></button></header>
  <section className="bp-compact-list-summary" aria-label="Resumo dos produtos">{summary.map(k=><div key={k.n}><span>{k.n}</span><strong>{loading||k.v==null?'—':k.v.toLocaleString('pt-BR')}</strong></div>)}</section>
  <Notice message={listaErro||refsError}/>
  <div className="bp-toolbar"><label className="bp-search"><Search size={19}/><input placeholder="Buscar nome, código, marca, grupo ou NCM..." aria-label="Buscar produtos" maxLength={160} value={busca} onChange={e=>{setBusca(e.target.value);setPage(1);}}/></label><div className="bp-filters">{([{key:'todos',label:'Todos',Icon:Grid2X2},{key:'ativos',label:'Ativos',Icon:Check},...(canManage?[{key:'inativos',label:'Inativos',Icon:X} as const]:[]),{key:'baixo',label:'Estoque baixo',Icon:AlertTriangle},...(lotesAtivos?[{key:'validade',label:'Próx. vencimento',Icon:CalendarClock} as const]:[])] as const).map(f=><button key={f.key} type="button" className="bp-secondary" aria-pressed={filtro===f.key} onClick={()=>{setFiltro(f.key);setPage(1);}}><f.Icon size={15}/>{f.label}</button>)}</div>{canManage&&<><button type="button" className="bp-secondary" onClick={()=>setCatalogo(true)}>Buscar no catálogo Bebfy</button><button type="button" className="bp-secondary" onClick={()=>setMassa('editar')}>Editar em massa</button><button type="button" className="bp-secondary" onClick={()=>setMassa('cadastrar')}>Cadastrar em massa</button><button type="button" className="bp-primary" disabled={refsLoading||Boolean(refsError)} onClick={()=>open()}><Plus size={19}/> Novo produto</button></>}</div>
  <div className="bp-selects"><label className="bp-field"><span>Categoria</span><select value={categoria} onChange={e=>{setCategoria(e.target.value);setPage(1);}}><option value="">Todas as categorias</option>{categories.map(c=><option key={String(c.id)} value={String(c.id)}>{show(c.nome)}</option>)}</select></label><label className="bp-field"><span>Ordenar por</span><select value={ordem} onChange={e=>{setOrdem(e.target.value);setPage(1);}}><option value="nome">Nome (A – Z)</option><option value="recentes">Mais recentes</option><option value="estoque">Menor estoque</option></select></label></div>
  <section className="bp-panel bp-list"><div className="bp-table-wrap"><table><thead><tr>{['Produto','Cód. interno','Cód. barras','Categoria','Custo (R$)','Varejo (R$)','Atacado (R$)','Margem','Estoque','Est. mín.','Status','Ações'].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map(p=><tr key={String(p.id)}><td><button className="bp-product-link" onClick={()=>open(p)}>{p.ativo&&(!canManage||p.foto)?<ProdutoFoto produtoId={String(p.id)} editable={false}/>:<span className="bp-thumb"><Package size={22}/></span>}<span><strong title={show(p.nome)}>{show(p.nome)}</strong><small>{p.marca?show(p.marca)+' · ':''}{show(p.unidadeMedida)}{p.ml?' · '+show(p.ml)+' ml':''}</small></span></button></td><td>{show(p.id)}</td><td>{show(p.codigoBarras)}</td><td><span className="bp-category">{show(valor(p,'categoria.nome'))}</span></td><td>{dinheiro(p.precoCusto)}</td><td>{dinheiro(p.precoVendaVarejo)}</td><td>{p.precoVendaAtacado==null?'—':dinheiro(p.precoVendaAtacado)}</td><td><span className="bp-margin">{percent(margem(p))}</span></td><td>{show(p.estoqueAtual)}</td><td>{show(p.estoqueMinimo)}</td><td><span className={'bp-pill '+(!p.ativo?'inactive':baixo(p)?'warning':'active')}>● {!p.ativo?'Inativo':baixo(p)?'Estoque baixo':'Ativo'}</span></td><td><div className="bp-row-actions"><button type="button" onClick={()=>open(p)} aria-label={'Abrir '+show(p.nome)}>{canManage&&p.ativo?<Pencil size={16}/>:<Eye size={16}/>}</button>{canManage&&<button type="button" className={p.ativo?'danger':'reactivate'} onClick={()=>setTarget(p)} aria-label={(p.ativo?'Desativar ':'Reativar ')+show(p.nome)}>{p.ativo?<Trash2 size={16}/>:<Check size={16}/>}</button>}</div></td></tr>)}</tbody></table></div>{loading?<p className="bp-empty" role="status">Carregando produtos...</p>:!listaErro&&!rows.length&&<p className="bp-empty">Nenhum produto encontrado.</p>}</section>
  <footer className="bp-pagination"><span>{loading?'Carregando página...':listaErro?'Consulta indisponível':('Exibindo '+(total?(current-1)*size+1:0)+' a '+Math.min(current*size,total)+' de '+total+' produtos')}</span><div><label>Itens por página <select value={size} onChange={e=>{setSize(Number(e.target.value));setPage(1);}}>{[8,16,24].map(n=><option key={n}>{n}</option>)}</select></label><button type="button" className="bp-secondary" disabled={loading||current<=1} onClick={()=>setPage(current-1)} aria-label="Página anterior"><ChevronLeft size={17}/></button>{Array.from({length:Math.min(5,pages)},(_,i)=>Math.max(1,Math.min(current-2,pages-4))+i).map(n=><button type="button" key={n} aria-current={n===current?'page':undefined} className="bp-secondary" disabled={loading} onClick={()=>setPage(n)}>{n}</button>)}<button type="button" className="bp-secondary" disabled={loading||current>=pages} onClick={()=>setPage(current+1)} aria-label="Próxima página"><ChevronRight size={17}/></button></div></footer>
 </>}
 {catalogo&&canManage&&<Modal title="Buscar no catálogo Bebfy" wide onClose={()=>setCatalogo(false)}><CatalogoBebfy onImported={()=>void load()}/></Modal>}
 {massa&&canManage&&(massa==='cadastrar'||massaItens!==null?<ProdutosMassa produtos={massaItens??[]} modoInicial={massa} onClose={()=>setMassa(null)} onSaved={m=>{setSuccess(m);void load()}}/>:<Modal title="Edição em massa" onClose={()=>setMassa(null)}><Notice message={massaErro}/>{massaErro?<button type="button" className="bp-secondary" onClick={()=>setMassaRev(v=>v+1)}>Tentar novamente</button>:<p role="status">Carregando produtos para edição em massa...</p>}</Modal>)}
 {target&&<Modal busy={busy} title={target.ativo?'Desativar produto':'Reativar produto'} onClose={()=>{if(!busy)setTarget(null);}}><p>{target.ativo?'O produto deixará de aparecer no PDV. O histórico será preservado.':'O produto voltará a ficar disponível para operação.'}</p><p className="my-4 font-bold">{show(target.nome)}</p><Notice message={erro}/><div className="flex justify-end gap-2"><button type="button" className="bp-secondary" disabled={busy} onClick={()=>setTarget(null)}>Cancelar</button><button type="button" className="bp-primary" disabled={busy} onClick={()=>void toggle()}>Confirmar</button></div></Modal>}
 {confirmation}
 </div>;
}
