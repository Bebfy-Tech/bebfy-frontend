import type { NomeModulo } from './saas';

/** The server returns effective entitlements; missing paid modules are denied. */
export type TenantModules = Partial<Record<NomeModulo, boolean>>;

export const routeModules: Record<string, NomeModulo> = {
  '/pdv': 'CAIXA_PDV',
  '/vendas': 'CAIXA_PDV',
  '/caixas': 'CAIXA_PDV',
  '/delivery': 'ENTREGAS_DELIVERY',
  '/lotes': 'ESTOQUE_LOTES',
  '/depositos': 'MULTI_DEPOSITOS',
  '/estoque/importar-xml': 'COMPRAS_FORNECEDORES',
  '/fornecedores': 'COMPRAS_FORNECEDORES',
  '/compras': 'COMPRAS_FORNECEDORES',
  '/comodatos': 'COMODATO_EQUIPAMENTOS',
  '/comercial': 'TABELA_PRECO_VOLUME',
  '/operacao-atacado': 'PEDIDOS_ATACADO',
  '/frota-atacado': 'PEDIDOS_ATACADO',
  '/cargas-atacado': 'PEDIDOS_ATACADO',
  '/entregas-atacado': 'PEDIDOS_ATACADO',
  '/devolucoes-atacado': 'PEDIDOS_ATACADO',
  '/acertos-atacado': 'PEDIDOS_ATACADO',
  '/fiados': 'FIADOS',
  '/vasilhames': 'VASILHAMES_RETORNAVEIS',
  '/relatorios': 'RELATORIOS_AVANCADOS',
};

export const hasModule = (modules: TenantModules, required?: NomeModulo) =>
  !required || modules[required] === true;
