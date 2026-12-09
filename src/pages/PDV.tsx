import {depositoApi} from '../services/depositos';
import type {PosicaoVenda} from '../services/depositos';
import { DepositoSelect } from '../components/DepositoSelect';
import { LogoComprovante } from '../components/LogoComprovante';
import {rejeicaoDefinitiva,confirmarAbandonoOperacao} from '../services/operacaoSegura';
import {imprimirDocumento} from '../services/impressao';
import { pagamentosOperacionais, parcelasDisponiveis, formaInicial } from '../services/pagamentosOperacionais';
import type { FormaOperacional } from '../services/pagamentosOperacionais';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Boxes, CreditCard, Minus, Plus, Printer, CheckCircle2, RefreshCcw, Search, ShoppingCart, Trash2, Wallet, Grid2X2, List, Package, ChevronLeft, ChevronRight, Banknote, QrCode, HandCoins } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { hasModule } from '../services/moduleAccess';
import { bebfy } from '../services/bebfy';
import { tenantPath } from '../services/tenantUrls';
import type { Caixa, Cliente, ComprovanteNaoFiscal, FormaPagamento, Produto, TipoEntrega, NovaVenda, EmbalagemVenda } from '../services/bebfy';
import { btn, dinheiro, input, mensagemErro, Notice, secondary, Modal, MoneyInput } from '../components/ui';

import { ProdutoFoto } from '../components/ProdutoFoto';
import { creditoDisponivel, erroCredito, rotuloCredito, modalidade } from '../services/credito';
import { vasilhamesApi } from '../services/vasilhames';
import type { ExtratoCasco } from '../services/vasilhames';
import './pdv-premium.css';

type ItemCarrinho={produto:Produto;quantidade:number;isFardo:boolean;embalagem?:EmbalagemVenda};
type Pagamento={forma:FormaPagamento;id:string;parcelas:number;valor:string};
const novoPagamento=(f:FormaOperacional,valor=''):Pagamento=>({forma:f.formaPagamento,id:f.id,parcelas:1,valor});
const price=(i:ItemCarrinho)=>Number(i.embalagem?.precoVenda??(i.isFardo&&i.produto.precoVendaAtacado!=null?i.produto.precoVendaAtacado:i.produto.precoVendaVarejo));
const fator=(i:ItemCarrinho)=>i.embalagem?.fatorConversao??(i.isFardo?Math.max(1,Number(i.produto.fardoQuantidade)||1):1);
const itemKey=(i:ItemCarrinho)=>i.produto.id+':'+(i.embalagem?.id??(i.isFardo?'F':'U'));
const unidade=(i:ItemCarrinho)=>i.embalagem?.nome??(i.isFardo?i.produto.unidadeEmbalagemSigla||'FD':i.produto.unidadeMedida||'UN');

function Comprovante({dados}:{dados:ComprovanteNaoFiscal}){
  return <article className="print-area mx-auto max-w-sm space-y-3 bg-white p-6 font-mono text-xs text-black print:max-w-none print:p-0">
    <LogoComprovante base64={dados.loja.logoBase64}/><h2 className="text-center text-base font-extrabold">{dados.titulo}</h2>
    <p className="text-center font-semibold">{dados.loja.nome}</p>
    {dados.loja.endereco&&<p className="text-center" data-print-option="endereco">{dados.loja.endereco}</p>}
    {dados.loja.telefone&&<p className="text-center" data-print-option="endereco">{dados.loja.telefone}</p>}
    <div className="border-y border-dashed border-black py-2"><p>Venda #{dados.venda.numero} · {new Date(dados.venda.realizadaEm).toLocaleString('pt-BR')}</p><p data-print-option="operador">Operador: {dados.venda.operador}</p>{dados.venda.cliente&&<p>Cliente: {dados.venda.cliente}</p>}</div>
    {dados.itens.map((i,k)=><div key={k} className="flex justify-between gap-2"><span>{i.quantidade}× {i.descricao}{i.unidade?' · '+i.unidade:''}</span><span>{dinheiro(i.total)}</span></div>)}
    <div className="space-y-1 border-t border-dashed border-black pt-2"><div className="flex justify-between"><span>Subtotal</span><span>{dinheiro(dados.valores.subtotal)}</span></div><div className="flex justify-between"><span>Desconto</span><span>{dinheiro(dados.valores.desconto)}</span></div>{dados.valores.taxaEntrega>0&&<div className="flex justify-between"><span>Entrega</span><span>{dinheiro(dados.valores.taxaEntrega)}</span></div>}<div className="flex justify-between text-sm font-extrabold"><span>Total</span><span>{dinheiro(dados.valores.total)}</span></div></div>
    {dados.pagamentos.map((p,i)=><p key={i}>{p.forma}: {dinheiro(p.valor)}{p.troco>0?` · Troco: ${dinheiro(p.troco)}`:''}</p>)}
    {dados.loja.mensagem&&<p className="text-center whitespace-pre-wrap" data-print-option="rodape">{dados.loja.mensagem}</p>}
    <p className="border-t border-dashed border-black pt-3 text-center font-black uppercase">{dados.aviso}</p>
  </article>;
}

export function PDV(){
  const {user,empresa,modules}=useAuth();
  const deliveryAtivo=hasModule(modules,'ENTREGAS_DELIVERY');
  const fiadoAtivo=hasModule(modules,'FIADOS');
  const cascosAtivo=hasModule(modules,'VASILHAMES_RETORNAVEIS');
  const searchRef=useRef<HTMLInputElement>(null);
  const pagamentoRef=useRef<HTMLSelectElement>(null);
  const submitting=useRef(false);
  const tentativa=useRef<{chave:string;assinatura:string}|null>(null);
  const [vendaConcluida,setVendaConcluida]=useState<{id:string;numero:string;total:number}|null>(null);
  const [receiptError,setReceiptError]=useState('');
  const [receiptLoading,setReceiptLoading]=useState(false);
  const [recebimento,setRecebimento]=useState(false);
  const [catalogoBase,setProdutos]=useState<Produto[]>([]);
  const [posicao,setPosicao]=useState<(PosicaoVenda&{caixaId:string})|null>(null);
  const multi=modules.MULTI_DEPOSITOS===true;
  const [clientes,setClientes]=useState<Cliente[]>([]);
  const [carrinho,setCarrinho]=useState<ItemCarrinho[]>([]);
  const [caixa,setCaixa]=useState<Caixa|null>(null);
  const saldoPronto=!multi||!!caixa&&posicao?.caixaId===caixa.id;
  const produtos=useMemo(()=>{if(!multi)return catalogoBase;const saldos=new Map(posicao?.saldos.map(s=>[s.produtoId,s.disponivel])??[]);return catalogoBase.map(p=>({...p,estoqueAtual:saldoPronto?(saldos.get(p.id)??0):0}));},[multi,catalogoBase,posicao,saldoPronto]);
  const [busca,setBusca]=useState('');
  const [categoria,setCategoria]=useState('');
  const [modo,setModo]=useState<'lista'|'grade'>('lista');
  const [pagina,setPagina]=useState(1);
  const [saldoInicial,setSaldoInicial]=useState('0');
  const [depositoId,setDepositoId]=useState('');
  const [clienteId,setClienteId]=useState('');
  const [exigirDocumento,setExigirDocumento]=useState(false);
  const [entrega,setEntrega]=useState<TipoEntrega>('RETIRADA_BALCAO');
  const [enderecoEntrega,setEnderecoEntrega]=useState('');
  const [taxaEntrega,setTaxaEntrega]=useState('0');
  const [desconto,setDesconto]=useState('0');
  const [pagamentos,setPagamentos]=useState<Pagamento[]>([]);
  const [formas,setFormas]=useState<FormaOperacional[]>([]);
  const [formasLoading,setFormasLoading]=useState(false);
  const [devolucoes,setDevolucoes]=useState<Record<string,string>>({});
  const [extratoCascos,setExtratoCascos]=useState<ExtratoCasco|null>(null);
  const [cascosErro,setCascosErro]=useState('');
  const [cascosLoading,setCascosLoading]=useState(false);
  const [comprovante,setComprovante]=useState<ComprovanteNaoFiscal|null>(null);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [erro,setErro]=useState('');
  const [sucesso,setSucesso]=useState('');

  const carregar=useCallback(async()=>{
    if(!user?.funcionarioId)return;
    setLoading(true);setErro('');if(multi)setPosicao(null);
    try{
      const [catalogo,cli,aberto,opcoes,config]=await Promise.all([
        bebfy.produtos.listar(),bebfy.clientes.listar(),
        bebfy.caixa.abertoPorOperador(user.funcionarioId).catch((e:unknown)=>{
          if((e as {response?:{status?:number}})?.response?.status===404)return null;
          throw e;
        }),pagamentosOperacionais.pdv(),api.get<{obrigarCpfClienteVenda:boolean}>('/configuracoes/operacao'),
      ]);
      setProdutos(catalogo.filter(p=>p.ativo));setClientes(cli.filter(c=>c.ativo));setCaixa(aberto);setFormas(opcoes);setExigirDocumento(config.data.obrigarCpfClienteVenda);
      if(multi&&aberto)setPosicao({...await depositoApi.posicaoVenda(aberto.id),caixaId:aberto.id});
    }catch(e){setErro(mensagemErro(e));}finally{setLoading(false);}
  },[user?.funcionarioId,multi]);
  useEffect(()=>{void carregar();},[carregar]);

  useEffect(()=>{let active=true;setExtratoCascos(null);setDevolucoes({});setCascosErro('');setCascosLoading(false);
    if(cascosAtivo&&clienteId){setCascosLoading(true);void vasilhamesApi.extrato(clienteId).then(r=>{if(active)setExtratoCascos(r);}).catch(e=>{if(active)setCascosErro(mensagemErro(e));}).finally(()=>{if(active)setCascosLoading(false);});}
    return()=>{active=false;};
  },[cascosAtivo,clienteId]);
  const subtotal=useMemo(()=>carrinho.reduce((s,i)=>s+price(i)*i.quantidade,0),[carrinho]);
  const descontoVal=Math.max(0,Number(desconto)||0);
  const entregaVal=deliveryAtivo&&entrega==='DELIVERY'?Math.max(0,Number(taxaEntrega)||0):0;
  const total=Math.max(0,Math.round((subtotal-descontoVal+entregaVal)*100)/100);
  const pago=pagamentos.reduce((s,p)=>s+(Number(p.valor)||0),0);
  const diferenca=Math.round((total-pago)*100)/100;
  const troco=Math.max(0,-diferenca);
  const escolhido=clientes.find(c=>c.id===clienteId);
  const novosCascos=useMemo(()=>{const m=new Map<number,number>();for(const i of carrinho){if(i.produto.retornavel&&i.produto.tipoVasilhameId!=null)m.set(i.produto.tipoVasilhameId,(m.get(i.produto.tipoVasilhameId)??0)+i.quantidade*fator(i));}return m;},[carrinho]);
  const saldoCasco=(key:string)=>key==='legado'?(extratoCascos?.legado??0):((extratoCascos?.saldos.find(t=>String(t.id)===key)?.quantidade??0)+(novosCascos.get(Number(key))??0));
  const retornoValido=Object.entries(devolucoes).every(([k,v])=>Number.isInteger(Number(v))&&Number(v)>=0&&Number(v)<=saldoCasco(k));
  const podeFiado=fiadoAtivo&&creditoDisponivel(escolhido)>0;
  const disponiveis=formas.filter(f=>podeFiado||f.formaPagamento!=='FIADO');
  const pagamentosValidos=pagamentos.length>0&&pagamentos.every(p=>disponiveis.some(f=>f.id===p.id&&f.formaPagamento===p.forma&&parcelasDisponiveis(f).includes(p.parcelas)));
  const valorFiado=pagamentos.filter(p=>p.forma==='FIADO').reduce((s,p)=>s+Number(p.valor||0),0);
  const categorias=useMemo(()=>Array.from(new Set(produtos.map(p=>p.categoria?.nome).filter((v):v is string=>Boolean(v)))).sort((a,b)=>a.localeCompare(b,'pt-BR')),[produtos]);
  const filtrados=useMemo(()=>{
    const q=busca.trim().toLocaleLowerCase('pt-BR');
    return produtos.filter(p=>(!categoria||p.categoria?.nome===categoria)&&(!q||[p.nome,p.codigoBarras,p.id,p.marca,...(p.embalagens??[]).filter(e=>e.ativo).flatMap(e=>[e.nome,e.codigoBarras])].some(v=>String(v??'').toLocaleLowerCase('pt-BR').includes(q))));
  },[produtos,busca,categoria]);
  useEffect(()=>{setPagina(1);},[busca,categoria,modo]);
  const porPagina=modo==='grade'?12:10;
  const paginas=Math.max(1,Math.ceil(filtrados.length/porPagina));
  const atual=Math.min(pagina,paginas);
  const visiveis=filtrados.slice((atual-1)*porPagina,atual*porPagina);
  // Units and packs share the same physical stock.
  const restante=(p:Produto,items:ItemCarrinho[]=carrinho)=>Math.max(0,p.estoqueAtual-items.filter(i=>i.produto.id===p.id).reduce((sum,i)=>sum+i.quantidade*fator(i),0));
  const inserir=(p:Produto,isFardo=false,embalagem?:EmbalagemVenda)=>{
    const novo:ItemCarrinho={produto:p,quantidade:1,isFardo,embalagem};
    if(busy||loading||!saldoPronto||(!embalagem&&isFardo&&fator(novo)<2)||embalagem&&!embalagem.ativo)return;
    setCarrinho(curr=>{
      if(restante(p,curr)<fator(novo))return curr;
      const found=curr.find(i=>itemKey(i)===itemKey(novo));
      // Do not silently combine a changed price or conversion with an old cart line.
      if(found&&(price(found)!==price(novo)||fator(found)!==fator(novo)))return curr;
      if(found)return curr.map(i=>i===found?{...i,quantidade:i.quantidade+1}:i);
      return [...curr,novo];
    });
    setComprovante(null);setSucesso('');
  };
  const changeQty=(item:ItemCarrinho,diff:number)=>setCarrinho(curr=>{
    const atual=produtos.find(p=>p.id===item.produto.id)??item.produto;
    if(diff>0&&(!saldoPronto||loading||restante(atual,curr)<fator(item)))return curr;
    return curr.map(i=>itemKey(i)===itemKey(item)?{...i,quantidade:Math.max(0,i.quantidade+diff)}:i).filter(i=>i.quantidade>0);
  });
  const fardo=(p:Produto)=>inserir(p,true);
  const bipar=()=>{
    if(busy||loading||!saldoPronto)return;
    const q=busca.trim();if(!q)return;
    const p=produtos.find(p=>p.codigoBarras===q||(p.embalagens??[]).some(e=>e.ativo&&e.codigoBarras===q));
    if(!p){setErro('Código de barras não encontrado.');return;}
    const embalagem=(p.embalagens??[]).find(e=>e.ativo&&e.codigoBarras===q);
    const item:ItemCarrinho={produto:p,quantidade:1,isFardo:false,embalagem};
    const antigo=carrinho.find(i=>itemKey(i)===itemKey(item));
    if(antigo&&(price(antigo)!==price(item)||fator(antigo)!==fator(item))){setErro('Embalagem ou preço alterado. Remova o item e adicione novamente.');return;}
    if(restante(p)<fator(item)){setErro('Estoque insuficiente para '+p.nome+'.');return;}
    inserir(p,false,embalagem);setBusca('');setCategoria('');setErro('');
  };
  const pagamentoNet=()=>{
    const resultado=pagamentos.map(p=>({
      formaPagamento:p.forma,
      formaCadastroId:p.id,parcelas:p.parcelas,
      valor:Number(p.valor),
      ...(p.forma==='DINHEIRO'&&troco>0?{troco}:{}),
    }));
    return resultado;
  };
  async function abrirCaixa(){
    if(modules.MULTI_DEPOSITOS&&!depositoId){setErro('Selecione o depósito do caixa.');return;}
    if(!user?.funcionarioId||busy)return;
    const v=Number(saldoInicial);if(!Number.isFinite(v)||v<0){setErro('Informe um saldo inicial válido.');return;}
    setBusy(true);setErro('');
    try{const aberto=await bebfy.caixa.abrir({operadorId:user.funcionarioId,saldoInicial:v,...(multi?{depositoId}:{})});setCaixa(aberto);setSucesso('Caixa aberto.');if(multi){setPosicao(null);setPosicao({...await depositoApi.posicaoVenda(aberto.id),caixaId:aberto.id});}}
    catch(e){setErro(mensagemErro(e));}finally{setBusy(false);}
  }
  async function finalizar(){
    if(submitting.current||busy||vendaConcluida||!caixa||!user?.funcionarioId||carrinho.length===0)return;
    if(!tentativa.current&&(!saldoPronto||loading)){setErro('Atualize a disponibilidade do depósito antes de confirmar.');return;}
    setErro('');setSucesso('');
    if(exigirDocumento&&!escolhido?.cpfCnpj){setErro('Selecione um cliente cadastrado com CPF ou CNPJ.');return;}
    if(descontoVal>subtotal){setErro('Desconto não pode ultrapassar subtotal.');return;}
    if(total<=0){setErro('Venda precisa ter valor positivo.');return;}
    if(!deliveryAtivo&&entrega==='DELIVERY'){setErro('Delivery foi desativado. Selecione retirada no balcão.');setEntrega('RETIRADA_BALCAO');return;}
    if(!fiadoAtivo&&pagamentos.some(p=>p.forma==='FIADO')){setErro('Fiado foi desativado. Escolha outra forma de pagamento.');return;}
    if(entrega==='DELIVERY'&&!enderecoEntrega.trim()){setErro('Informe o endereço da entrega.');return;}
    if(cascosAtivo&&clienteId&&carrinho.some(i=>i.produto.retornavel&&!i.produto.tipoVasilhameId)){setErro('Associe os produtos retornáveis a seus tipos de vasilhame antes da venda.');return;}
    if(cascosAtivo&&Object.values(devolucoes).some(v=>Number(v)>0)&&(!clienteId||extratoCascos?.cliente.id!==clienteId||!retornoValido)){setErro('Confira os saldos e quantidades de devolução por tipo.');return;}
    if(!pagamentosValidos){setErro('Escolha formas ativas e parcelamentos disponíveis.');return;}
    if(pagamentos.some(p=>!Number.isFinite(Number(p.valor))||Number(p.valor)<=0)){
      setErro('Informe um valor positivo em todos os pagamentos.');return;
    }
    const saldoDinheiro=pagamentos.some(p=>p.forma==='DINHEIRO');
    if(diferenca>0.009||troco>0&&!saldoDinheiro){setErro(`Os pagamentos precisam cobrir o total de ${dinheiro(total)}. Diferença: ${dinheiro(diferenca)}.`);return;}
    if(pagamentos.some(p=>p.forma==='FIADO')){const msg=erroCredito(escolhido,valorFiado);if(msg){setErro(msg);return;}}
    if(pagamentos.filter(p=>p.forma==='DINHEIRO').length>1&&troco>0){setErro('Use apenas um pagamento em dinheiro para calcular o troco.');return;}
    // Single synchronous lock prevents rapid clicks or repeated submissions.
    submitting.current=true;setBusy(true);
    try{
      const dados:NovaVenda={
        caixaId:caixa.id,funcionarioId:user.funcionarioId,
        ...(clienteId?{clienteId}:{}),desconto:descontoVal,
        tipoEntrega:entrega,taxaEntrega:entregaVal,
        ...(entrega==='DELIVERY'?{enderecoEntrega}:{}),
        ...(cascosAtivo&&clienteId?{devolucoesCascos:Object.entries(devolucoes).filter(([,v])=>Number(v)>0).map(([k,v])=>({tipoVasilhameId:k==='legado'?null:Number(k),quantidade:Number(v)}))}:{}),
        itens:carrinho.map(i=>({produtoId:i.produto.id,quantidade:i.quantidade,
          precoUnitario:price(i),isFardo:i.isFardo,fatorConversaoEsperado:fator(i),...(i.embalagem?{embalagemId:i.embalagem.id}:{})})),
        pagamentos:pagamentoNet(),
      };
      const assinatura=JSON.stringify(dados);
      if(tentativa.current&&tentativa.current.assinatura!==assinatura){setErro('Há uma venda sem confirmação com outros dados. Confira o histórico antes de abandonar a tentativa.');return;}
      if(!tentativa.current)tentativa.current={chave:crypto.randomUUID(),assinatura};
      const venda=await bebfy.vendas.registrar({...dados,chaveOperacao:tentativa.current.chave});
      tentativa.current=null;
      setRecebimento(false);setVendaConcluida({id:venda.id,numero:String(venda.codigoVenda),total});setReceiptError('');setReceiptLoading(true);
      // The server has committed the sale. Never repeat it if receipt retrieval fails.
      setCarrinho([]);setDesconto('0');setPagamentos([]);
      setClienteId('');setEntrega('RETIRADA_BALCAO');setEnderecoEntrega('');
      setTaxaEntrega('0');setDevolucoes({});
      setSucesso(`Venda #${venda.codigoVenda} registrada com sucesso.`);
      void carregar();
      try{setComprovante(await bebfy.vendas.comprovante(venda.id));}
      catch{setComprovante(null);setReceiptError('Venda registrada. Não foi possível carregar o comprovante. Tente novamente ou consulte o histórico.');}
      finally{setReceiptLoading(false);}
    }catch(e){if(rejeicaoDefinitiva(e))tentativa.current=null;setErro(mensagemErro(e)+(tentativa.current?' · Resultado não confirmado. Reenvie os mesmos dados para consultar/concluir a operação, sem duplicá-la.':''));}finally{setBusy(false);submitting.current=false;}
  }
  const novaVenda=()=>{if(receiptLoading)return;setVendaConcluida(null);setComprovante(null);setReceiptError('');setSucesso('');setBusca('');setCategoria('');setPagina(1);requestAnimationFrame(()=>searchRef.current?.focus());};
  const retryReceipt=async()=>{if(!vendaConcluida||receiptLoading)return;setReceiptLoading(true);setReceiptError('');try{setComprovante(await bebfy.vendas.comprovante(vendaConcluida.id));}catch(e){setReceiptError(mensagemErro(e));}finally{setReceiptLoading(false);}};
  const abrirRecebimento=async()=>{if(!carrinho.length||total<=0||busy||vendaConcluida||formasLoading||!saldoPronto||loading)return;if(exigirDocumento&&!escolhido?.cpfCnpj){setErro('Selecione um cliente cadastrado com CPF ou CNPJ.');return;}if(descontoVal>subtotal){setErro('Desconto não pode ultrapassar subtotal.');return;}if(entrega==='DELIVERY'&&(!deliveryAtivo||!enderecoEntrega.trim())){setErro('Confira os dados da entrega.');return;}setErro('');setFormasLoading(true);try{const opcoes=await pagamentosOperacionais.pdv();setFormas(opcoes);const inicial=formaInicial(opcoes.filter(f=>podeFiado||f.formaPagamento!=='FIADO'));if(!inicial){setErro('Nenhuma forma de pagamento disponível. Solicite a configuração ao gestor.');return;}setPagamentos([novoPagamento(inicial,String(total))]);setRecebimento(true);}catch(e){setErro(mensagemErro(e));}finally{setFormasLoading(false);}};
  useEffect(()=>{if(recebimento)requestAnimationFrame(()=>pagamentoRef.current?.focus());},[recebimento]);
  const botoesProduto=(p:Produto)=><div className="pdv3-add"><button type="button" aria-label={'Adicionar unidade de '+p.nome} onClick={()=>inserir(p)} disabled={busy||restante(p)<1} className="pdv3-primary"><Plus size={15}/> {p.unidadeMedida||'UN'}</button>{Number(p.fardoQuantidade)>1&&<button type="button" aria-label={'Adicionar fardo de '+p.nome} onClick={()=>fardo(p)} disabled={busy||restante(p)<Number(p.fardoQuantidade)} className="pdv3-secondary"><Boxes size={15}/> {p.unidadeEmbalagemSigla||'FD'}</button>}{!!p.embalagens?.some(e=>e.ativo)&&<select className="pdv3-pack-select" aria-label={'Adicionar embalagem de '+p.nome} value="" disabled={busy} onChange={ev=>{const e=p.embalagens?.find(x=>x.id===ev.target.value);if(e)inserir(p,false,e);}}><option value="">Embalagens</option>{p.embalagens.filter(e=>e.ativo).map(e=><option key={e.id} value={e.id} disabled={restante(p)<e.fatorConversao}>{e.nome} ({e.fatorConversao} un.) · {dinheiro(e.precoVenda)}</option>)}</select>}</div>;
  const foto=(p:Produto)=><div className="pdv3-photo"><ProdutoFoto produtoId={String(p.id)} editable={false}/></div>;
  return <div className="bf-pdv pdv3">
    <header className="pdv3-header"><span className="pdv3-title-icon"><ShoppingCart size={24}/></span><div className="pdv3-heading"><h1>Frente de Caixa</h1><p>Venda rápida e atendimento ao cliente · {user?.nome} · {empresa?.nomeFantasia}{multi&&caixa?' · '+(posicao?.nome??'Consultando depósito…'):''}</p></div>
      <span className={'pdv3-status '+(caixa?'open':'closed')}>● {caixa?'Caixa aberto':'Caixa fechado'}</span><button type="button" onClick={()=>void carregar()} disabled={loading||busy} className="pdv3-secondary" aria-label="Atualizar catálogo" title="Atualizar catálogo"><RefreshCcw size={16} className={loading?'animate-spin':''}/></button><Link to={tenantPath('vendas')} className="pdv3-secondary">Histórico de vendas</Link>
    </header>
    <Notice message={erro}/><Notice message={sucesso} success/>{multi&&caixa&&!saldoPronto&&!loading&&<Notice message="Saldo do depósito indisponível. Atualize o catálogo antes de vender."/>}
    {loading&&!produtos.length?<div className="pdv3-panel pdv3-empty">Carregando PDV...</div>:!caixa?
      <section className="pdv3-panel pdv3-open"><Wallet size={34}/><h2>Abra o caixa para começar</h2><p>Informe o valor inicial disponível em espécie.</p><DepositoSelect value={depositoId} onChange={setDepositoId} operacao="venda" disabled={busy}/><label className="pdv3-field">Saldo inicial (R$)<MoneyInput value={saldoInicial} onValue={setSaldoInicial}/></label><button type="button" disabled={busy} className="pdv3-primary" onClick={()=>void abrirCaixa()}>{busy?'Abrindo...':'Abrir meu caixa'}</button></section>
    :<div className="pdv3-grid">
      <div className="pdv3-left">
       <label className="pdv3-search"><Search size={20}/><input autoFocus ref={searchRef} aria-label="Buscar produto ou código de barras" placeholder="Buscar produto ou bipar código de barras" value={busca} onChange={e=>setBusca(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();bipar();}}}/></label>
       <nav className="pdv3-categories" aria-label="Categorias do catálogo"><button type="button" aria-pressed={!categoria} onClick={()=>setCategoria('')}>Todos</button>{categorias.map(c=><button type="button" key={c} aria-pressed={categoria===c} onClick={()=>setCategoria(c)}>{c}</button>)}</nav>
       <section className="pdv3-panel pdv3-catalog" aria-label="Catálogo de produtos">
        <div className="pdv3-panel-title"><h2>Catálogo de produtos <small>{filtrados.length} produto(s)</small></h2><div className="pdv3-view"><button type="button" aria-pressed={modo==='lista'} onClick={()=>setModo('lista')} title="Lista"><List size={16}/> Lista</button><button type="button" aria-pressed={modo==='grade'} onClick={()=>setModo('grade')} title="Grade"><Grid2X2 size={16}/> Grade</button></div></div>
        <div className="pdv3-catalog-scroll">
         {modo==='lista'?<table className="pdv3-table" aria-label="Produtos disponíveis"><thead><tr><th>Produto</th><th>Disponível</th><th>Preço</th><th>Adicionar</th></tr></thead><tbody>{visiveis.map(p=><tr key={p.id}><td><div className="pdv3-product">{foto(p)}<span><strong>{p.nome}</strong><small>{p.codigoBarras||'Cód. '+p.id} · {p.unidadeMedida}</small></span></div></td><td><span className={restante(p)<1?'pdv3-stock-zero':''}>{restante(p)}</span></td><td className="pdv3-price">{dinheiro(p.precoVendaVarejo)}</td><td>{botoesProduto(p)}</td></tr>)}</tbody></table>:<div className="pdv3-product-grid">{visiveis.map(p=><article key={p.id}>{foto(p)}<strong>{p.nome}</strong><small>Disponível: {restante(p)} un.</small><b className="pdv3-price">{dinheiro(p.precoVendaVarejo)}</b>{botoesProduto(p)}</article>)}</div>}
         {!filtrados.length&&<div className="pdv3-empty"><Package size={30}/><p>Nenhum produto encontrado.</p></div>}
        </div>
        <footer className="pdv3-pages"><small>{filtrados.length?(atual-1)*porPagina+1:0}–{Math.min(atual*porPagina,filtrados.length)} de {filtrados.length}</small><div><button type="button" className="pdv3-secondary" aria-label="Página anterior" disabled={atual<=1} onClick={()=>setPagina(atual-1)}><ChevronLeft size={16}/></button><span>{atual} / {paginas}</span><button type="button" className="pdv3-secondary" aria-label="Próxima página" disabled={atual>=paginas} onClick={()=>setPagina(atual+1)}><ChevronRight size={16}/></button></div></footer>
       </section>
      </div>
      <section className="pdv3-panel pdv3-sale" aria-label="Venda atual">
       <div className="pdv3-panel-title"><h2><ShoppingCart size={19}/> Venda atual</h2><small>{carrinho.length} produto(s)</small></div>
       <div className="pdv3-cart-scroll"><table className="pdv3-table pdv3-cart-table" aria-label="Itens da venda"><thead><tr><th>Produto</th><th>Qtd.</th><th>Total</th><th aria-label="Remover"/></tr></thead><tbody>{carrinho.map(i=><tr key={itemKey(i)}><td><strong>{i.produto.nome}</strong><small>{unidade(i)}{fator(i)>1?' · '+fator(i)+' un.':''} · {dinheiro(price(i))}</small></td><td><div className="pdv3-qty"><button type="button" disabled={busy} onClick={()=>changeQty(i,-1)} aria-label="Diminuir quantidade"><Minus size={14}/></button><b>{i.quantidade}</b><button type="button" disabled={busy||restante(produtos.find(p=>p.id===i.produto.id)??i.produto)<fator(i)} onClick={()=>changeQty(i,1)} aria-label="Aumentar quantidade"><Plus size={14}/></button></div></td><td className="pdv3-line-total">{dinheiro(price(i)*i.quantidade)}</td><td><button type="button" className="pdv3-remove" disabled={busy} aria-label={'Remover '+i.produto.nome} onClick={()=>setCarrinho(a=>a.filter(x=>x!==i))}><Trash2 size={16}/></button></td></tr>)}</tbody></table>{!carrinho.length&&<div className="pdv3-empty"><ShoppingCart size={30}/><p>Adicione produtos para iniciar a venda.</p></div>}</div>
       <div className="pdv3-sale-bottom">
        <label className="pdv3-field">Cliente {exigirDocumento?'(CPF/CNPJ obrigatório)':fiadoAtivo?'(obrigatório para fiado)':'(opcional)'}<select value={clienteId} onChange={e=>{setClienteId(e.target.value);const c=clientes.find(x=>x.id===e.target.value);setEnderecoEntrega(String((c as Cliente&{endereco?:string}|undefined)?.endereco||''));setDevolucoes({});setExtratoCascos(null);}}><option value="">Consumidor / venda balcão</option>{clientes.map(c=><option key={c.id} value={c.id}>{c.codigoCliente!=null?'#'+c.codigoCliente+' · ':''}{c.nome}{fiadoAtivo?' · Fiado '+dinheiro(c.saldoDevedor):''}</option>)}</select></label>
        {fiadoAtivo&&escolhido&&<p className="pdv3-note">{rotuloCredito(escolhido)} · Disponível: {modalidade(escolhido)==='ILIMITADO'?'Ilimitado':dinheiro(creditoDisponivel(escolhido))} · Saldo atual: {dinheiro(escolhido.saldoDevedor)}</p>}
        <div className="pdv3-fields">{deliveryAtivo&&<label className="pdv3-field">Tipo de entrega<select value={entrega} onChange={e=>setEntrega(e.target.value as TipoEntrega)}><option value="RETIRADA_BALCAO">Retirada no balcão</option><option value="DELIVERY">Delivery</option></select></label>}<label className="pdv3-field">Desconto (R$)<MoneyInput value={desconto} onValue={setDesconto}/></label></div>
        {deliveryAtivo&&entrega==='DELIVERY'&&<div className="pdv3-fields"><label className="pdv3-field">Taxa de entrega<MoneyInput value={taxaEntrega} onValue={setTaxaEntrega}/></label><label className="pdv3-field">Endereço<input required value={enderecoEntrega} onChange={e=>setEnderecoEntrega(e.target.value)}/></label></div>}
        {cascosAtivo&&clienteId&&<details className="pdv3-field"><summary>Devolução de vasilhames por tipo</summary>{cascosLoading?<p>Consultando saldo...</p>:cascosErro?<p className="pdv3-note">{cascosErro}</p>:extratoCascos&&<>{[...extratoCascos.saldos.map(t=>({key:String(t.id),nome:t.nome})),...Array.from(novosCascos.keys()).filter(id=>!extratoCascos.saldos.some(t=>t.id===id)).map(id=>({key:String(id),nome:'Tipo #'+id+' (nesta venda)'})),...(extratoCascos.legado>0?[{key:'legado',nome:'Saldo antigo não classificado'}]:[])].map(t=><label className="pdv3-field" key={t.key}>{t.nome} · até {saldoCasco(t.key)} un.<input type="number" min={0} step={1} max={saldoCasco(t.key)} value={devolucoes[t.key]??'0'} onChange={e=>setDevolucoes(d=>({...d,[t.key]:e.target.value}))}/></label>)}<p className="pdv3-note">O saldo inclui os cascos desta venda. Confira o tipo efetivamente recebido.</p></>}</details>}
        <div className="pdv3-totals"><div><span>Subtotal</span><strong>{dinheiro(subtotal)}</strong></div>{descontoVal>0&&<div><span>Desconto</span><strong>− {dinheiro(descontoVal)}</strong></div>}{entregaVal>0&&<div><span>Entrega</span><strong>{dinheiro(entregaVal)}</strong></div>}</div>
       </div>
       <footer className="pdv3-sale-footer"><div className="pdv3-total" role="status" aria-label="Total a receber"><span>TOTAL A RECEBER</span><strong>{dinheiro(total)}</strong></div><button type="button" className="pdv3-primary pdv3-receive" onClick={()=>void abrirRecebimento()} disabled={busy||loading||!saldoPronto||!carrinho.length||total<=0}><CreditCard size={20}/> Receber venda</button></footer>
      </section>
    </div>}
    {recebimento&&<Modal title="Recebimento da venda" busy={busy} onClose={()=>{if(!busy&&confirmarAbandonoOperacao(Boolean(tentativa.current))){tentativa.current=null;setRecebimento(false);}}}>
      <div className="bf-receipt-total pdv3-payment-total"><small>Total a receber</small><strong>{dinheiro(total)}</strong></div>{fiadoAtivo&&<p className="pdv3-note">{escolhido?rotuloCredito(escolhido)+(modalidade(escolhido)==='LIMITADO'?' · Disponível: '+dinheiro(creditoDisponivel(escolhido)):''):'Selecione um cliente para utilizar fiado.'}</p>}{valorFiado>0&&erroCredito(escolhido,valorFiado)&&<Notice message={erroCredito(escolhido,valorFiado)!}/>}
      {pagamentos.length===1&&<div className="pdv3-payment-options">{disponiveis.map(f=>{const Icon=f.formaPagamento==='DINHEIRO'?Banknote:f.formaPagamento==='PIX'?QrCode:f.formaPagamento==='FIADO'?HandCoins:CreditCard;return <button type="button" key={f.id} aria-pressed={pagamentos[0].id===f.id} disabled={busy} onClick={()=>setPagamentos([novoPagamento(f,String(total))])}><Icon size={22}/>{f.nome}</button>;})}</div>}
      <Notice message={erro}/>
          <div className="pdv3-payment-detail"><div className="pdv3-payment-heading"><strong className="flex items-center gap-2 text-sm"><CreditCard size={16}/> Pagamentos</strong><button disabled={busy||!disponiveis.length||pagamentos.length>=20} onClick={()=>{const f=disponiveis.find(x=>x.formaPagamento==='PIX')??formaInicial(disponiveis);if(f)setPagamentos(a=>[...a,novoPagamento(f)]);}} className="pdv3-secondary pdv3-split-payment">+ Dividir pagamento</button></div>
            <div className="space-y-2">{pagamentos.map((p,i)=><div key={i} className="space-y-1"><div className="flex gap-2"><select disabled={busy} ref={i===0?pagamentoRef:undefined} aria-label={`Forma ${i+1}`} className={`${input} !w-[54%]`} value={p.id} onChange={e=>{const f=disponiveis.find(x=>x.id===e.target.value);if(f)setPagamentos(a=>a.map((x,k)=>k===i?novoPagamento(f,x.valor):x));}}>{!disponiveis.some(f=>f.id===p.id)&&<option value={p.id}>Forma indisponível</option>}{disponiveis.map(f=><option key={f.id} value={f.id}>{f.nome}</option>)}</select><MoneyInput disabled={busy} aria-label={`Valor ${i+1}`} className={input} value={p.valor} onValue={v=>setPagamentos(a=>a.map((x,k)=>k===i?{...x,valor:v}:x))}/>{pagamentos.length>1&&<button disabled={busy} aria-label="Remover forma de pagamento" onClick={()=>setPagamentos(a=>a.filter((_,k)=>k!==i))} className="text-rose-500"><Trash2 size={17}/></button>}</div>{p.forma==='CARTAO_CREDITO'&&<label className="pdv3-field">Parcelamento<select disabled={busy} className={input} value={p.parcelas} onChange={e=>setPagamentos(a=>a.map((x,k)=>k===i?{...x,parcelas:Number(e.target.value)}:x))}>{parcelasDisponiveis(disponiveis.find(f=>f.id===p.id)).map(n=><option key={n} value={n}>{n}x {n>1?'(aprox. '+dinheiro(Number(p.valor||0)/n)+' por parcela)':'à vista'}</option>)}</select></label>}</div>)}</div>
            <div className={'pdv3-payment-balance '+(troco>0?'change':'')}><span className="text-sm font-bold">{diferenca>0?'Faltam':troco>0?'TROCO':'Pagamentos completos'}</span><strong className={troco>0?'text-2xl font-black':'text-lg font-extrabold'}>{dinheiro(Math.abs(diferenca))}</strong></div>
          </div>

      <button className="pdv3-primary pdv3-confirm-sale" onClick={()=>void finalizar()} disabled={busy||!pagamentosValidos||diferenca>0.009}>{busy?'Registrando venda...':'Confirmar venda'}</button>
      <p className="mt-3 text-center text-xs text-slate-400">Pix e cartão são informados pelo operador; confirme o recebimento antes de finalizar.</p>
    </Modal>}
    {vendaConcluida&&<Modal title="Venda realizada" busy={receiptLoading} onClose={novaVenda}>
      <div className="bf-sale-success"><CheckCircle2 size={42} color="#49cfa0"/><h3>Venda #{vendaConcluida.numero} concluída</h3><strong>{dinheiro(vendaConcluida.total)}</strong><p>Comprovante comercial sem valor fiscal.</p></div>
      {receiptError&&<Notice message={receiptError}/>}
      <div className="grid gap-2">
        {comprovante?<button type="button" onClick={()=>void imprimirDocumento('venda','.print-area')} className={btn}><Printer size={18}/> Imprimir comprovante não fiscal</button>:<button type="button" disabled={receiptLoading} className={secondary} onClick={()=>void retryReceipt()}>{receiptLoading?'Carregando comprovante…':'Tentar carregar comprovante novamente'}</button>}
        <button type="button" disabled={receiptLoading} className={secondary} onClick={novaVenda}>Iniciar nova venda</button>
      </div>
      {comprovante&&<div className="bf-receipt-print"><Comprovante dados={comprovante}/></div>}
    </Modal>}
  </div>;
}
