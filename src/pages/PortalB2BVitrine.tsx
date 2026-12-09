import {useEffect,useRef,useState} from 'react';
import {Search,RefreshCw,ChevronLeft,ChevronRight,Image,Package,Star} from 'lucide-react';
import {Modal,Notice,mensagemErro} from '../components/ui';
import {vitrineApi} from '../services/portal-b2b-admin';
import type {ProdutoVitrine} from '../services/portal-b2b-admin';
import type {Pagina} from '../services/comercial';

function elegivel(p:ProdutoVitrine){return p.ativo&&typeof p.ncm==='string'&&/^\d{8}$/.test(p.ncm)&&!p.ncm.startsWith('24')}
function situacao(p:ProdutoVitrine){return p.publicacaoEfetiva?'Publicado':p.portalPublicado?'Revisão necessária':'Oculto'}
export function PortalB2BVitrine(){
 const [pagina,setPagina]=useState(1),[busca,setBusca]=useState(''),[q,setQ]=useState(''),[refresh,setRefresh]=useState(0);
 const [dados,setDados]=useState<Pagina<ProdutoVitrine>>(),[loading,setLoading]=useState(true),[erro,setErro]=useState(''),[ok,setOk]=useState('');
 const [produto,setProduto]=useState<ProdutoVitrine>(),[publicado,setPublicado]=useState(false),[destaque,setDestaque]=useState(false),[descricao,setDescricao]=useState(''),[confirmado,setConfirmado]=useState(false),[busy,setBusy]=useState(false),[modalErro,setModalErro]=useState('');
 const live=useRef(false),lock=useRef(false);
 useEffect(()=>{live.current=true;return()=>{live.current=false}},[]);
 useEffect(()=>{
  const ac=new AbortController();setLoading(true);setDados(undefined);setErro('');
  vitrineApi.listar(pagina,q,ac.signal).then(r=>{if(ac.signal.aborted)return;if(pagina>1&&r.itens.length===0){setPagina(Math.max(1,Math.ceil(r.total/r.limite)));return}setDados(r)}).catch(e=>{if(!ac.signal.aborted)setErro(mensagemErro(e))}).finally(()=>{if(!ac.signal.aborted)setLoading(false)});
  return()=>ac.abort();
 },[pagina,q,refresh]);
 function abrir(p:ProdutoVitrine){setProduto(p);setPublicado(p.portalPublicado&&elegivel(p));setDestaque(p.portalDestaque&&p.portalPublicado&&elegivel(p));setDescricao(p.portalDescricao??'');setConfirmado(false);setModalErro('');setOk('')}
 async function salvar(){
  if(!produto||lock.current||publicado&&(!elegivel(produto)||!confirmado))return;
  lock.current=true;setBusy(true);setModalErro('');
  try{await vitrineApi.salvar(produto.id,{revisao:produto.portalRevisao,publicado,destaque:publicado&&destaque,descricao:descricao.trim()||null,revisaoComercialConfirmada:confirmado});if(live.current){setProduto(undefined);setOk('Configuração da vitrine registrada.');setRefresh(r=>r+1)}}
  catch(e){if(live.current)setModalErro(mensagemErro(e))}
  finally{lock.current=false;if(live.current)setBusy(false)}
 }
 return <><Notice message={erro} onClose={()=>setErro('')}/><Notice message={ok} success onClose={()=>setOk('')}/>
 <section className="fd-panel pb-panel"><div className="pb-heading"><div><h2>Vitrine digital</h2><p>Escolha os produtos que aparecem na loja, sem alterar o PDV ou o estoque.</p></div><button type="button" className="fd-secondary" disabled={loading||busy} onClick={()=>setRefresh(r=>r+1)}><RefreshCw size={15}/> Atualizar</button></div>
 <form className="pb-filters fd-form" onSubmit={e=>{e.preventDefault();setPagina(1);setQ(busca.trim())}}><label>Pesquisar produto<div className="fd-search"><Search size={16}/><input aria-label="Pesquisar produto da vitrine" value={busca} onChange={e=>setBusca(e.target.value)} maxLength={160} placeholder="Nome, marca ou código de barras"/></div></label><button className="fd-secondary">Pesquisar</button></form>
 {loading?<p className="pb-empty" role="status">Consultando produtos...</p>:dados?<><div className="pb-scroll"><table className="pb-table"><thead><tr>{['Produto','Categoria','NCM','Vitrine','Destaque','Ação'].map(t=><th key={t} scope="col">{t}</th>)}</tr></thead><tbody>{dados.itens.map(p=><tr key={p.id}><td><div className="pb-product"><span className="pb-thumb" title={p.foto?'Foto cadastrada':'Sem foto'}>{p.foto?<Image size={19}/>:<Package size={19}/>}</span><div><strong>{p.nome}</strong><small>{p.marca??'Sem marca'} · {p.ativo?'Ativo no ERP':'Inativo no ERP'}</small></div></div></td><td>{p.categoria?.nome??'Sem categoria'}</td><td>{p.ncm??'Não informado'}</td><td><span className={'pb-state '+(p.publicacaoEfetiva?'pb-ativo':p.portalPublicado?'pb-pendente':'')}>{situacao(p)}</span></td><td>{p.portalDestaque&&p.publicacaoEfetiva?<span className="pb-star"><Star size={14}/> Destaque</span>:'—'}</td><td><button type="button" className="fd-secondary" disabled={busy} onClick={()=>abrir(p)}>Configurar</button></td></tr>)}</tbody></table></div>{!dados.itens.length&&<p className="pb-empty">Nenhum produto encontrado.</p>}<div className="pb-pagination"><span>{dados.total} produtos · Página {pagina} de {Math.max(1,Math.ceil(dados.total/dados.limite))}</span><button type="button" className="fd-secondary" aria-label="Página anterior da vitrine" disabled={pagina<=1} onClick={()=>setPagina(p=>p-1)}><ChevronLeft size={16}/></button><button type="button" className="fd-secondary" aria-label="Próxima página da vitrine" disabled={pagina*dados.limite>=dados.total} onClick={()=>setPagina(p=>p+1)}><ChevronRight size={16}/></button></div></>:null}</section>
 {produto&&<Modal title="Configurar produto na vitrine" busy={busy} onClose={()=>setProduto(undefined)}><div className="pb-dialog fd-form"><strong>{produto.nome}</strong><p>NCM: {produto.ncm??'Não informado'} · {produto.foto?'Foto cadastrada':'Sem foto cadastrada'}</p><Notice message={modalErro} onClose={()=>setModalErro('')}/>{!elegivel(produto)&&<Notice message="Publicação indisponível: confira a situação e a classificação fiscal do produto."/>}<label className="pb-check"><input type="checkbox" checked={publicado} disabled={busy||!elegivel(produto)} onChange={e=>{setPublicado(e.target.checked);setConfirmado(false);if(!e.target.checked)setDestaque(false)}}/> Publicar na loja virtual</label><label className="pb-check"><input type="checkbox" checked={destaque} disabled={busy||!publicado} onChange={e=>setDestaque(e.target.checked)}/> Exibir em destaque</label><label>Descrição da loja<textarea rows={4} maxLength={1000} value={descricao} disabled={busy} onChange={e=>setDescricao(e.target.value)}/><small>{descricao.length}/1000</small></label>{publicado&&<label className="pb-check"><input type="checkbox" checked={confirmado} disabled={busy} onChange={e=>setConfirmado(e.target.checked)}/> Confirmo que revisei a classificação e a elegibilidade comercial deste produto para venda no portal.</label>}<p>A publicação não garante preço, disponibilidade ou autorização legal de comercialização. O estoque e o status do PDV não serão modificados.</p><div className="pb-actions pb-confirm"><button type="button" className="fd-secondary" disabled={busy} onClick={()=>setProduto(undefined)}>Voltar</button><button type="button" className="fd-primary" disabled={busy||publicado&&(!confirmado||!elegivel(produto))} onClick={()=>void salvar()}>{busy?'Salvando...':'Salvar configuração'}</button></div></div></Modal>}
 </>;
}
