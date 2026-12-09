import {useEffect,useMemo,useRef,useState} from 'react';
import type {CSSProperties,ReactNode} from 'react';
import {useParams} from 'react-router-dom';
import axios from 'axios';
import {Store,Home,LayoutGrid,ShoppingCart,ClipboardList,UserRound,Search,Package,LogOut,ChevronLeft,ChevronRight} from 'lucide-react';
import {portalLoja} from '../services/portal-b2b-loja';
import type {SessaoLoja,ProdutoLoja,CatalogoLoja,CategoriaLoja,VisualLoja,CarrinhoLoja,PedidoLoja,DetalheLoja,ContaLoja,EnderecosLoja,FinanceiroLoja} from '../services/portal-b2b-loja';
import type {Pagina} from '../services/comercial';
import {validSlug} from '../services/tenantUrls';
import {imagemMarcaSrc,logoSrc,textoContraste,contraste} from '../services/identidade-visual';
import {dinheiro} from '../components/ui';
import './portal-b2b-loja.css';
type Client=ReturnType<typeof portalLoja>;
type Aba='inicio'|'catalogo'|'carrinho'|'pedidos'|'conta';
const hex=(v:string|null|undefined)=>v&&/^#[0-9A-Fa-f]{6}$/.test(v)?v:'#32DCA0';
const erro=(e:unknown)=>axios.isAxiosError(e)?e.response?.status===403?'Loja ou consulta indisponível para este acesso.':e.response?.status===401?'Sessão ou credenciais inválidas.':e.response?.status===429?'Muitas tentativas. Tente novamente mais tarde.':'Não foi possível consultar a loja. Tente novamente.':'Não foi possível concluir a consulta.';
function Aviso({texto}:{texto:string}){return texto?<p className="pl-alert" role="alert">{texto}</p>:null}
function useConsulta<T>(fn:(signal:AbortSignal)=>Promise<T>,deps:readonly unknown[],expirou:()=>void){
 const [data,setData]=useState<T>(),[loading,setLoading]=useState(true),[error,setError]=useState(''),[refresh,setRefresh]=useState(0);
 useEffect(()=>{const ac=new AbortController();setData(undefined);setLoading(true);setError('');fn(ac.signal).then(r=>{if(!ac.signal.aborted)setData(r)}).catch(e=>{if(ac.signal.aborted)return;if(axios.isAxiosError(e)&&e.response?.status===401)expirou();else setError(erro(e))}).finally(()=>{if(!ac.signal.aborted)setLoading(false)});return()=>ac.abort()},[...deps,refresh]);
 return {data,loading,error,reload:()=>setRefresh(r=>r+1)};
}
function Resultado({loading,error,reload,children}:{loading:boolean;error:string;reload:()=>void;children:ReactNode}){
 return loading?<p role="status" className="pl-empty">Consultando...</p>:error?<div><Aviso texto={error}/><button className="pl-secondary" onClick={reload}>Tentar novamente</button></div>:<>{children}</>;
}
function Foto({p,client}:{p:ProdutoLoja;client:Client}){
 const [src,setSrc]=useState('');
 useEffect(()=>{if(!p.temFoto)return;let url='',ac=new AbortController();client.foto(p.id,ac.signal).then(b=>{if(ac.signal.aborted||b.type!=='image/jpeg')return;url=URL.createObjectURL(b);setSrc(url)}).catch(()=>{});return()=>{ac.abort();if(url)URL.revokeObjectURL(url);setSrc('')}},[p.id,p.temFoto,client]);
 return <div className="pl-photo">{src?<img src={src} alt={p.nome}/>:<Package size={36}/>}</div>;
}
const situacoes:Record<string,string>={DISPONIVEL:'Disponível',INDISPONIVEL:'Indisponível',SOB_CONSULTA:'Sob consulta',RASCUNHO:'Aguardando aprovação',RESERVADO:'Aprovado / reservado',CANCELADO:'Cancelado',EXPIRADO:'Expirado',EXPEDIDO:'Expedido',AGUARDANDO:'Aguardando operação',SEPARANDO:'Em separação',SEPARADO:'Separado',CONFERINDO:'Em conferência',CONFERIDO:'Conferido'};
function Paginacao({pagina,limite,total,set}:{pagina:number;limite:number;total:number;set:(n:number)=>void}){return <div className="pl-pages"><button className="pl-secondary" aria-label="Página anterior" disabled={pagina<=1} onClick={()=>set(pagina-1)}><ChevronLeft size={17}/></button><span>Página {pagina} de {Math.max(1,Math.ceil(total/limite))}</span><button className="pl-secondary" aria-label="Próxima página" disabled={pagina*limite>=total} onClick={()=>set(pagina+1)}><ChevronRight size={17}/></button></div>}
function Catalogo({client,expirou}:{client:Client;expirou:()=>void}){
 const [pagina,setPagina]=useState(1),[busca,setBusca]=useState(''),[q,setQ]=useState(''),[cat,setCat]=useState(''),[cp,setCp]=useState(1);
 const cats=useConsulta<Pagina<CategoriaLoja>>(s=>client.categorias(cp,s),[client,cp],expirou);
 const dados=useConsulta<CatalogoLoja>(s=>client.catalogo(pagina,q,cat,s),[client,pagina,q,cat],expirou);
 return <><h2>Catálogo</h2><form className="pl-search" onSubmit={e=>{e.preventDefault();setPagina(1);setQ(busca.trim())}}><Search size={18}/><input aria-label="Buscar produtos" value={busca} maxLength={160} onChange={e=>setBusca(e.target.value)} placeholder="O que você procura?"/><button className="pl-secondary">Buscar</button></form><Resultado {...cats}><div className="pl-categories"><button className="pl-secondary" aria-pressed={!cat} onClick={()=>{setCat('');setPagina(1)}}>Todos</button>{cats.data?.itens.map(c=><button key={c.id} className="pl-secondary" aria-pressed={cat===c.id} onClick={()=>{setCat(c.id);setPagina(1)}}>{c.nome}</button>)}{cats.data&&cats.data.total>cats.data.limite&&<Paginacao pagina={cp} limite={cats.data.limite} total={cats.data.total} set={setCp}/>}</div></Resultado><Resultado {...dados}>{dados.data&&<><p className="pl-muted">{dados.data.total} produtos · Pedido mínimo {dinheiro(dados.data.pedidoMinimo)}. {dados.data.aviso}</p><div className="pl-grid">{dados.data.itens.map(p=><article key={p.id} className="pl-product"><Foto p={p} client={client}/><h3>{p.nome}</h3><p>{p.portalDescricao??p.marca??p.unidadeMedida}</p><small>{situacoes[p.disponibilidade]}</small>{p.faixas.map(f=><div className="pl-price" key={f.minimoUnidades}><span>A partir de {f.minimoUnidades} un.</span><b>{dinheiro(f.precoUnitario)}/un.</b></div>)}{p.embalagens.length>0&&<details><summary>Embalagens</summary>{p.embalagens.map(b=><p key={b.id}>{b.nome} · {b.fatorConversao} un. · {situacoes[b.disponibilidade]}</p>)}</details>}</article>)}</div>{!dados.data.itens.length&&<p className="pl-empty">Nenhum produto disponível nesta consulta.</p>}<Paginacao pagina={pagina} limite={dados.data.limite} total={dados.data.total} set={setPagina}/></>}</Resultado></>
}
function Carrinho({client,expirou}:{client:Client;expirou:()=>void}){
 const r=useConsulta<CarrinhoLoja>(s=>client.carrinho(s),[client],expirou);
 return <><h2>Meu carrinho</h2><Resultado {...r}>{r.data&&<><p className="pl-muted">{r.data.aviso}</p>{r.data.itens.map(i=><article className="pl-card" key={i.produtoId}><h3>{i.nome??'Produto indisponível'}</h3><p>{i.quantidade} × {i.embalagemNome??'Unidade'}</p><b>{i.situacao==='COTADO'?dinheiro(i.total):'Indisponível'}</b></article>)}{!r.data.itens.length&&<p className="pl-empty">Seu carrinho está vazio.</p>}<div className="pl-card"><p>Total cotado: {r.data.total===null?'A confirmar':dinheiro(r.data.total)}</p><p>Pedido mínimo: {dinheiro(r.data.pedidoMinimo)}</p></div><p className="pl-muted">Consulta disponível nesta versão. Edição e envio aguardam homologação.</p></>}</Resultado></>
}
function Pedidos({client,expirou}:{client:Client;expirou:()=>void}){
 const [pagina,setPagina]=useState(1),[id,setId]=useState('');
 const r=useConsulta<Pagina<PedidoLoja>>(s=>client.pedidos(pagina,s),[client,pagina],expirou);
 return <><h2>Meus pedidos</h2>{id?<Detalhe client={client} id={id} expirou={expirou} voltar={()=>setId('')}/>:<Resultado {...r}>{r.data&&<>{r.data.itens.map(p=><article className="pl-card" key={p.id}><h3>Pedido {p.id.slice(0,8)}</h3><p>{new Date(p.criadoEm).toLocaleDateString('pt-BR')} · {situacoes[p.status]??p.status}</p><b>{dinheiro(p.total)}</b><button className="pl-secondary" onClick={()=>setId(p.id)}>Ver detalhes</button></article>)}{!r.data.itens.length&&<p className="pl-empty">Nenhum pedido realizado por esta conta.</p>}<Paginacao pagina={pagina} limite={r.data.limite} total={r.data.total} set={setPagina}/></>}</Resultado>}</>
}
function Detalhe({client,id,expirou,voltar}:{client:Client;id:string;expirou:()=>void;voltar:()=>void}){
 const r=useConsulta<DetalheLoja>(s=>client.pedido(id,s),[client,id],expirou);
 return <><button className="pl-secondary" onClick={voltar}>Voltar aos pedidos</button><Resultado {...r}>{r.data&&<article className="pl-card"><h3>{situacoes[r.data.status]??r.data.status}</h3><p>{situacoes[r.data.faseOperacional]??r.data.faseOperacional}</p>{r.data.itens.map(i=><p key={i.produtoId}>{i.nome} · {i.quantidade} × {i.embalagemNome} · {dinheiro(i.total)}</p>)}<p>Endereço: {r.data.enderecoEntrega??'Não informado'}</p><p>Pagamento: {r.data.pagamento==='PRAZO'?'A prazo':'À vista'}</p><b>Total: {dinheiro(r.data.total)}</b></article>}</Resultado></>
}
function Conta({client,expirou}:{client:Client;expirou:()=>void}){
 const r=useConsulta<ContaLoja>(s=>client.conta(s),[client],expirou),end=useConsulta<EnderecosLoja>(s=>client.enderecos(s),[client],expirou);
 const [fin,setFin]=useState(false);
 return <><h2>Minha conta</h2><Resultado {...r}>{r.data&&<article className="pl-card"><h3>{r.data.nome}</h3><p>{r.data.email}</p><p>{r.data.perfil.cliente.nome}</p><p>{r.data.telefone??'Telefone não informado'}</p></article>}</Resultado><h3>Endereços cadastrados</h3><Resultado {...end}>{end.data?.itens.map(e=><article key={e.id} className="pl-card"><b>{e.nome}</b><p>{e.endereco}</p></article>)}{end.data?.itens.length===0&&<p>Nenhum endereço cadastrado.</p>}</Resultado><button className="pl-secondary" onClick={()=>setFin(v=>!v)}>{fin?'Ocultar financeiro':'Consultar financeiro'}</button>{fin&&<Financeiro client={client} expirou={expirou}/>}</>
}
function Financeiro({client,expirou}:{client:Client;expirou:()=>void}){
 const r=useConsulta<FinanceiroLoja>(s=>client.financeiro(s),[client],expirou);
 return <Resultado {...r}>{r.data&&<article className="pl-card"><h3>Crédito e pendências</h3><p>{r.data.credito.autorizado?'Crédito autorizado':'Crédito não autorizado'}</p><p>Disponível: {r.data.credito.disponivel===null?'Sem limite fixo':dinheiro(r.data.credito.disponivel)}</p><p>Títulos: {dinheiro(r.data.pendencias.titulos)}</p><p>Vencidos: {dinheiro(r.data.pendencias.vencidos)}</p><p>{r.data.aviso}</p></article>}</Resultado>
}
function Loja({slug}:{slug:string}){
 const [sessao,setSessao]=useState<SessaoLoja>(),[email,setEmail]=useState(''),[senha,setSenha]=useState(''),[erroLogin,setErroLogin]=useState(''),[busy,setBusy]=useState(false),[aba,setAba]=useState<Aba>('inicio');
 const lock=useRef(false),loginAbort=useRef<AbortController>(),live=useRef(false);
 useEffect(()=>{live.current=true;return()=>{live.current=false;loginAbort.current?.abort()}},[]);
 const client=useMemo(()=>portalLoja(slug,sessao?.token),[slug,sessao?.token]);
 function expirar(){setSessao(undefined);setAba('inicio');setSenha('');setErroLogin('Sessão encerrada. Entre novamente.')}
 useEffect(()=>{if(!sessao)return;const ms=Date.parse(sessao.expiraEm)-Date.now();const t=window.setTimeout(expirar,Math.max(0,Math.min(ms,2147483647)));return()=>window.clearTimeout(t)},[sessao]);
 async function entrar(){if(lock.current)return;lock.current=true;setBusy(true);setErroLogin('');const ac=new AbortController();loginAbort.current=ac;try{const r=await client.login(email.trim(),senha,ac.signal);if(!ac.signal.aborted&&live.current){if(!/^[A-Za-z0-9_-]{43}$/.test(r.token)||!Number.isFinite(Date.parse(r.expiraEm))||Date.parse(r.expiraEm)<=Date.now())throw new Error('Sessão inválida.');setSessao(r);setSenha('')}}catch(e){if(!ac.signal.aborted&&live.current)setErroLogin(erro(e))}finally{lock.current=false;if(live.current)setBusy(false)}}
 async function sair(){if(lock.current)return;lock.current=true;setBusy(true);try{await client.logout();if(live.current){setSessao(undefined);setErroLogin('');setAba('inicio')}}catch{if(live.current){setSessao(undefined);setErroLogin('Sessão local encerrada. Não foi possível confirmar a revogação no servidor.')}}finally{lock.current=false;if(live.current){setSenha('');setBusy(false)}}}
 if(!sessao)return <main className="pl-login"><form className="pl-login-card" onSubmit={e=>{e.preventDefault();void entrar()}}><Store size={40}/><p className="pl-muted">Portal de compras</p><h1>Acesso do comprador</h1><p>Entre com sua conta comercial autorizada pela distribuidora.</p><Aviso texto={erroLogin}/><label>E-mail<input required type="email" autoComplete="username" maxLength={254} value={email} onChange={e=>setEmail(e.target.value)} disabled={busy}/></label><label>Senha<input required type="password" autoComplete="current-password" minLength={12} maxLength={72} value={senha} onChange={e=>setSenha(e.target.value)} disabled={busy}/></label><button className="pl-primary" disabled={busy}>{busy?'Entrando...':'Entrar na loja'}</button><small>Cadastro e recuperação de acesso ainda aguardam liberação. Consulte sua distribuidora.</small></form></main>;
 return <LojaAutenticada key={sessao.comprador.id} client={client} aba={aba} setAba={setAba} expirou={expirar} sair={sair} busy={busy}/>;
}
function LojaAutenticada({client,aba,setAba,expirou,sair,busy}:{client:Client;aba:Aba;setAba:(a:Aba)=>void;expirou:()=>void;sair:()=>Promise<void>;busy:boolean}){
 const visual=useConsulta<VisualLoja>(s=>client.visual(s),[client],expirou),v=visual.data;
 const claro=v?.configuracao.tema==='CLARO'||v?.configuracao.tema==='HERDAR'&&v.marca.tema==='CLARO',cor=hex(v?.configuracao.corPrincipal??v?.marca.corPrincipal),fundo=claro?'#F7F8FA':'#111519';
 const accent=contraste(cor,fundo)>=4.5?cor:claro?'#17212b':'#F3F5F7';
 const logo=imagemMarcaSrc(v?.marca.ativos?.[claro?'CLARO':'ESCURO'])||imagemMarcaSrc(v?.marca.ativos?.PRINCIPAL)||logoSrc(v?.marca.logoBase64);
 const nav=[{id:'inicio',n:'Início',I:Home},{id:'catalogo',n:'Catálogo',I:LayoutGrid},{id:'carrinho',n:'Carrinho',I:ShoppingCart},{id:'pedidos',n:'Pedidos',I:ClipboardList},{id:'conta',n:'Conta',I:UserRound}] as const;
 return <div className={'pl-shell '+(claro?'pl-light':'')} style={{'--pl-primary':cor,'--pl-ink':textoContraste(cor),'--pl-accent':accent} as CSSProperties}><header className="pl-header"><div>{logo?<img src={logo} alt="Marca da distribuidora"/>:<Store size={26}/>}<strong>{v?.marca.nomeFantasia??'Portal B2B'}</strong></div><button className="pl-secondary" disabled={busy} onClick={()=>void sair()}><LogOut size={16}/> Sair</button></header><main className="pl-main"><Resultado {...visual}>{v&&<>{aba==='inicio'?<><h1>{v.configuracao.titulo}</h1><p>{v.configuracao.subtitulo}</p>{v.configuracao.banners.filter(b=>b.ativo).map(b=>{const bg=hex(b.corFundo??cor),img=imagemMarcaSrc(b.imagem);return <article key={b.id} className="pl-banner" style={{background:bg,color:textoContraste(bg)}}>{img&&<img src={img} alt=""/>}<h2>{b.titulo}</h2><p>{b.texto}</p></article>})}<button className="pl-primary" onClick={()=>setAba('catalogo')}>Explorar catálogo</button>{v.configuracao.exibirRecompra&&<button className="pl-secondary" onClick={()=>setAba('pedidos')}>Consultar pedidos anteriores</button>}</>:aba==='catalogo'?<Catalogo client={client} expirou={expirou}/>:aba==='carrinho'?<Carrinho client={client} expirou={expirou}/>:aba==='pedidos'?<Pedidos client={client} expirou={expirou}/>:<Conta client={client} expirou={expirou}/>}</>}</Resultado></main><nav className="pl-nav" aria-label="Navegação da loja">{nav.map(({id,n,I})=><button key={id} disabled={!v||busy} aria-current={aba===id?'page':undefined} onClick={()=>setAba(id)}><I size={21}/><span>{n}</span></button>)}</nav></div>
}
export function PortalB2BLoja(){const {tenant}=useParams();return tenant&&validSlug(tenant)?<Loja key={tenant} slug={tenant}/>:<p>Loja indisponível.</p>}
