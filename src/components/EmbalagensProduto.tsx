import {useEffect,useState} from 'react';
import {HistoricoEmbalagem} from './HistoricoEmbalagem';
import {api} from '../services/api';
import {dinheiro,mensagemErro,Notice} from './ui';

type Embalagem={id:string;nome:string;codigoBarras:string|null;fatorConversao:number;precoVenda:string|number;pesoGramas:number|null;larguraMm:number|null;alturaMm:number|null;comprimentoMm:number|null;ativo:boolean};
const vazio=()=>({nome:'',codigoBarras:'',fatorConversao:'',precoVenda:'',pesoGramas:'',larguraMm:'',alturaMm:'',comprimentoMm:'',ativo:true});
type Draft=ReturnType<typeof vazio>;
const medidas=['pesoGramas','larguraMm','alturaMm','comprimentoMm'] as const;
export function EmbalagensProduto({produtoId,estoque,custo,editable}:{produtoId:string;estoque:number;custo:number;editable:boolean}){
 const url='/produtos/'+encodeURIComponent(produtoId)+'/embalagens';
 const [rows,setRows]=useState<Embalagem[]>([]),[draft,setDraft]=useState<Draft|null>(null),[id,setId]=useState<string|null>(null),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[erro,setErro]=useState(''),[success,setSuccess]=useState('');
 useEffect(()=>{let live=true;setLoading(true);api.get<Embalagem[]>(url).then(r=>{if(live)setRows(r.data)}).catch(e=>{if(live)setErro(mensagemErro(e))}).finally(()=>{if(live)setLoading(false)});return()=>{live=false}},[url]);
 const [historico,setHistorico]=useState<Embalagem|null>(null);
 useEffect(()=>{if(!draft)return;const proteger=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue='';};window.addEventListener('beforeunload',proteger);return()=>window.removeEventListener('beforeunload',proteger)},[draft]);
 const reload=async()=>setRows((await api.get<Embalagem[]>(url)).data);
 const open=(r?:Embalagem)=>{setId(r?.id??null);setDraft(r?{nome:r.nome,codigoBarras:r.codigoBarras??'',fatorConversao:String(r.fatorConversao),precoVenda:String(r.precoVenda),pesoGramas:String(r.pesoGramas??''),larguraMm:String(r.larguraMm??''),alturaMm:String(r.alturaMm??''),comprimentoMm:String(r.comprimentoMm??''),ativo:r.ativo}:vazio());setErro('');setSuccess('')};
 const change=(key:keyof Draft,value:string|boolean)=>setDraft(d=>d?{...d,[key]:value}:d);
 async function save(){
  if(!draft||busy||!editable)return;
  const fator=Number(draft.fatorConversao),preco=Number(draft.precoVenda.replace(',','.'));
  if(!draft.nome.trim()||!Number.isInteger(fator)||fator<1||!draft.precoVenda.trim()||!Number.isFinite(preco)||preco<0||medidas.some(k=>draft[k]!==''&&(!Number.isInteger(Number(draft[k]))||Number(draft[k])<1))){setErro('Informe nome, quantidade inteira, preço válido e medidas positivas.');return}
  setBusy(true);setErro('');setSuccess('');
  try{const dados={nome:draft.nome.trim(),codigoBarras:draft.codigoBarras.trim()||null,fatorConversao:fator,precoVenda:preco,ativo:draft.ativo,...Object.fromEntries(medidas.map(k=>[k,draft[k]===''?null:Number(draft[k])]))};if(id)await api.put(url+'/'+encodeURIComponent(id),dados);else await api.post(url,dados);setDraft(null);setSuccess('Embalagem salva.');await reload()}catch(e){setErro(mensagemErro(e))}finally{setBusy(false)}
 }
 return <div className="bp-lotes"><Notice message={erro}/><Notice message={success} success/><p className="bp-note">O saldo é compartilhado com a unidade de estoque. Embalagens ativas podem ser selecionadas ou bipadas no PDV, respeitando o saldo em unidades.</p>
 {editable&&!draft&&<button type="button" className="bp-primary" disabled={busy||loading} onClick={()=>open()}>Nova embalagem</button>}
 {loading?<p>Carregando embalagens...</p>:<div className="bp-table-wrap"><table><thead><tr><th>Embalagem</th><th>Código</th><th>Unidades</th><th>Preço</th><th>Completas em estoque</th><th>Margem estimada</th><th>Situação</th><th>Ação</th></tr></thead><tbody>{rows.map(r=><tr key={r.id}><td>{r.nome}</td><td>{r.codigoBarras||'—'}</td><td>{r.fatorConversao}</td><td>{dinheiro(r.precoVenda)}</td><td>{Math.floor(Math.max(0,estoque)/r.fatorConversao)}</td><td>{Number(r.precoVenda)>0?((1-custo*r.fatorConversao/Number(r.precoVenda))*100).toFixed(2)+'%':'—'}</td><td>{r.ativo?'Ativa':'Inativa'}</td><td><button type="button" className="bp-secondary" disabled={busy||!!draft} onClick={()=>setHistorico(r)}>Histórico</button> {editable&&<button type="button" className="bp-secondary" disabled={busy||!!draft} onClick={()=>open(r)}>Editar</button>}</td></tr>)}</tbody></table>{!rows.length&&<p className="bp-note">Nenhuma embalagem adicional cadastrada.</p>}</div>}
 {draft&&<section className="bp-panel bp-detail"><h3>{id?'Editar embalagem':'Nova embalagem'}</h3><div className="bp-fields">
 {([{k:'nome',l:'Nome',t:'text'},{k:'codigoBarras',l:'Código de barras',t:'text'},{k:'fatorConversao',l:'Unidades por embalagem',t:'number'},{k:'precoVenda',l:'Preço de venda (R$)',t:'number'},{k:'pesoGramas',l:'Peso (g)',t:'number'},{k:'larguraMm',l:'Largura (mm)',t:'number'},{k:'alturaMm',l:'Altura (mm)',t:'number'},{k:'comprimentoMm',l:'Comprimento (mm)',t:'number'}] as const).map(f=><label key={f.k} className="bp-field"><span>{f.l}</span><input type={f.t} value={draft[f.k]} disabled={busy} step={f.k==='precoVenda'?0.01:1} min={f.k==='precoVenda'?0:1} maxLength={f.k==='nome'?80:f.k==='codigoBarras'?64:undefined} onChange={e=>change(f.k,e.target.value)}/></label>)}
 <label className="bp-field"><span>Embalagem ativa</span><input type="checkbox" checked={draft.ativo} disabled={busy} onChange={e=>change('ativo',e.target.checked)}/></label></div>
 <button type="button" className="bp-secondary" disabled={busy} onClick={()=>{if(window.confirm('Descartar alterações da embalagem?'))setDraft(null)}}>Cancelar</button> <button type="button" className="bp-primary" disabled={busy} onClick={()=>void save()}>{busy?'Salvando...':'Salvar embalagem'}</button></section>}
 {historico&&<HistoricoEmbalagem url={url+'/'+encodeURIComponent(historico.id)} nome={historico.nome} onClose={()=>setHistorico(null)}/>}
 </div>
}
