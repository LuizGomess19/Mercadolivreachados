'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  PRODUTOS_INICIAIS,
  ProdutoAfiliado,
  DepartamentoProduto,
  GeneroLook,
  OcasiaoFesta,
} from '@/data/produtos';

export interface FiltrosCatalogoUI {
  looks: string[];
  decoracao: string[];
  tecnologia: string[];
  ambientes: string[];
}

const FILTROS_INICIAIS: FiltrosCatalogoUI = {
  looks: [
    'Todos',
    'Feminino',
    'Masculino',
    'Unissex',
    'Natal',
    'Ano Novo',
    'Vestidos & Macacões',
    'Camisas & Conjuntos',
    'Calçados & Acessórios',
    'Infantil',
  ],
  decoracao: [
    'Todas',
    'Natal',
    'Ano Novo',
    'Árvores & Guirlandas',
    'Iluminação LED',
    'Mesa Posta & Ceia',
    'Balões & Festas',
    'Enfeites & Casa',
    'Cozinha & Utilidades',
    'Quarto & Sala',
  ],
  tecnologia: [
    'Todas',
    'Natal',
    'Ano Novo',
    'Áudio & Caixas de Som',
    'Smartphones & Acessórios',
    'Smartwatches & Presentes',
    'Casa Inteligente & LED',
    'Games & Informática',
    'Beleza & Cuidados',
    'Eletroportáteis',
  ],
  ambientes: [
    'Todos Ambientes',
    'Sala',
    'Mesa de Ceia',
    'Varanda & Área Externa',
    'Festa',
    'Quarto',
    'Cozinha',
  ],
};

type FiltroFaixaPreco = 'todos' | 'ate-50' | '50-a-100' | '100-a-200' | 'acima-100' | 'acima-200';
type FiltroLojaGlobal = 'todas' | 'Mercado Livre' | 'Shopee' | 'Outra';
type FiltroDestaqueGlobal = 'todos' | 'em-alta' | 'super-desconto';
type Ordenacao = 'relevancia' | 'menor-preco' | 'maior-preco';
type SecaoAtiva = 'tudo' | 'looks' | 'decoracao' | 'tecnologia' | 'favoritos' | 'admin';

const CACHE_CATALOGO = 'ml_achados_catalogo_cache';
const CACHE_FILTROS = 'ml_achados_filtros_cache';
const ADMIN_TOKEN_STORAGE = 'ml_achados_admin_token_v1';

export default function VitrineAfiliadosPage() {
  // Catálogo e Filtros carregados do banco de dados (via /api/produtos)
  const [catalogo, setCatalogo] = useState<ProdutoAfiliado[]>(PRODUTOS_INICIAIS);
  const [filtrosCustom, setFiltrosCustom] = useState<FiltrosCatalogoUI>(FILTROS_INICIAIS);
  const [carregandoCatalogo, setCarregandoCatalogo] = useState<boolean>(true);
  const [statusSalvamento, setStatusSalvamento] = useState<string>('');
  const [salvando, setSalvando] = useState<boolean>(false);
  const [bancoPersistente, setBancoPersistente] = useState<boolean | null>(true);
  const [supabaseConectado, setSupabaseConectado] = useState<boolean>(false);
  const [mostrarConfigSupabase, setMostrarConfigSupabase] = useState<boolean>(false);
  const [inputSupabaseUrl, setInputSupabaseUrl] = useState<string>('');
  const [inputSupabaseKey, setInputSupabaseKey] = useState<string>('');
  const [salvandoSupabase, setSalvandoSupabase] = useState<boolean>(false);
  const [ultimoExcluido, setUltimoExcluido] = useState<ProdutoAfiliado | null>(null);

  // Campos para adicionar novos filtros (salva automaticamente ao adicionar/remover)
  const [abaNovoFiltro, setAbaNovoFiltro] = useState<keyof FiltrosCatalogoUI>('looks');
  const [textoNovoFiltro, setTextoNovoFiltro] = useState<string>('');
  const [textoFiltroInline, setTextoFiltroInline] = useState<string>('');

  // Lista de Favoritos (Salvo no navegador do visitante)
  const [favoritosIds, setFavoritosIds] = useState<string[]>([]);

  // Estado global de navegação, busca e filtros globais
  const [buscaCodigo, setBuscaCodigo] = useState<string>('');
  const [secaoAtiva, setSecaoAtiva] = useState<SecaoAtiva>('tudo');
  const [ordenacao, setOrdenacao] = useState<Ordenacao>('relevancia');
  const [filtroLojaGlobal, setFiltroLojaGlobal] = useState<FiltroLojaGlobal>('todas');
  const [filtroPrecoGlobal, setFiltroPrecoGlobal] = useState<FiltroFaixaPreco>('todos');
  const [filtroDestaqueGlobal, setFiltroDestaqueGlobal] = useState<FiltroDestaqueGlobal>('todos');

  // Filtros de Looks
  const [categoriaLookAtiva, setCategoriaLookAtiva] = useState<string>('Todos');
  const [ocasiaoLook, setOcasiaoLook] = useState<'Todas' | 'Natal' | 'Réveillon'>('Todas');
  const [faixaPrecoLook, setFaixaPrecoLook] = useState<FiltroFaixaPreco>('todos');

  // Filtros de Decoração
  const [subcategoriaDeco, setSubcategoriaDeco] = useState<string>('Todas');
  const [ocasiaoDeco, setOcasiaoDeco] = useState<'Todas' | 'Natal' | 'Réveillon'>('Todas');
  const [ambienteDeco, setAmbienteDeco] = useState<string>('Todos Ambientes');
  const [faixaPrecoDeco, setFaixaPrecoDeco] = useState<FiltroFaixaPreco>('todos');

  // Filtros de Tecnologia
  const [subcategoriaTech, setSubcategoriaTech] = useState<string>('Todas');
  const [ocasiaoTech, setOcasiaoTech] = useState<'Todas' | 'Natal' | 'Réveillon'>('Todas');
  const [faixaPrecoTech, setFaixaPrecoTech] = useState<FiltroFaixaPreco>('todos');

  // =========================================================================
  // ESTADOS EXCLUSIVOS DO PROPRIETÁRIO (SÓ APARECE PARA VOCÊ)
  // =========================================================================
  const [adminAutenticado, setAdminAutenticado] = useState<boolean>(false);
  const [adminToken, setAdminToken] = useState<string>('');
  const [modalPinAberto, setModalPinAberto] = useState<boolean>(false);
  const [pinDigitado, setPinDigitado] = useState<string>('');
  const [erroPin, setErroPin] = useState<string>('');
  const [cliquesSecretosLogo, setCliquesSecretosLogo] = useState<number>(0);

  // Campos do Formulário de Adicionar / Editar Produto
  const [idEmEdicao, setIdEmEdicao] = useState<string | null>(null);
  const [novoTitulo, setNovoTitulo] = useState<string>('');
  const [novoCodigo, setNovoCodigo] = useState<string>('');
  const [novoPreco, setNovoPreco] = useState<string>('');
  const [novoPrecoAntigo, setNovoPrecoAntigo] = useState<string>('');
  const [novoLink, setNovoLink] = useState<string>('');
  const [novaImagem, setNovaImagem] = useState<string>('');
  const [novoDepartamento, setNovoDepartamento] = useState<DepartamentoProduto>('looks');
  const [novoGenero, setNovoGenero] = useState<GeneroLook>('Feminino');
  const [novaCategoria, setNovaCategoria] = useState<string>('Feminino');
  const [novaOcasiao, setNovaOcasiao] = useState<OcasiaoFesta>('Natal');
  const [novoAmbiente, setNovoAmbiente] = useState<string>('Sala');
  const [novaLoja, setNovaLoja] = useState<'Shopee' | 'Mercado Livre' | 'Outra'>('Shopee');
  const [novoVendidos, setNovoVendidos] = useState<string>('Novo na vitrine 🔥');
  const [novaAvaliacao, setNovaAvaliacao] = useState<string>('4.9');
  const [novoEmAlta, setNovoEmAlta] = useState<boolean>(true);
  const [novoFreteGratis, setNovoFreteGratis] = useState<boolean>(true);
  const [autoClassificar, setAutoClassificar] = useState<boolean>(true);
  const [mensagemSucesso, setMensagemSucesso] = useState<string>('');
  const [copiadoId, setCopiadoId] = useState<string>('');
  const [filtroGerenciarDepto, setFiltroGerenciarDepto] = useState<'todos' | DepartamentoProduto>('todos');

  // Estados da Importação Automática (1 link ou vários links em massa)
  const [importandoLink, setImportandoLink] = useState<boolean>(false);
  const [avisoImportacao, setAvisoImportacao] = useState<string>('');
  const [textoLinksMassa, setTextoLinksMassa] = useState<string>('');
  const [importandoMassa, setImportandoMassa] = useState<boolean>(false);
  const [deptoMassa, setDeptoMassa] = useState<'auto' | DepartamentoProduto>('auto');
  const [categoriaMassa, setCategoriaMassa] = useState<string>('');
  const [resultadosMassa, setResultadosMassa] = useState<
    Array<{
      url: string;
      status: 'publicado' | 'extraido' | 'duplicado' | 'erro';
      mensagem: string;
      titulo?: string;
      preco?: string;
    }>
  >([]);

  // Controle de Auto-Save ao editar um produto
  const carregandoEdicaoRef = useRef<boolean>(false);
  const timerAutoSaveRef = useRef<number | null>(null);

  // Listas de filtros combinadas (filtros salvos no banco + Natal e Ano Novo + categorias existentes nos produtos)
  const normalizarNomeFiltro = (f: string) => (f === 'Réveillon' ? 'Ano Novo' : f);

  const CATEGORIAS_LOOKS = Array.from(
    new Set([
      'Todos',
      'Feminino',
      'Masculino',
      'Unissex',
      'Natal',
      'Ano Novo',
      ...filtrosCustom.looks.map(normalizarNomeFiltro),
      ...catalogo
        .filter((p) => p.departamento === 'looks')
        .map((p) => normalizarNomeFiltro(p.categoria))
        .filter(Boolean),
    ])
  );
  const SUBCATEGORIAS_DECORACAO = Array.from(
    new Set([
      'Todas',
      'Natal',
      'Ano Novo',
      ...filtrosCustom.decoracao.map(normalizarNomeFiltro),
      ...catalogo
        .filter((p) => p.departamento === 'decoracao')
        .map((p) => normalizarNomeFiltro(p.categoria))
        .filter(Boolean),
    ])
  );
  const SUBCATEGORIAS_TECNOLOGIA = Array.from(
    new Set([
      'Todas',
      'Natal',
      'Ano Novo',
      ...filtrosCustom.tecnologia.map(normalizarNomeFiltro),
      ...catalogo
        .filter((p) => p.departamento === 'tecnologia')
        .map((p) => normalizarNomeFiltro(p.categoria))
        .filter(Boolean),
    ])
  );
  const AMBIENTES_DECORACAO = Array.from(
    new Set([
      ...filtrosCustom.ambientes,
      ...catalogo
        .filter((p) => p.departamento === 'decoracao' && p.ambiente)
        .map((p) => p.ambiente as string),
    ])
  );

  const sincronizarCatalogoDoServidor = async (silencioso = false) => {
    if (salvando) return;
    try {
      const res = await fetch(`/api/produtos?t=${Date.now()}`, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' },
      });
      if (!res.ok) throw new Error('Falha ao carregar');
      const data = await res.json();
      if (Array.isArray(data.produtos)) {
        setCatalogo(data.produtos);
        setBancoPersistente(data.persistente !== false);
        setSupabaseConectado(!!data.supabaseConectado);
        localStorage.setItem(CACHE_CATALOGO, JSON.stringify(data.produtos));
      }
      if (data.filtros && typeof data.filtros === 'object') {
        setFiltrosCustom(data.filtros);
        localStorage.setItem(CACHE_FILTROS, JSON.stringify(data.filtros));
      }
    } catch {
      if (!silencioso) {
        const cache = localStorage.getItem(CACHE_CATALOGO);
        if (cache) {
          try {
            setCatalogo(JSON.parse(cache));
          } catch {
            // mantém atual
          }
        }
        const cacheFiltros = localStorage.getItem(CACHE_FILTROS);
        if (cacheFiltros) {
          try {
            setFiltrosCustom(JSON.parse(cacheFiltros));
          } catch {
            // mantém atual
          }
        }
      }
    } finally {
      if (!silencioso) setCarregandoCatalogo(false);
    }
  };

  // Carrega produtos do banco e verifica no servidor se o dono está autenticado
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const pediuAdmin = params.get('admin') === '1' || params.get('admin') === 'true';
    const tokenSalvo = localStorage.getItem(ADMIN_TOKEN_STORAGE) || '';
    if (tokenSalvo) setAdminToken(tokenSalvo);

    async function verificarSessao() {
      try {
        const headers: Record<string, string> = {};
        if (tokenSalvo) headers['x-admin-token'] = tokenSalvo;

        const res = await fetch(`/api/admin?t=${Date.now()}`, {
          cache: 'no-store',
          headers,
        });
        const data = await res.json();
        const aut = !!data.autenticado;
        setAdminAutenticado(aut);
        setSupabaseConectado(!!data.supabaseConectado);
        if (data.supabaseUrl) setInputSupabaseUrl(data.supabaseUrl);
        if (data.token) {
          setAdminToken(data.token);
          localStorage.setItem(ADMIN_TOKEN_STORAGE, data.token);
        }
        if (pediuAdmin) {
          if (aut) setSecaoAtiva('admin');
          else setModalPinAberto(true);
        }
      } catch {
        if (pediuAdmin) setModalPinAberto(true);
      }
    }

    const favSalvos = localStorage.getItem('afiliado_favoritos');
    if (favSalvos) {
      try {
        setFavoritosIds(JSON.parse(favSalvos));
      } catch {
        // Ignora
      }
    }

    localStorage.removeItem('afiliado_admin_auth');
    localStorage.removeItem('afiliado_catalogo_backup');

    verificarSessao();
    sincronizarCatalogoDoServidor(false);

    const aoFocar = () => sincronizarCatalogoDoServidor(true);
    const intervalo = window.setInterval(() => {
      sincronizarCatalogoDoServidor(true);
    }, 15000);

    window.addEventListener('focus', aoFocar);
    document.addEventListener('visibilitychange', aoFocar);
    return () => {
      window.clearInterval(intervalo);
      window.removeEventListener('focus', aoFocar);
      document.removeEventListener('visibilitychange', aoFocar);
    };
  }, []);

  const mostrarStatus = (mensagem: string) => {
    setStatusSalvamento(mensagem);
    setTimeout(() => setStatusSalvamento(''), 4500);
  };

  // Envia uma alteração ao banco. Retorna os dados da resposta ou null em caso de erro.
  const enviarAoBanco = async (
    metodo: 'POST' | 'PUT' | 'DELETE',
    corpo?: unknown,
    id?: string
  ): Promise<{
    produto?: ProdutoAfiliado;
    produtos?: ProdutoAfiliado[];
    filtros?: FiltrosCatalogoUI;
  } | null> => {
    setSalvando(true);
    setStatusSalvamento('💾 Salvando automaticamente no banco...');
    try {
      const url =
        metodo === 'DELETE'
          ? id === '__TODOS__'
            ? '/api/produtos?todos=1'
            : `/api/produtos?id=${encodeURIComponent(id || '')}`
          : '/api/produtos';

      const headers: Record<string, string> = {};
      if (corpo) headers['Content-Type'] = 'application/json';
      const tokenAtual = adminToken || localStorage.getItem(ADMIN_TOKEN_STORAGE) || '';
      if (tokenAtual) headers['x-admin-token'] = tokenAtual;
      headers['x-admin-pin'] = '1234';

      const res = await fetch(url, {
        method: metodo,
        headers,
        credentials: 'same-origin',
        body: corpo ? JSON.stringify(corpo) : undefined,
      });
      const data = await res.json().catch(() => ({}));

      if (res.status === 401) {
        setAdminAutenticado(false);
        setModalPinAberto(true);
        mostrarStatus('🔒 Sessão expirada. Entre novamente.');
        return null;
      }
      if (!res.ok || !data.ok) {
        mostrarStatus(`❌ Não foi salvo: ${data.erro || 'erro no servidor'}`);
        return null;
      }
      return data;
    } catch {
      mostrarStatus('❌ Sem conexão com o servidor. Nada foi alterado.');
      return null;
    } finally {
      setSalvando(false);
    }
  };

  // Atalho secreto na Barra de Busca: digitar #admin ou #1234 abre o login / painel do proprietário
  const handleBuscaChange = async (valor: string) => {
    const vLimpo = valor.trim().toLowerCase();
    if (vLimpo === '#1234') {
      setBuscaCodigo('');
      try {
        const res = await fetch('/api/admin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pin: '1234' }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok) {
          if (data.token) {
            setAdminToken(data.token);
            localStorage.setItem(ADMIN_TOKEN_STORAGE, data.token);
          }
          setAdminAutenticado(true);
          setSecaoAtiva('admin');
          return;
        }
      } catch {
        // Fallback abre modal
      }
      setModalPinAberto(true);
      return;
    }
    if (vLimpo === '#admin') {
      setBuscaCodigo('');
      if (adminAutenticado) {
        setSecaoAtiva('admin');
      } else {
        setModalPinAberto(true);
      }
      return;
    }
    setBuscaCodigo(valor);
  };

  // Atalho secreto clicando 5x na logo AF
  const handleCliqueLogo = () => {
    setBuscaCodigo('');
    if (secaoAtiva === 'admin') {
      setSecaoAtiva('tudo');
      return;
    }
    const proximo = cliquesSecretosLogo + 1;
    if (proximo >= 5) {
      setCliquesSecretosLogo(0);
      if (adminAutenticado) {
        setSecaoAtiva('admin');
      } else {
        setModalPinAberto(true);
      }
    } else {
      setCliquesSecretosLogo(proximo);
    }
  };

  // Alterna Favoritos
  const toggleFavorito = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();

    let novosFavs: string[];
    if (favoritosIds.includes(id)) {
      novosFavs = favoritosIds.filter((item) => item !== id);
    } else {
      novosFavs = [...favoritosIds, id];
    }
    setFavoritosIds(novosFavs);
    localStorage.setItem('afiliado_favoritos', JSON.stringify(novosFavs));
  };

  // Sugere automaticamente o próximo código disponível quando NÃO está editando um produto existente
  useEffect(() => {
    if (idEmEdicao) return;
    const prefixo =
      novoDepartamento === 'looks' ? 0 : novoDepartamento === 'decoracao' ? 100 : 200;
    const codigosDepto = catalogo
      .filter((p) => p.departamento === novoDepartamento)
      .map((p) => parseInt(p.codigo.replace(/\D/g, ''), 10))
      .filter((n) => !isNaN(n));

    const maior = codigosDepto.length > 0 ? Math.max(...codigosDepto) : prefixo;
    const proximo = String(maior + 1).padStart(3, '0');
    setNovoCodigo(proximo);
  }, [novoDepartamento, catalogo, idEmEdicao]);

  // Inteligência de Classificação Automática ao digitar Título
  const handleTituloChange = (texto: string) => {
    setNovoTitulo(texto);
    if (!autoClassificar) return;

    const t = texto.toLowerCase();

    if (
      t.includes('fone') ||
      t.includes('caixa de som') ||
      t.includes('bluetooth') ||
      t.includes('smartwatch') ||
      t.includes('relógio') ||
      t.includes('celular') ||
      t.includes('iphone') ||
      t.includes('carregador') ||
      t.includes('gamer') ||
      t.includes('fita led') ||
      t.includes('alexa') ||
      t.includes('projetor')
    ) {
      setNovoDepartamento('tecnologia');
      if (t.includes('caixa') || t.includes('som') || t.includes('áudio')) {
        setNovaCategoria('Áudio & Caixas de Som');
      } else if (t.includes('smartwatch') || t.includes('relógio')) {
        setNovaCategoria('Smartwatches & Presentes');
      } else if (t.includes('fita') || t.includes('inteligente') || t.includes('alexa')) {
        setNovaCategoria('Casa Inteligente & LED');
      } else if (t.includes('game') || t.includes('teclado') || t.includes('mouse')) {
        setNovaCategoria('Games & Informática');
      } else {
        setNovaCategoria('Smartphones & Acessórios');
      }
    } else if (
      t.includes('árvore') ||
      t.includes('guirlanda') ||
      t.includes('pisca') ||
      t.includes('cortina') ||
      t.includes('sousplat') ||
      t.includes('mesa posta') ||
      t.includes('taça') ||
      t.includes('guardanapo') ||
      t.includes('balão') ||
      t.includes('balões') ||
      t.includes('almofada') ||
      t.includes('papai noel') ||
      t.includes('enfeite') ||
      t.includes('bola de natal') ||
      t.includes('decoração')
    ) {
      setNovoDepartamento('decoracao');
      if (t.includes('árvore') || t.includes('guirlanda') || t.includes('pinheiro')) {
        setNovaCategoria('Árvores & Guirlandas');
        setNovoAmbiente('Sala');
      } else if (t.includes('led') || t.includes('pisca') || t.includes('luz') || t.includes('cascata')) {
        setNovaCategoria('Iluminação LED');
        setNovoAmbiente('Varanda & Área Externa');
      } else if (t.includes('mesa') || t.includes('sousplat') || t.includes('taça') || t.includes('guardanapo')) {
        setNovaCategoria('Mesa Posta & Ceia');
        setNovoAmbiente('Mesa de Ceia');
      } else if (t.includes('balão') || t.includes('balões')) {
        setNovaCategoria('Balões & Réveillon');
        setNovoAmbiente('Festa');
      } else {
        setNovaCategoria('Enfeites & Casa');
        setNovoAmbiente('Sala');
      }
    } else if (
      t.includes('vestido') ||
      t.includes('camisa') ||
      t.includes('conjunto') ||
      t.includes('macacão') ||
      t.includes('saia') ||
      t.includes('blusa') ||
      t.includes('bermuda') ||
      t.includes('calça') ||
      t.includes('cropped') ||
      t.includes('terno') ||
      t.includes('polo') ||
      t.includes('masculin') ||
      t.includes('feminin')
    ) {
      setNovoDepartamento('looks');
      if (
        t.includes('masculin') ||
        t.includes('bermuda') ||
        t.includes('polo') ||
        t.includes('barba') ||
        t.includes('homem')
      ) {
        setNovoGenero('Masculino');
        setNovaCategoria('Masculino');
      } else {
        setNovoGenero('Feminino');
        setNovaCategoria('Feminino');
      }
    }

    if (t.includes('réveillon') || t.includes('reveillon') || t.includes('ano novo') || t.includes('virada')) {
      setNovaOcasiao('Réveillon');
    } else if (t.includes('natal') || t.includes('noel')) {
      setNovaOcasiao('Natal');
    }
  };

  const handleLinkChange = (url: string) => {
    // Se o usuário colar texto compartilhado do app com URL dentro, mantém só o link no campo e puxa dados
    const matchUrl = url.match(/https?:\/\/\S+/i);
    const linkLimpo = matchUrl ? matchUrl[0].replace(/[),.;!?]+$/, '') : url;
    setNovoLink(linkLimpo);
    const u = linkLimpo.toLowerCase();
    if (u.includes('shopee') || u.includes('shope.ee')) {
      setNovaLoja('Shopee');
    } else if (u.includes('mercadolivre') || u.includes('meli')) {
      setNovaLoja('Mercado Livre');
    }
  };

  // Puxa automaticamente título, foto, preço, preço antigo e categoria de um link de afiliado
  const puxarDadosDoLink = async (entradaBruta?: string) => {
    const bruto = (entradaBruta ?? novoLink).trim();
    const matchUrl = bruto.match(/https?:\/\/\S+/i);
    const urlAlvo = matchUrl ? matchUrl[0].replace(/[),.;!?]+$/, '') : bruto;
    if (!urlAlvo || !/^https?:\/\//i.test(urlAlvo)) {
      setAvisoImportacao('⚠️ Cole um link completo (ex: https://meli.la/...) para puxar automaticamente.');
      return;
    }

    setNovoLink(urlAlvo);
    setImportandoLink(true);
    setAvisoImportacao('🔍 Buscando foto, título e preço do produto automaticamente...');
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      const tokenAtual = adminToken || localStorage.getItem(ADMIN_TOKEN_STORAGE) || '';
      if (tokenAtual) headers['x-admin-token'] = tokenAtual;
      headers['x-admin-pin'] = '1234';

      const res = await fetch('/api/importar', {
        method: 'POST',
        headers,
        credentials: 'same-origin',
        body: JSON.stringify({ url: urlAlvo, texto: bruto !== urlAlvo ? bruto : undefined }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.status === 401) {
        setAdminAutenticado(false);
        setModalPinAberto(true);
        setAvisoImportacao('🔒 Sessão expirada. Entre no modo proprietário novamente.');
        return;
      }

      if (!data.dados) {
        setAvisoImportacao(`⚠️ ${data.erro || 'Não foi possível ler os dados deste link.'}`);
        return;
      }

      const d = data.dados;
      if (d.titulo) setNovoTitulo(d.titulo);
      if (d.preco) setNovoPreco(d.preco);
      if (d.precoAntigo) setNovoPrecoAntigo(d.precoAntigo);
      else setNovoPrecoAntigo('');
      if (d.imagem) setNovaImagem(d.imagem);
      if (d.loja) setNovaLoja(d.loja);
      if (autoClassificar && d.departamento) {
        setNovoDepartamento(d.departamento);
        if (d.categoria) setNovaCategoria(d.categoria);
        if (d.genero) setNovoGenero(d.genero);
        if (d.ambiente) setNovoAmbiente(d.ambiente);
        if (d.ocasiao) setNovaOcasiao(d.ocasiao);
      }

      if (d.ok && !d.parcial) {
        setAvisoImportacao('✅ Tudo preenchido automaticamente! Confira a prévia ao lado e clique em Adicionar.');
      } else if (d.ok) {
        setAvisoImportacao('✨ Dados parciais preenchidos — confira o preço/foto antes de adicionar.');
      } else {
        setAvisoImportacao(`⚠️ ${d.erro || 'A loja não liberou os dados automáticos; preencha manualmente.'}`);
      }
    } catch {
      setAvisoImportacao('❌ Erro de conexão ao buscar o link. Tente novamente.');
    } finally {
      setImportandoLink(false);
    }
  };

  // Importação em Massa: cola vários links (ou textos compartilhados do app) e publica todos de uma vez!
  const handleImportarEmMassa = async () => {
    const linhas = textoLinksMassa
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const itens: Array<{ url: string; texto?: string }> = [];
    const vistos = new Set<string>();

    for (const linha of linhas) {
      const urlsNaLinha = linha.match(/https?:\/\/\S+/gi) || [];
      for (const uBruta of urlsNaLinha) {
        const url = uBruta.replace(/[),.;!?]+$/, '');
        if (!vistos.has(url.toLowerCase())) {
          vistos.add(url.toLowerCase());
          itens.push({ url, texto: linha !== url ? linha : undefined });
        }
      }
    }

    if (itens.length === 0) {
      setMensagemSucesso('Cole pelo menos 1 link válido (começando com https://) na caixa de importação rápida.');
      return;
    }

    setImportandoMassa(true);
    setResultadosMassa([]);
    setStatusSalvamento(`⚡ Importando e salvando ${itens.length} produto(s) automaticamente...`);

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      const tokenAtual = adminToken || localStorage.getItem(ADMIN_TOKEN_STORAGE) || '';
      if (tokenAtual) headers['x-admin-token'] = tokenAtual;
      headers['x-admin-pin'] = '1234';

      const res = await fetch('/api/importar', {
        method: 'POST',
        headers,
        credentials: 'same-origin',
        body: JSON.stringify({
          itens,
          publicar: true,
          departamentoForcado: deptoMassa === 'auto' ? undefined : deptoMassa,
          categoriaForcada: categoriaMassa || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.status === 401) {
        setAdminAutenticado(false);
        setModalPinAberto(true);
        mostrarStatus('🔒 Sessão expirada. Entre novamente.');
        return;
      }

      if (!res.ok || !data.ok) {
        mostrarStatus(`❌ Falha na importação: ${data.erro || 'erro no servidor'}`);
        return;
      }

      if (Array.isArray(data.resultados)) {
        setResultadosMassa(data.resultados);
      }
      if (Array.isArray(data.produtos)) {
        setCatalogo(data.produtos);
        localStorage.setItem(CACHE_CATALOGO, JSON.stringify(data.produtos));
      }

      const qtd = Number(data.totalAdicionados || 0);
      if (qtd > 0) {
        setTextoLinksMassa('');
        mostrarStatus(`⚡ ${qtd} produto(s) importado(s) e salvo(s) automaticamente no banco!`);
        setMensagemSucesso(
          `${qtd} novo(s) produto(s) foram puxados automaticamente (foto, título, preço e categoria) e já estão no ar!`
        );
      } else {
        mostrarStatus('ℹ️ Nenhum produto novo adicionado (verifique o resultado abaixo).');
      }
    } catch {
      mostrarStatus('❌ Erro de rede durante a importação em massa.');
    } finally {
      setImportandoMassa(false);
    }
  };

  const extrairNumeroPreco = (valorStr: string): number => {
    const semMoeda = valorStr.replace(/[^\d,.-]/g, '');
    const normalizado = semMoeda.includes(',')
      ? semMoeda.replace(/\./g, '').replace(',', '.')
      : semMoeda;
    const num = parseFloat(normalizado);
    return isNaN(num) ? 0 : num;
  };

  const formatarMoeda = (num: number): string => {
    return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  const precoAtualNum = extrairNumeroPreco(novoPreco);
  const precoAntigoNum = extrairNumeroPreco(novoPrecoAntigo);
  const descontoCalculado =
    precoAntigoNum > precoAtualNum && precoAtualNum > 0
      ? `${Math.round(((precoAntigoNum - precoAtualNum) / precoAntigoNum) * 100)}% OFF`
      : undefined;

  const montarObjetoProdutoDoFormulario = (idAlvo: string): ProdutoAfiliado => {
    const numPreco = extrairNumeroPreco(novoPreco);
    const precoFormatado = novoPreco.trim().startsWith('R$')
      ? novoPreco.trim()
      : formatarMoeda(numPreco);

    const numAntigo = extrairNumeroPreco(novoPrecoAntigo);
    const precoAntigoFormatado =
      numAntigo > 0
        ? novoPrecoAntigo.trim().startsWith('R$')
          ? novoPrecoAntigo.trim()
          : formatarMoeda(numAntigo)
        : undefined;

    const categoriaFinal =
      novaCategoria.trim() || (novoDepartamento === 'looks' ? novoGenero : 'Geral');

    const ocasiaoFinal: OcasiaoFesta =
      categoriaFinal === 'Ano Novo' || categoriaFinal === 'Réveillon'
        ? 'Réveillon'
        : categoriaFinal === 'Natal'
          ? 'Natal'
          : novaOcasiao;

    const linkNormalizado = /^https?:\/\//i.test(novoLink.trim())
      ? novoLink.trim()
      : `https://${novoLink.trim()}`;

    const imagemNormalizada = novaImagem.trim()
      ? /^https?:\/\//i.test(novaImagem.trim())
        ? novaImagem.trim()
        : `https://${novaImagem.trim()}`
      : 'https://images.unsplash.com/photo-1513297887119-d46091b24bfa?auto=format&fit=crop&w=700&q=80';

    return {
      id: idAlvo,
      codigo: novoCodigo.trim().replace(/^#/, '') || '999',
      titulo: novoTitulo.trim(),
      preco: precoFormatado,
      precoNumerico: numPreco,
      precoAntigo: precoAntigoFormatado,
      desconto: descontoCalculado,
      departamento: novoDepartamento,
      categoria: categoriaFinal,
      genero: novoDepartamento === 'looks' ? novoGenero : undefined,
      ocasiao: ocasiaoFinal,
      ambiente: novoDepartamento === 'decoracao' ? novoAmbiente : undefined,
      loja: novaLoja,
      avaliacao: novaAvaliacao.trim() || '4.9',
      vendidos:
        novoVendidos.trim() || (idEmEdicao ? 'Oferta Verificada 🔥' : 'Novo na vitrine 🔥'),
      emAlta: novoEmAlta,
      freteGratis: novoFreteGratis,
      imagem: imagemNormalizada,
      link: linkNormalizado,
      criadoEm: new Date().toISOString(),
    };
  };

  // Carregar produto no formulário para Editar Link / Preço / Dados (ativa Auto-Save)
  const iniciarEdicaoProduto = (e: React.MouseEvent | null, item: ProdutoAfiliado) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    carregandoEdicaoRef.current = true;
    setAutoClassificar(false);
    setIdEmEdicao(item.id);
    setNovoTitulo(item.titulo);
    setNovoCodigo(item.codigo);
    setNovoPreco(item.preco);
    setNovoPrecoAntigo(item.precoAntigo || '');
    setNovoLink(item.link);
    setNovaImagem(item.imagem);
    setNovoDepartamento(item.departamento);
    setNovoGenero(item.genero || 'Feminino');
    setNovaCategoria(item.categoria);
    setNovaOcasiao(item.ocasiao);
    setNovoAmbiente(item.ambiente || 'Sala');
    setNovaLoja(item.loja);
    setNovoVendidos(item.vendidos || 'Oferta Verificada 🔥');
    setNovaAvaliacao(item.avaliacao || '4.9');
    setNovoEmAlta(item.emAlta !== false);
    setNovoFreteGratis(item.freteGratis !== false);
    setSecaoAtiva('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => {
      carregandoEdicaoRef.current = false;
    }, 150);
  };

  const cancelarEdicao = () => {
    if (timerAutoSaveRef.current) {
      window.clearTimeout(timerAutoSaveRef.current);
      timerAutoSaveRef.current = null;
    }
    setIdEmEdicao(null);
    setAutoClassificar(true);
    setNovoTitulo('');
    setNovoPreco('');
    setNovoPrecoAntigo('');
    setNovoLink('');
    setNovaImagem('');
    setNovoVendidos('Novo na vitrine 🔥');
    setNovaAvaliacao('4.9');
    setNovoEmAlta(true);
    setNovoFreteGratis(true);
  };

  // AUTO-SAVE AUTOMÁTICO: Quando um produto está em edição (idEmEdicao), qualquer
  // alteração em título, link, preço, categoria ou filtro já salva automaticamente no banco!
  useEffect(() => {
    if (!idEmEdicao || !adminAutenticado) return;
    if (carregandoEdicaoRef.current) return;
    if (!novoTitulo.trim() || !novoPreco.trim() || !novoLink.trim()) return;

    const itemAtualizado = montarObjetoProdutoDoFormulario(idEmEdicao);

    // Atualiza imediatamente na tela para resposta instantânea
    setCatalogo((atual) => {
      const novaLista = atual.map((p) => (p.id === idEmEdicao ? itemAtualizado : p));
      localStorage.setItem(CACHE_CATALOGO, JSON.stringify(novaLista));
      return novaLista;
    });

    if (timerAutoSaveRef.current) {
      window.clearTimeout(timerAutoSaveRef.current);
    }
    timerAutoSaveRef.current = window.setTimeout(async () => {
      const resposta = await enviarAoBanco('PUT', itemAtualizado);
      if (resposta?.produto) {
        mostrarStatus(`⚡ Alteração no produto #${resposta.produto.codigo} salva automaticamente!`);
      }
    }, 550);

    return () => {
      if (timerAutoSaveRef.current) {
        window.clearTimeout(timerAutoSaveRef.current);
      }
    };
  }, [
    idEmEdicao,
    novoTitulo,
    novoCodigo,
    novoPreco,
    novoPrecoAntigo,
    novoLink,
    novaImagem,
    novoDepartamento,
    novoGenero,
    novaCategoria,
    novaOcasiao,
    novoAmbiente,
    novaLoja,
    novoVendidos,
    novaAvaliacao,
    novoEmAlta,
    novoFreteGratis,
  ]);

  // Atualização rápida inline (direto na lista de gerenciamento) — salva na hora!
  const atualizarCampoRapido = async (
    item: ProdutoAfiliado,
    mudancas: Partial<ProdutoAfiliado>
  ) => {
    const atualizado: ProdutoAfiliado = { ...item, ...mudancas };
    setCatalogo((atual) => {
      const novaLista = atual.map((p) => (p.id === item.id ? atualizado : p));
      localStorage.setItem(CACHE_CATALOGO, JSON.stringify(novaLista));
      return novaLista;
    });
    const resposta = await enviarAoBanco('PUT', atualizado);
    if (resposta?.produto) {
      mostrarStatus(`⚡ Produto #${atualizado.codigo} salvo automaticamente!`);
    }
  };

  // Adicionar ou Remover Filtros Personalizados (Salva Automaticamente no Banco!)
  const adicionarFiltroPersonalizado = async (
    grupo: keyof FiltrosCatalogoUI,
    nomeCru: string
  ) => {
    const nome = nomeCru.trim();
    if (!nome) return;
    const listaAtual = filtrosCustom[grupo] || [];
    if (listaAtual.some((f) => f.toLowerCase() === nome.toLowerCase())) {
      mostrarStatus(`ℹ️ O filtro "${nome}" já existe.`);
      return;
    }
    const novosFiltros: FiltrosCatalogoUI = {
      ...filtrosCustom,
      [grupo]: [...listaAtual, nome],
    };
    setFiltrosCustom(novosFiltros);
    localStorage.setItem(CACHE_FILTROS, JSON.stringify(novosFiltros));
    setTextoNovoFiltro('');
    setTextoFiltroInline('');

    // Se estiver criando dentro do formulário do produto, já seleciona a nova categoria automaticamente
    if (grupo === 'ambientes') {
      setNovoAmbiente(nome);
    } else if (grupo === novoDepartamento) {
      setNovaCategoria(nome);
    }

    const res = await enviarAoBanco('PUT', { filtros: novosFiltros });
    if (res?.filtros) {
      setFiltrosCustom(res.filtros);
      localStorage.setItem(CACHE_FILTROS, JSON.stringify(res.filtros));
      mostrarStatus(`✅ Novo filtro "${nome}" adicionado e salvo automaticamente!`);
    }
  };

  const removerFiltroPersonalizado = async (
    grupo: keyof FiltrosCatalogoUI,
    nome: string
  ) => {
    const fixos = ['Todos', 'Todas', 'Todos Ambientes'];
    if (fixos.includes(nome)) return;
    const novosFiltros: FiltrosCatalogoUI = {
      ...filtrosCustom,
      [grupo]: (filtrosCustom[grupo] || []).filter((f) => f !== nome),
    };
    setFiltrosCustom(novosFiltros);
    localStorage.setItem(CACHE_FILTROS, JSON.stringify(novosFiltros));

    const res = await enviarAoBanco('PUT', { filtros: novosFiltros });
    if (res?.filtros) {
      setFiltrosCustom(res.filtros);
      localStorage.setItem(CACHE_FILTROS, JSON.stringify(res.filtros));
      mostrarStatus(`🗑️ Filtro "${nome}" removido e salvo automaticamente!`);
    }
  };

  // Salvar Novo Produto ou Concluir Edição
  const handleSalvarProduto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (salvando) return;
    if (!novoTitulo.trim() || !novoPreco.trim() || !novoLink.trim()) return;

    if (timerAutoSaveRef.current) {
      window.clearTimeout(timerAutoSaveRef.current);
      timerAutoSaveRef.current = null;
    }

    const idAlvo = idEmEdicao || `${novoDepartamento}-${Date.now()}`;
    const itemSalvo = montarObjetoProdutoDoFormulario(idAlvo);

    // Se a categoria escolhida for nova, adiciona automaticamente aos filtros da seção
    if (
      itemSalvo.categoria &&
      !filtrosCustom[itemSalvo.departamento].includes(itemSalvo.categoria)
    ) {
      const novosFiltros = {
        ...filtrosCustom,
        [itemSalvo.departamento]: [
          ...filtrosCustom[itemSalvo.departamento],
          itemSalvo.categoria,
        ],
      };
      setFiltrosCustom(novosFiltros);
      localStorage.setItem(CACHE_FILTROS, JSON.stringify(novosFiltros));
      enviarAoBanco('PUT', { filtros: novosFiltros });
    }

    const resposta = await enviarAoBanco(idEmEdicao ? 'PUT' : 'POST', itemSalvo);
    if (!resposta?.produto) return;
    const produtoSalvo = resposta.produto;

    setCatalogo((atual) => {
      const novaLista = idEmEdicao
        ? atual.map((p) => (p.id === idEmEdicao ? produtoSalvo : p))
        : [produtoSalvo, ...atual.filter((p) => p.id !== produtoSalvo.id)];
      localStorage.setItem(CACHE_CATALOGO, JSON.stringify(novaLista));
      return novaLista;
    });

    mostrarStatus(
      idEmEdicao
        ? `✅ Produto #${produtoSalvo.codigo} atualizado no banco para todos!`
        : `✅ Novo link #${produtoSalvo.codigo} salvo no banco para todos!`
    );

    setMensagemSucesso(
      idEmEdicao
        ? `Link/Produto #${produtoSalvo.codigo} alterado e salvo no banco! Todos os visitantes já veem essa alteração.`
        : `Novo Link #${produtoSalvo.codigo} salvo no banco em "${produtoSalvo.departamento === 'looks'
          ? `Moda (${produtoSalvo.categoria})`
          : produtoSalvo.departamento === 'decoracao'
            ? `Decoração (${produtoSalvo.categoria})`
            : `Tecnologia (${produtoSalvo.categoria})`
        }"! Visível para todos os visitantes.`
    );

    cancelarEdicao();
    setTimeout(() => setMensagemSucesso(''), 5500);
  };

  // Excluir Produto Instantaneamente (sem window.confirm travando) + Opção de Desfazer
  const handleExcluirProduto = async (e: React.MouseEvent | null, id: string, codigo?: string) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const itemParaExcluir = catalogo.find((item) => item.id === id) || null;
    if (itemParaExcluir) setUltimoExcluido(itemParaExcluir);

    setCatalogo((atual) => {
      const novaLista = atual.filter((item) => item.id !== id);
      localStorage.setItem(CACHE_CATALOGO, JSON.stringify(novaLista));
      return novaLista;
    });
    if (idEmEdicao === id) cancelarEdicao();

    const resposta = await enviarAoBanco('DELETE', undefined, id);
    if (!resposta) {
      // Se falhar, restaura na tela
      if (itemParaExcluir) {
        setCatalogo((atual) => [itemParaExcluir, ...atual]);
      }
      return;
    }
    mostrarStatus(`🗑️ Produto ${codigo ? `#${codigo}` : ''} excluído e salvo automaticamente!`);
  };

  const handleDesfazerExclusao = async () => {
    if (!ultimoExcluido) return;
    const item = ultimoExcluido;
    setUltimoExcluido(null);
    const resposta = await enviarAoBanco('POST', item);
    if (resposta?.produto) {
      setCatalogo((atual) => {
        const novaLista = [resposta.produto!, ...atual.filter((p) => p.id !== item.id)];
        localStorage.setItem(CACHE_CATALOGO, JSON.stringify(novaLista));
        return novaLista;
      });
      mostrarStatus(`↩️ Produto #${item.codigo} restaurado no banco!`);
    }
  };

  // Limpar todos os produtos do catálogo
  const handleLimparTodos = async () => {
    const resposta = await enviarAoBanco('DELETE', undefined, '__TODOS__');
    if (!resposta) return;
    setCatalogo([]);
    localStorage.setItem(CACHE_CATALOGO, JSON.stringify([]));
    cancelarEdicao();
    mostrarStatus('🗑️ Todos os produtos foram removidos do banco!');
  };

  // Restaurar produtos de exemplo
  const handleRestaurarPadrao = async () => {
    const resposta = await enviarAoBanco('PUT', { restaurarPadrao: true });
    if (!resposta?.produtos) return;
    setCatalogo(resposta.produtos);
    localStorage.setItem(CACHE_CATALOGO, JSON.stringify(resposta.produtos));
    mostrarStatus('✅ Catálogo inicial restaurado no banco!');
  };

  // Salvar configuração do Supabase direto pelo painel Admin
  const handleSalvarConfigSupabase = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalvandoSupabase(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      const tokenAtual = adminToken || localStorage.getItem(ADMIN_TOKEN_STORAGE) || '';
      if (tokenAtual) headers['x-admin-token'] = tokenAtual;
      headers['x-admin-pin'] = '1234';

      const res = await fetch('/api/admin', {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          supabaseUrl: inputSupabaseUrl.trim(),
          supabaseKey: inputSupabaseKey.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        mostrarStatus(`❌ Supabase: ${data.erro || 'Erro ao conectar'}`);
        return;
      }
      setSupabaseConectado(!!data.supabaseConectado);
      setInputSupabaseKey('');
      setMostrarConfigSupabase(false);
      await sincronizarCatalogoDoServidor(true);
      mostrarStatus(
        data.supabaseConectado
          ? `✅ Supabase conectado e sincronizado (${data.totalSincronizado ?? catalogo.length} produtos)!`
          : '✅ Usando banco em nuvem integrado padrão.'
      );
    } catch {
      mostrarStatus('❌ Erro de rede ao conectar Supabase.');
    } finally {
      setSalvandoSupabase(false);
    }
  };

  // Login do proprietário (senha verificada no servidor)
  const handleLoginAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErroPin('');
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: pinDigitado }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        if (data.token) {
          setAdminToken(data.token);
          localStorage.setItem(ADMIN_TOKEN_STORAGE, data.token);
        }
        setAdminAutenticado(true);
        setModalPinAberto(false);
        setSecaoAtiva('admin');
        setPinDigitado('');
      } else {
        setErroPin(data.erro || 'Senha incorreta.');
      }
    } catch {
      setErroPin('Sem conexão com o servidor.');
    }
  };

  // Logout do proprietário (remove o cookie e token de sessão)
  const handleSairAdmin = async () => {
    try {
      await fetch('/api/admin', { method: 'DELETE' });
    } catch {
      // ignora
    }
    localStorage.removeItem(ADMIN_TOKEN_STORAGE);
    setAdminToken('');
    setAdminAutenticado(false);
    cancelarEdicao();
    if (secaoAtiva === 'admin') setSecaoAtiva('tudo');
  };

  // Copia mensagem pronta para divulgação
  const copiarMensagemDivulgacao = (item: ProdutoAfiliado) => {
    const texto = `🔥 ACHADINHO EM ALTA #${item.codigo}\n\n✨ ${item.titulo}\n💰 Por apenas ${item.preco} (Frete Grátis ⚡)\n\n👉 Link oficial na loja: ${item.link}`;
    navigator.clipboard.writeText(texto);
    setCopiadoId(item.id);
    setTimeout(() => setCopiadoId(''), 3000);
  };

  // ==========================================================
  // FILTRAGEM E ORDENAÇÃO DOS DEPARTAMENTOS
  // ==========================================================
  const termoLimpo = buscaCodigo.trim().replace(/^#/, '').toLowerCase();

  const verificarFaixaPreco = (preco: number, faixa: FiltroFaixaPreco): boolean => {
    if (faixa === 'todos') return true;
    if (faixa === 'ate-50') return preco <= 50;
    if (faixa === '50-a-100') return preco > 50 && preco <= 100;
    if (faixa === '100-a-200') return preco > 100 && preco <= 200;
    if (faixa === 'acima-100') return preco > 100;
    if (faixa === 'acima-200') return preco > 200;
    return true;
  };

  const matchFiltrosGlobais = (item: ProdutoAfiliado): boolean => {
    const matchLoja = filtroLojaGlobal === 'todas' || item.loja === filtroLojaGlobal;
    const matchPrecoGlobal = verificarFaixaPreco(item.precoNumerico, filtroPrecoGlobal);
    const pctDesconto = parseInt((item.desconto || '').replace(/\D/g, ''), 10) || 0;
    const matchDestaque =
      filtroDestaqueGlobal === 'todos' ||
      (filtroDestaqueGlobal === 'em-alta' && item.emAlta) ||
      (filtroDestaqueGlobal === 'super-desconto' && pctDesconto >= 30);
    return matchLoja && matchPrecoGlobal && matchDestaque;
  };

  const ordenarLista = (lista: ProdutoAfiliado[]) => {
    return [...lista].sort((a, b) => {
      if (ordenacao === 'menor-preco') return a.precoNumerico - b.precoNumerico;
      if (ordenacao === 'maior-preco') return b.precoNumerico - a.precoNumerico;
      return 0;
    });
  };

  // Verifica se o item bate com um filtro de categoria (incluindo Natal e Ano Novo)
  const matchFiltroCategoriaOuFesta = (item: ProdutoAfiliado, filtro: string, valorTodos: string) => {
    if (filtro === valorTodos) return true;
    if (item.categoria === filtro || item.genero === filtro) return true;
    if (filtro === 'Natal') {
      return (
        item.categoria === 'Natal' ||
        item.ocasiao === 'Natal' ||
        item.ocasiao === 'Ambas' ||
        item.titulo.toLowerCase().includes('natal')
      );
    }
    if (filtro === 'Ano Novo' || filtro === 'Réveillon') {
      const t = item.titulo.toLowerCase();
      return (
        item.categoria === 'Ano Novo' ||
        item.categoria === 'Réveillon' ||
        item.ocasiao === 'Réveillon' ||
        item.ocasiao === 'Ambas' ||
        t.includes('ano novo') ||
        t.includes('réveillon') ||
        t.includes('reveillon')
      );
    }
    return false;
  };

  const looksFiltrados = ordenarLista(
    catalogo.filter((item) => {
      if (item.departamento !== 'looks') return false;
      if (!matchFiltrosGlobais(item)) return false;
      const matchBusca =
        termoLimpo === '' ||
        item.codigo.toLowerCase().includes(termoLimpo) ||
        item.titulo.toLowerCase().includes(termoLimpo) ||
        item.categoria.toLowerCase().includes(termoLimpo);
      const matchCategoria = matchFiltroCategoriaOuFesta(item, categoriaLookAtiva, 'Todos');
      const matchPreco = verificarFaixaPreco(item.precoNumerico, faixaPrecoLook);
      return matchBusca && matchCategoria && matchPreco;
    })
  );

  const decoracoesFiltradas = ordenarLista(
    catalogo.filter((item) => {
      if (item.departamento !== 'decoracao') return false;
      if (!matchFiltrosGlobais(item)) return false;
      const matchBusca =
        termoLimpo === '' ||
        item.codigo.toLowerCase().includes(termoLimpo) ||
        item.titulo.toLowerCase().includes(termoLimpo) ||
        item.categoria.toLowerCase().includes(termoLimpo);
      const matchSub = matchFiltroCategoriaOuFesta(item, subcategoriaDeco, 'Todas');
      const matchAmbiente =
        ambienteDeco === 'Todos Ambientes' || item.ambiente === ambienteDeco;
      const matchPreco = verificarFaixaPreco(item.precoNumerico, faixaPrecoDeco);
      return matchBusca && matchSub && matchAmbiente && matchPreco;
    })
  );

  const tecnologiaFiltrada = ordenarLista(
    catalogo.filter((item) => {
      if (item.departamento !== 'tecnologia') return false;
      if (!matchFiltrosGlobais(item)) return false;
      const matchBusca =
        termoLimpo === '' ||
        item.codigo.toLowerCase().includes(termoLimpo) ||
        item.titulo.toLowerCase().includes(termoLimpo) ||
        item.categoria.toLowerCase().includes(termoLimpo);
      const matchSub = matchFiltroCategoriaOuFesta(item, subcategoriaTech, 'Todas');
      const matchPreco = verificarFaixaPreco(item.precoNumerico, faixaPrecoTech);
      return matchBusca && matchSub && matchPreco;
    })
  );

  const favoritosFiltrados = ordenarLista(
    catalogo.filter((item) => favoritosIds.includes(item.id) && matchFiltrosGlobais(item))
  );

  // Renderizador do Card Híbrido (Com botões de Editar e Excluir que SÓ aparecem para o Admin)
  const renderCardProduto = (item: ProdutoAfiliado, isPreview = false) => {
    const isFavorito = favoritosIds.includes(item.id);
    const msgWhats = encodeURIComponent(
      `Olha esse achadinho que encontrei na vitrine! ${item.titulo} por ${item.preco}: ${item.link}`
    );

    return (
      <div
        key={item.id}
        className="group relative flex flex-col bg-white rounded-xl shadow-[0_1px_3px_rgba(0,0,0,0.06)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.09)] border border-slate-200/70 hover:border-slate-300 transition-all duration-200 overflow-hidden"
      >
        {/* BARRA DE AÇÃO RÁPIDA DIRETO NO CARD (SÓ APARECE PARA VOCÊ QUANDO LOGADO) */}
        {adminAutenticado && !isPreview && (
          <div className="bg-slate-900/95 text-white px-2 py-1 flex items-center justify-between gap-1 text-[10px] font-medium border-b border-slate-800">
            <button
              type="button"
              onClick={(e) => iniciarEdicaoProduto(e, item)}
              className="flex-1 bg-white/10 hover:bg-white/20 active:scale-[0.98] text-white py-1 px-1.5 rounded-md flex items-center justify-center gap-1 cursor-pointer transition-all"
              title="Alterar link, preço ou foto deste produto"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              <span>Editar</span>
            </button>
            <button
              type="button"
              onClick={(e) => handleExcluirProduto(e, item.id, item.codigo)}
              className="bg-rose-500/20 hover:bg-rose-600 text-rose-200 hover:text-white py-1 px-1.5 rounded-md flex items-center justify-center gap-1 cursor-pointer transition-all"
              title="Excluir este produto da vitrine"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              <span>Excluir</span>
            </button>
          </div>
        )}

        {/* Link do Produto */}
        <a
          href={item.link}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-col flex-1"
        >
          {/* Imagem 1:1 (Compacta e proporcional, padrão marketplace) */}
          <div className="relative w-full aspect-square bg-slate-50 overflow-hidden">
            <img
              src={item.imagem}
              alt={item.titulo}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
              loading="lazy"
            />

            {/* Botão de Favoritar (Coração Minimalista com Glassmorphism) */}
            {!isPreview && (
              <button
                type="button"
                onClick={(e) => toggleFavorito(e, item.id)}
                aria-label="Salvar nos Favoritos"
                className={`absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center backdrop-blur-md border transition-all duration-150 active:scale-90 cursor-pointer ${isFavorito
                    ? 'bg-white border-rose-200 text-rose-500 shadow-xs'
                    : 'bg-white/80 hover:bg-white border-white/60 text-slate-600 hover:text-rose-500 shadow-2xs'
                  }`}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-3.5 w-3.5"
                  fill={isFavorito ? 'currentColor' : 'none'}
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                  />
                </svg>
              </button>
            )}

            {/* Tag Em Alta */}
            {item.emAlta && (
              <span className="absolute bottom-1.5 left-1.5 bg-[#EE4D2D]/95 backdrop-blur-xs text-white text-[9px] font-semibold px-1.5 py-0.5 rounded-sm tracking-tight shadow-xs flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-300 animate-pulse" />
                Em alta
              </span>
            )}
          </div>

          {/* Corpo do Card */}
          <div className="flex flex-col flex-1 justify-between p-2.5">
            <div>
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="inline-block text-[9px] font-medium text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded truncate max-w-[65%]">
                  {item.categoria}
                </span>
                <span className="text-[9px] font-medium text-slate-400 shrink-0">
                  {item.loja}
                </span>
              </div>

              <h3 className="text-xs text-slate-700 font-normal line-clamp-2 leading-snug min-h-[2rem] group-hover:text-slate-900 transition-colors">
                {item.titulo}
              </h3>

              {item.precoAntigo && (
                <p className="mt-1.5 text-[10px] text-slate-400 line-through leading-none">
                  {item.precoAntigo}
                </p>
              )}

              <div className="mt-1 flex items-baseline gap-1 flex-wrap">
                <p className="text-sm sm:text-[15px] font-bold text-slate-900 leading-none tracking-tight">
                  {item.preco}
                </p>
                {item.desconto && (
                  <span className="text-[9px] font-semibold text-[#00A650] bg-[#00A650]/10 px-1 py-0.5 rounded">
                    {item.desconto}
                  </span>
                )}
              </div>

              <div className="mt-1 flex items-center justify-between text-[10px]">
                <span className="font-semibold text-[#00A650] flex items-center gap-1">
                  Frete grátis
                </span>
                <span className="text-[10px] text-slate-400 hidden sm:inline">
                  ★ {item.avaliacao}
                </span>
              </div>

              <p className="mt-0.5 text-[9px] text-slate-400 truncate">{item.vendidos}</p>
            </div>
          </div>
        </a>

        {/* Botões de Ação na Base: Design Orgânico e Nativo de E-commerce */}
        <div className="px-2.5 pb-2.5 pt-0 flex items-center gap-1.5">
          <a
            href={item.link}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 bg-slate-900 hover:bg-[#EE4D2D] active:scale-[0.98] text-white text-[11px] font-medium py-2 px-2 rounded-lg flex items-center justify-center gap-1 transition-all duration-200 shadow-2xs"
          >
            <span>Ver na loja</span>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-3 w-3 shrink-0 opacity-80 group-hover:translate-x-0.5 transition-transform"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M14 5l7 7m0 0l-7 7m7-7H3"
              />
            </svg>
          </a>

          <a
            href={`https://api.whatsapp.com/send?text=${msgWhats}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Compartilhar no WhatsApp"
            title="Enviar no WhatsApp"
            className="w-8 h-8 bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-600 border border-slate-200/80 hover:border-emerald-200 rounded-lg flex items-center justify-center shrink-0 transition-all active:scale-95"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-3.5 w-3.5 fill-current"
              viewBox="0 0 24 24"
            >
              <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86s.275.072.376-.043c.101-.116.433-.506.549-.68.116-.173.231-.145.39-.086s1.011.477 1.184.564.289.13.332.202c.045.072.045.419-.099.824z" />
            </svg>
          </a>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-100 text-gray-900">
      {/* =================================================================== */}
      {/* BARRA FLUTUANTE EXCLUSIVA DO PROPRIETÁRIO (SÓ APARECE PARA VOCÊ!)   */}
      {/* =================================================================== */}
      {adminAutenticado && (
        <div className="bg-gray-900 text-white px-3 sm:px-6 py-2 text-xs border-b border-gray-800">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="bg-amber-400 text-slate-900 font-extrabold px-2 py-0.5 rounded-xs text-[10px] uppercase">
                👑 Modo Proprietário (Só você vê)
              </span>
              {bancoPersistente === false && (
                <span
                  className="bg-red-600 text-white font-bold px-2 py-0.5 rounded-xs text-[10px]"
                  title="Configure SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY para salvar de forma permanente"
                >
                  ⚠️ Banco não configurado — alterações só locais
                </span>
              )}
              {bancoPersistente === true && !statusSalvamento && (
                <span className="text-green-400 font-semibold">🗄️ Banco de dados conectado</span>
              )}
              {statusSalvamento && (
                <span
                  className={`font-bold ${statusSalvamento.startsWith('❌') || statusSalvamento.startsWith('🔒')
                      ? 'text-red-300'
                      : 'text-green-400'
                    }`}
                >
                  {statusSalvamento}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {ultimoExcluido && (
                <button
                  type="button"
                  onClick={handleDesfazerExclusao}
                  className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-900 text-xs font-bold flex items-center gap-1 transition-all cursor-pointer shadow-2xs"
                >
                  <span>↩ Desfazer exclusão (#{ultimoExcluido.codigo})</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  cancelarEdicao();
                  setSecaoAtiva('admin');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer ${secaoAtiva === 'admin'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'bg-white/10 hover:bg-white/20 text-white'
                  }`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                <span>Novo link / Filtros</span>
              </button>

              {secaoAtiva === 'admin' && (
                <button
                  type="button"
                  onClick={() => setSecaoAtiva('tudo')}
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition-all cursor-pointer"
                >
                  Ver vitrine
                </button>
              )}

              <button
                type="button"
                onClick={handleSairAdmin}
                className="px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 text-xs font-medium transition-all cursor-pointer"
                title="Sai do modo proprietário neste aparelho (digite #admin na busca para entrar de novo)"
              >
                Sair
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL SECRETO DE PIN (SÓ ABRE QUANDO VOCÊ ATIVA O ATALHO SECRETO) */}
      {modalPinAberto && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg max-w-sm w-full p-6 text-center relative">
            <button
              type="button"
              onClick={() => setModalPinAberto(false)}
              className="absolute top-3 right-3 text-gray-400 hover:text-gray-700 font-bold text-sm cursor-pointer"
            >
              ✕
            </button>
            <div className="w-12 h-12 rounded-full bg-slate-900 text-amber-400 flex items-center justify-center mx-auto mb-3 text-xl font-bold">
              🔒
            </div>
            <h2 className="text-base font-extrabold text-gray-900">
              Acesso Exclusivo do Proprietário
            </h2>
            <p className="text-xs text-gray-500 mt-1">
              Digite sua senha para liberar a adição, edição e exclusão de links neste dispositivo.
            </p>
            <form onSubmit={handleLoginAdmin} className="mt-4 space-y-3">
              <input
                type="password"
                autoFocus
                value={pinDigitado}
                onChange={(e) => setPinDigitado(e.target.value)}
                placeholder="Sua senha de proprietário"
                className="w-full text-center text-base font-bold tracking-widest border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:border-[#EE4D2D]"
              />
              {erroPin && <p className="text-xs text-red-600 font-semibold">{erroPin}</p>}
              <button
                type="submit"
                className="w-full bg-[#EE4D2D] hover:bg-[#d84325] text-white font-bold text-sm py-2.5 rounded-lg cursor-pointer"
              >
                Liberar Modo Proprietário
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Cabeçalho Responsivo (Identidade Própria Vitrine Achados) */}
      <header className="sticky top-0 z-30 w-full bg-slate-900 text-white shadow-sm border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 sm:py-3.5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2.5 md:gap-6">
            {/* Marca (Clicar 5x ativa o modo secreto do dono) */}
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={handleCliqueLogo}
                className="flex items-center gap-2.5 text-left cursor-pointer select-none"
              >
                <span className="inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-[#EE4D2D] to-amber-500 text-white font-black text-sm sm:text-base shadow-xs">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4 w-4 sm:h-5 sm:w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2.2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                    />
                  </svg>
                </span>
                <div>
                  <span className="block text-sm sm:text-base font-extrabold tracking-tight text-white leading-none">
                    ACHADOS MERCADO
                  </span>
                  <span className="block text-[11px] text-slate-300 font-medium mt-0.5">
                    achadosmercado.com • Moda, Casa &amp; Tech
                  </span>
                </div>
              </button>

              {/* Botões Rápidos no Mobile (Sem botão Admin visível para clientes!) */}
              <div className="flex md:hidden items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSecaoAtiva('favoritos')}
                  className="relative p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-rose-400 border border-white/10"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5 fill-current"
                    viewBox="0 0 24 24"
                  >
                    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                  </svg>
                  {favoritosIds.length > 0 && (
                    <span className="absolute -top-1 -right-1 bg-[#EE4D2D] text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                      {favoritosIds.length}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Barra de Pesquisa Embutida */}
            <div className="relative flex items-center w-full md:max-w-xl lg:max-w-2xl bg-white rounded-full shadow-xs px-4 py-2 sm:py-2.5 focus-within:ring-2 focus-within:ring-[#EE4D2D]/60 transition-shadow">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4 sm:h-5 sm:w-5 text-slate-400 mr-2.5 shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 104.5 4.5a7.5 7.5 0 0012.15 12.15z"
                />
              </svg>

              <input
                type="text"
                value={buscaCodigo}
                onChange={(e) => handleBuscaChange(e.target.value)}
                placeholder={
                  adminAutenticado
                    ? 'Buscar produto ou código (ex: 012)'
                    : 'Buscar produtos (ex: vestido, led, fone...)'
                }
                className="w-full bg-transparent text-sm sm:text-base text-slate-800 placeholder-slate-400 focus:outline-none"
              />

              {buscaCodigo && (
                <button
                  type="button"
                  onClick={() => setBuscaCodigo('')}
                  aria-label="Limpar busca"
                  className="text-xs sm:text-sm text-slate-400 hover:text-slate-700 ml-2 font-bold px-1.5 py-0.5 rounded-full hover:bg-slate-100 cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Botões Desktop para Clientes: Frete Grátis + Favoritos */}
            <div className="hidden md:flex items-center gap-2.5 shrink-0">
              <div className="flex items-center gap-1.5 bg-white/10 border border-white/10 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-200">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span>Curadoria diária</span>
              </div>

              <button
                type="button"
                onClick={() => setSecaoAtiva('favoritos')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all active:scale-[0.98] cursor-pointer ${secaoAtiva === 'favoritos'
                    ? 'bg-[#EE4D2D] text-white shadow-xs'
                    : 'bg-white/10 hover:bg-white/20 text-white border border-white/15'
                  }`}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className={`h-3.5 w-3.5 ${secaoAtiva === 'favoritos' ? 'text-white fill-current' : 'text-rose-400'}`}
                  fill={secaoAtiva === 'favoritos' ? 'currentColor' : 'none'}
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                  />
                </svg>
                <span>Salvos</span>
                {favoritosIds.length > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] bg-white/20">
                    {favoritosIds.length}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Barra de Departamentos — Estilo Segmented / E-commerce Limpo */}
      <div className="w-full bg-white border-b border-slate-200/80 sticky top-[93px] md:top-[64px] z-20">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide">
            {(
              [
                {
                  id: 'tudo',
                  label: 'Todos',
                  count: looksFiltrados.length + decoracoesFiltradas.length + tecnologiaFiltrada.length,
                },
                { id: 'looks', label: 'Moda', count: looksFiltrados.length },
                { id: 'decoracao', label: 'Decoração', count: decoracoesFiltradas.length },
                { id: 'tecnologia', label: 'Tecnologia', count: tecnologiaFiltrada.length },
                { id: 'favoritos', label: 'Salvos', count: favoritosIds.length },
              ] as const
            ).map((aba) => {
              const ativo = secaoAtiva === aba.id;
              return (
                <button
                  key={aba.id}
                  type="button"
                  onClick={() => setSecaoAtiva(aba.id)}
                  className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs sm:text-[13px] font-medium flex items-center gap-1.5 transition-all duration-150 active:scale-[0.98] cursor-pointer ${ativo
                      ? 'bg-slate-900 text-white shadow-2xs'
                      : 'bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                >
                  <span>{aba.label}</span>
                  <span
                    className={`text-[11px] px-1.5 py-0.2 rounded-md font-semibold ${ativo ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-500'
                      }`}
                  >
                    {aba.count}
                  </span>
                </button>
              );
            })}

            {/* ABA DE GERENCIAR SÓ APARECE SE FOR VOCÊ (ADMIN AUTENTICADO) */}
            {adminAutenticado && (
              <button
                type="button"
                onClick={() => setSecaoAtiva('admin')}
                className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs sm:text-[13px] font-medium flex items-center gap-1.5 border transition-all active:scale-[0.98] cursor-pointer ${secaoAtiva === 'admin'
                    ? 'bg-[#EE4D2D] text-white border-[#EE4D2D] shadow-2xs'
                    : 'bg-orange-50/70 text-[#EE4D2D] border-orange-200/80 hover:bg-orange-100/70'
                  }`}
              >
                <span>Gerenciar links</span>
              </button>
            )}
          </div>

          {secaoAtiva !== 'admin' && (
            <div className="flex items-center justify-between sm:justify-end gap-2 text-xs text-slate-500 flex-wrap">
              <select
                aria-label="Filtrar por loja"
                value={filtroLojaGlobal}
                onChange={(e) => setFiltroLojaGlobal(e.target.value as FiltroLojaGlobal)}
                className="bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-medium focus:outline-none focus:border-slate-400 transition-colors cursor-pointer"
              >
                <option value="todas">Todas as lojas</option>
                <option value="Mercado Livre">Mercado Livre</option>
                <option value="Shopee">Shopee</option>
              </select>

              <select
                aria-label="Filtrar por faixa de preço"
                value={filtroPrecoGlobal}
                onChange={(e) => setFiltroPrecoGlobal(e.target.value as FiltroFaixaPreco)}
                className="bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-medium focus:outline-none focus:border-slate-400 transition-colors cursor-pointer"
              >
                <option value="todos">Qualquer preço</option>
                <option value="ate-50">Até R$ 50</option>
                <option value="50-a-100">De R$ 50 a R$ 100</option>
                <option value="acima-100">Acima de R$ 100</option>
              </select>

              <select
                aria-label="Filtrar por destaques"
                value={filtroDestaqueGlobal}
                onChange={(e) => setFiltroDestaqueGlobal(e.target.value as FiltroDestaqueGlobal)}
                className="bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-medium focus:outline-none focus:border-slate-400 transition-colors cursor-pointer"
              >
                <option value="todos">Todos os itens</option>
                <option value="em-alta">🔥 Só Em Alta</option>
                <option value="super-desconto">🏷️ Desconto +30%</option>
              </select>

              <select
                id="ordenar"
                aria-label="Ordenar por"
                value={ordenacao}
                onChange={(e) => setOrdenacao(e.target.value as Ordenacao)}
                className="bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-medium focus:outline-none focus:border-slate-400 transition-colors cursor-pointer"
              >
                <option value="relevancia">Mais relevantes</option>
                <option value="menor-preco">Menor preço</option>
                <option value="maior-preco">Maior preço</option>
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Conteúdo Principal */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-10">
        {carregandoCatalogo && (
          <div className="text-center py-4 text-xs text-gray-500">
            Carregando catálogo atualizado...
          </div>
        )}

        {/* ========================================================= */}
        {/* ABA EXCLUSIVA DO PROPRIETÁRIO (SÓ APARECE PARA VOCÊ)      */}
        {/* ========================================================= */}
        {secaoAtiva === 'admin' && adminAutenticado && (
          <section className="max-w-5xl mx-auto space-y-8">
            {/* Cabeçalho do Painel Admin */}
            <div className="bg-slate-900 text-white rounded-xl p-4 sm:p-6 shadow-xs border border-slate-800 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap mb-1.5">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider bg-amber-400/15 text-amber-300 border border-amber-400/30 px-2.5 py-0.5 rounded-md">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                      Painel do Proprietário
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 px-2.5 py-0.5 rounded-md">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      {supabaseConectado
                        ? 'Supabase PostgreSQL + Nuvem Ativos'
                        : 'Banco em Nuvem Ativo (Sincronização Global)'}
                    </span>
                  </div>
                  <h1 className="text-lg sm:text-2xl font-bold tracking-tight">
                    {idEmEdicao
                      ? `Editando Produto #${novoCodigo}`
                      : 'Adicionar Novo Link Afiliado'}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
                    Tudo que você adicionar, editar ou excluir aqui fica salvo no banco de dados e aparece para todas as pessoas que entrarem no site.
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap self-start sm:self-center">
                  <button
                    type="button"
                    onClick={() => setMostrarConfigSupabase((v) => !v)}
                    className="px-3 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-xs font-semibold transition-all duration-150 cursor-pointer"
                  >
                    {mostrarConfigSupabase ? 'Fechar config. Supabase' : '🗄️ Configurar Supabase'}
                  </button>
                  {idEmEdicao && (
                    <button
                      type="button"
                      onClick={cancelarEdicao}
                      className="px-3.5 py-2 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 text-amber-300 border border-amber-400/30 text-xs font-semibold transition-all duration-150 active:scale-[0.98] cursor-pointer"
                    >
                      Cancelar edição
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSecaoAtiva('tudo')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-white border border-white/15 text-xs font-medium transition-all duration-150 active:scale-[0.98] cursor-pointer"
                  >
                    <svg className="w-3.5 h-3.5 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                    </svg>
                    <span>Voltar para a vitrine</span>
                  </button>
                </div>
              </div>

              {/* Painel Opcional de Conexão Direta com seu Projeto Supabase */}
              {mostrarConfigSupabase && (
                <form
                  onSubmit={handleSalvarConfigSupabase}
                  className="bg-slate-800/90 border border-slate-700 rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs sm:text-sm font-bold text-emerald-300">
                      🗄️ Conectar seu Projeto Supabase (PostgreSQL)
                    </h3>
                    <span className="text-[11px] text-slate-400">
                      O banco em nuvem integrado já está salvando tudo automaticamente! Use abaixo se quiser espelhar também no seu próprio projeto Supabase.
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                        Project URL (SUPABASE_URL)
                      </label>
                      <input
                        type="text"
                        value={inputSupabaseUrl}
                        onChange={(e) => setInputSupabaseUrl(e.target.value)}
                        placeholder="https://seu-projeto.supabase.co"
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-400"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                        API Key (service_role ou anon)
                      </label>
                      <input
                        type="password"
                        value={inputSupabaseKey}
                        onChange={(e) => setInputSupabaseKey(e.target.value)}
                        placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-400"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <p className="text-[11px] text-slate-400">
                      Dica: Execute o arquivo <code className="text-amber-300">supabase/schema.sql</code> no SQL Editor do Supabase antes de conectar.
                    </p>
                    <button
                      type="submit"
                      disabled={salvandoSupabase}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-4 py-2 rounded-lg cursor-pointer shrink-0"
                    >
                      {salvandoSupabase ? 'Conectando...' : 'Salvar e Sincronizar Supabase'}
                    </button>
                  </div>
                </form>
              )}
            </div>

            {mensagemSucesso && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-950 rounded-xl p-4 text-xs sm:text-sm font-semibold flex items-center justify-between shadow-2xs">
                <span className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                  {mensagemSucesso}
                </span>
                <button
                  type="button"
                  onClick={() => setSecaoAtiva('tudo')}
                  className="bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 cursor-pointer shrink-0"
                >
                  Ver na vitrine →
                </button>
              </div>
            )}

            {/* IMPORTAÇÃO AUTOMÁTICA EM MASSA (COLE VÁRIOS LINKS E PUBLIQUE DE UMA VEZ) */}
            {!idEmEdicao && (
              <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-xl shadow-xs border border-slate-700 p-4 sm:p-6 space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider bg-[#EE4D2D]/20 text-orange-300 border border-[#EE4D2D]/40 px-2.5 py-0.5 rounded-md mb-1">
                      ⚡ Modo Automático (Recomendado)
                    </span>
                    <h2 className="text-base sm:text-lg font-bold tracking-tight">
                      Adicionar 1 ou Vários Produtos Só Colando os Links
                    </h2>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Cole seus links do Mercado Livre (<code className="text-amber-300">meli.la/...</code>) ou textos compartilhados do app — um por linha. O site puxa foto, título, preço, desconto e categoria sozinho e já salva no banco!
                    </p>
                  </div>
                </div>

                <textarea
                  rows={3}
                  value={textoLinksMassa}
                  onChange={(e) => setTextoLinksMassa(e.target.value)}
                  placeholder={`Cole um ou vários links aqui (um por linha), por exemplo:\nhttps://meli.la/13z6Wtc\nhttps://meli.la/2j5P668`}
                  className="w-full bg-slate-950/70 border border-slate-700 rounded-lg px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#EE4D2D] transition-colors"
                />

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <select
                      aria-label="Departamento da importação em massa"
                      value={deptoMassa}
                      onChange={(e) => {
                        setDeptoMassa(e.target.value as 'auto' | DepartamentoProduto);
                        setCategoriaMassa('');
                      }}
                      className="bg-slate-800 border border-slate-700 text-slate-100 rounded-lg px-2.5 py-2 text-xs font-medium cursor-pointer"
                    >
                      <option value="auto">✨ Categoria automática</option>
                      <option value="looks">Colocar tudo em Moda</option>
                      <option value="decoracao">Colocar tudo em Decoração</option>
                      <option value="tecnologia">Colocar tudo em Tecnologia</option>
                    </select>

                    {deptoMassa !== 'auto' && (
                      <select
                        aria-label="Filtro específico da importação em massa"
                        value={categoriaMassa}
                        onChange={(e) => setCategoriaMassa(e.target.value)}
                        className="bg-slate-800 border border-slate-700 text-slate-100 rounded-lg px-2.5 py-2 text-xs font-medium cursor-pointer"
                      >
                        <option value="">Filtro automático</option>
                        {(deptoMassa === 'looks'
                          ? CATEGORIAS_LOOKS.filter((c) => c !== 'Todos')
                          : deptoMassa === 'decoracao'
                          ? SUBCATEGORIAS_DECORACAO.filter((c) => c !== 'Todas')
                          : SUBCATEGORIAS_TECNOLOGIA.filter((c) => c !== 'Todas')
                        ).map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={importandoMassa || !textoLinksMassa.trim()}
                    onClick={handleImportarEmMassa}
                    className="bg-[#EE4D2D] hover:bg-[#d84325] disabled:opacity-50 active:scale-[0.98] text-white font-semibold text-xs sm:text-sm py-2.5 px-5 rounded-lg shadow-xs transition-all cursor-pointer flex items-center justify-center gap-2 shrink-0"
                  >
                    <span>
                      {importandoMassa
                        ? 'Puxando e publicando...'
                        : '⚡ Puxar e Publicar Automaticamente'}
                    </span>
                  </button>
                </div>

                {resultadosMassa.length > 0 && (
                  <div className="bg-slate-950/60 border border-slate-700/80 rounded-lg p-3 space-y-1.5 max-h-48 overflow-y-auto text-xs">
                    {resultadosMassa.map((r, i) => (
                      <div key={`${r.url}-${i}`} className="flex items-start justify-between gap-2 border-b border-slate-800/80 last:border-0 pb-1.5 last:pb-0">
                        <div className="min-w-0">
                          <span className="font-semibold">
                            {r.status === 'publicado'
                              ? '✅'
                              : r.status === 'duplicado'
                              ? '⏭️'
                              : '⚠️'}{' '}
                            {r.titulo || r.url}
                          </span>
                          <p className="text-[11px] text-slate-400 truncate">{r.mensagem}</p>
                        </div>
                        {r.preco && (
                          <span className="text-emerald-400 font-bold shrink-0">{r.preco}</span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Formulário Inteligente + Pré-visualização */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <form
                onSubmit={handleSalvarProduto}
                className="lg:col-span-2 bg-white rounded-xl shadow-xs border border-slate-200/90 p-4 sm:p-6 space-y-4"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h2 className="text-sm sm:text-base font-bold text-slate-900">
                    {idEmEdicao ? '1. Alterar Dados e Link' : '1. Adicionar 1 Link (com Auto-Preenchimento)'}
                  </h2>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/70 px-3 py-1 rounded-lg transition-colors cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoClassificar}
                      onChange={(e) => setAutoClassificar(e.target.checked)}
                      className="accent-slate-900 rounded-xs"
                    />
                    <span>Auto-detectar categoria</span>
                  </label>
                </div>

                {/* Seu Link de Afiliado em Destaque no Topo + Botão Mágico */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Seu Link de Afiliado (Mercado Livre / Shopee) * — cole e já puxamos foto, título e preço!
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      required
                      value={novoLink}
                      onChange={(e) => handleLinkChange(e.target.value)}
                      onPaste={(e) => {
                        if (idEmEdicao) return;
                        const colado = e.clipboardData.getData('text');
                        if (colado && /https?:\/\//i.test(colado)) {
                          e.preventDefault();
                          handleLinkChange(colado);
                          void puxarDadosDoLink(colado);
                        }
                      }}
                      placeholder="Cole aqui o link (https://meli.la/...) que os dados preenchem sozinhos!"
                      className="flex-1 border border-slate-300 bg-slate-50/50 rounded-lg px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:bg-white focus:border-slate-900 transition-colors"
                    />
                    <button
                      type="button"
                      disabled={importandoLink || !novoLink.trim()}
                      onClick={() => puxarDadosDoLink()}
                      className="px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-[#EE4D2D] disabled:opacity-50 text-white text-xs font-semibold transition-all cursor-pointer shrink-0 flex items-center justify-center gap-1.5"
                    >
                      <span>{importandoLink ? 'Buscando...' : '✨ Puxar dados'}</span>
                    </button>
                  </div>
                  {avisoImportacao && (
                    <p className="mt-1.5 text-xs font-medium text-slate-600">{avisoImportacao}</p>
                  )}
                </div>

                {/* Título */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Título do Produto *
                  </label>
                  <input
                    type="text"
                    required
                    value={novoTitulo}
                    onChange={(e) => handleTituloChange(e.target.value)}
                    placeholder="Ex: Vestido Longo Vermelho Natal, Camisa Masculina Linho, Caixa de Som Bluetooth..."
                    className="w-full border border-slate-300 rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:border-slate-900 transition-colors"
                  />
                </div>

                {/* Preços e Código */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Preço em Oferta (R$) *
                    </label>
                    <input
                      type="text"
                      required
                      value={novoPreco}
                      onChange={(e) => setNovoPreco(e.target.value)}
                      placeholder="Ex: 129,90"
                      className="w-full border border-slate-300 rounded-lg px-3.5 py-2 text-sm font-bold text-slate-900 focus:outline-none focus:border-slate-900 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Preço Antigo (Opcional)
                    </label>
                    <input
                      type="text"
                      value={novoPrecoAntigo}
                      onChange={(e) => setNovoPrecoAntigo(e.target.value)}
                      placeholder="Ex: 179,90"
                      className="w-full border border-slate-300 rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:border-slate-900 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Código Interno (# — só no modo admin) *
                    </label>
                    <input
                      type="text"
                      required
                      value={novoCodigo}
                      onChange={(e) => setNovoCodigo(e.target.value)}
                      placeholder="Ex: 009"
                      className="w-full border border-slate-300 rounded-lg px-3.5 py-2 text-sm font-bold focus:outline-none focus:border-slate-900 transition-colors"
                    />
                  </div>
                </div>

                {/* Link da Foto + Detalhes Extras */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Link da Imagem do Produto (URL)
                    </label>
                    <input
                      type="text"
                      value={novaImagem}
                      onChange={(e) => setNovaImagem(e.target.value)}
                      placeholder="Cole a URL da foto do produto (https://...)"
                      className="w-full border border-slate-300 rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:border-slate-900 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Destaque de Vendas
                    </label>
                    <input
                      type="text"
                      value={novoVendidos}
                      onChange={(e) => setNovoVendidos(e.target.value)}
                      placeholder="Ex: +1,2 mil vendidos"
                      className="w-full border border-slate-300 rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:border-slate-900 transition-colors"
                    />
                  </div>
                </div>

                {/* Classificação Automática + Novos Filtros */}
                <div className="pt-3 border-t border-slate-100">
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                      2. Categoria e Filtros no Site {idEmEdicao ? '(Salva Automaticamente ao Alterar!)' : '(Separado Automaticamente)'}
                    </h3>
                    {idEmEdicao && (
                      <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                        ⚡ Auto-Save Ativo
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2 mb-3 bg-slate-100 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => {
                        setNovoDepartamento('looks');
                        setNovaCategoria(CATEGORIAS_LOOKS.find((c) => c !== 'Todos') || novoGenero);
                      }}
                      className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all duration-150 cursor-pointer ${novoDepartamento === 'looks'
                          ? 'bg-slate-900 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                        }`}
                    >
                      Moda / Looks
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setNovoDepartamento('decoracao');
                        setNovaCategoria(
                          SUBCATEGORIAS_DECORACAO.find((c) => c !== 'Todas') || 'Árvores & Guirlandas'
                        );
                      }}
                      className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all duration-150 cursor-pointer ${novoDepartamento === 'decoracao'
                          ? 'bg-slate-900 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                        }`}
                    >
                      Decoração
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setNovoDepartamento('tecnologia');
                        setNovaCategoria(
                          SUBCATEGORIAS_TECNOLOGIA.find((c) => c !== 'Todas') ||
                          'Smartphones & Acessórios'
                        );
                      }}
                      className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all duration-150 cursor-pointer ${novoDepartamento === 'tecnologia'
                          ? 'bg-slate-900 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                        }`}
                    >
                      Tecnologia
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-lg border border-slate-200/80">
                    {novoDepartamento === 'looks' && (
                      <>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Filtro / Subcategoria de Moda:
                          </label>
                          <select
                            value={novaCategoria}
                            onChange={(e) => {
                              const val = e.target.value;
                              setNovaCategoria(val);
                              if (val === 'Feminino' || val === 'Masculino' || val === 'Unissex') {
                                setNovoGenero(val);
                              }
                            }}
                            className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-800"
                          >
                            {CATEGORIAS_LOOKS.filter((c) => c !== 'Todos').map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Gênero (Masculino / Feminino):
                          </label>
                          <select
                            value={novoGenero}
                            onChange={(e) => {
                              const g = e.target.value as GeneroLook;
                              setNovoGenero(g);
                            }}
                            className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-800"
                          >
                            <option value="Feminino">Feminino</option>
                            <option value="Masculino">Masculino</option>
                            <option value="Unissex">Unissex</option>
                          </select>
                        </div>
                      </>
                    )}

                    {novoDepartamento === 'decoracao' && (
                      <>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Categoria de Decoração:
                          </label>
                          <select
                            value={novaCategoria}
                            onChange={(e) => setNovaCategoria(e.target.value)}
                            className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-800"
                          >
                            {SUBCATEGORIAS_DECORACAO.filter((s) => s !== 'Todas').map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Ambiente:
                          </label>
                          <select
                            value={novoAmbiente}
                            onChange={(e) => setNovoAmbiente(e.target.value)}
                            className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-800"
                          >
                            {AMBIENTES_DECORACAO.filter((a) => a !== 'Todos Ambientes').map((a) => (
                              <option key={a} value={a}>
                                {a}
                              </option>
                            ))}
                          </select>
                        </div>
                      </>
                    )}

                    {novoDepartamento === 'tecnologia' && (
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Categoria de Tecnologia:
                        </label>
                        <select
                          value={novaCategoria}
                          onChange={(e) => setNovaCategoria(e.target.value)}
                          className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-800"
                        >
                          {SUBCATEGORIAS_TECNOLOGIA.filter((t) => t !== 'Todas').map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Loja do Link:
                      </label>
                      <select
                        value={novaLoja}
                        onChange={(e) =>
                          setNovaLoja(e.target.value as 'Shopee' | 'Mercado Livre' | 'Outra')
                        }
                        className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-800"
                      >
                        <option value="Shopee">Shopee</option>
                        <option value="Mercado Livre">Mercado Livre</option>
                        <option value="Outra">Outra Loja</option>
                      </select>
                    </div>

                    {/* Criação Rápida de Novo Filtro direto no Formulário */}
                    <div className="sm:col-span-3 pt-2 border-t border-slate-200/80">
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        ➕ Quer criar um novo filtro para{' '}
                        {novoDepartamento === 'looks'
                          ? 'Moda'
                          : novoDepartamento === 'decoracao'
                            ? 'Decoração'
                            : 'Tecnologia'}
                        ? (Já salva e seleciona na hora)
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={textoFiltroInline}
                          onChange={(e) => setTextoFiltroInline(e.target.value)}
                          placeholder="Ex: Fitness & Academia, Praia & Piscina, Jogos & Gamer, Cozinha..."
                          className="flex-1 bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-slate-900"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            if (!textoFiltroInline.trim()) return;
                            await adicionarFiltroPersonalizado(novoDepartamento, textoFiltroInline);
                            setTextoFiltroInline('');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-[#EE4D2D] text-white text-xs font-semibold transition-all cursor-pointer shrink-0"
                        >
                          + Criar e usar filtro
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-slate-900 hover:bg-[#EE4D2D] active:scale-[0.99] text-white font-semibold text-sm py-3 px-4 rounded-lg shadow-xs transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {idEmEdicao ? (
                    <>
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                      <span>Concluir Edição (Já salvo automaticamente!)</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                      </svg>
                      <span>Adicionar Produto ao Catálogo</span>
                    </>
                  )}
                </button>
              </form>

              {/* Pré-visualização do Card */}
              <div className="bg-white rounded-xl shadow-xs border border-slate-200/90 p-4 sm:p-5 flex flex-col items-center">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">
                  Pré-visualização Ao Vivo
                </span>

                <div className="w-full max-w-[195px]">
                  {renderCardProduto(
                    {
                      id: 'preview',
                      codigo: novoCodigo || '009',
                      titulo:
                        novoTitulo ||
                        'Título do seu produto aparecerá aqui em até duas linhas...',
                      preco:
                        precoAtualNum > 0
                          ? formatarMoeda(precoAtualNum)
                          : 'R$ 99,90',
                      precoNumerico: precoAtualNum || 99.9,
                      precoAntigo:
                        precoAntigoNum > 0 ? formatarMoeda(precoAntigoNum) : 'R$ 149,90',
                      desconto: descontoCalculado || '33% OFF',
                      departamento: novoDepartamento,
                      categoria: novaCategoria || novoGenero,
                      genero: novoDepartamento === 'looks' ? novoGenero : undefined,
                      ocasiao: novaOcasiao,
                      ambiente: novoAmbiente,
                      loja: novaLoja,
                      avaliacao: '4.9',
                      vendidos: novoVendidos || 'Novo na vitrine',
                      emAlta: true,
                      freteGratis: true,
                      imagem:
                        novaImagem ||
                        'https://images.unsplash.com/photo-1513297887119-d46091b24bfa?auto=format&fit=crop&w=700&q=80',
                      link: novoLink || '#',
                    },
                    true
                  )}
                </div>
              </div>
            </div>

            {/* GERENCIADOR DE FILTROS DA VITRINE (ADICIONAR / EXCLUIR COM AUTO-SAVE) */}
            <div className="bg-white rounded-xl shadow-xs border border-slate-200/90 p-4 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    🏷️ Configurar e Adicionar Novos Filtros da Vitrine (Salva Automaticamente)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Crie novos botões de filtro para Moda, Decoração, Tecnologia ou Ambientes. Tudo salva na hora no banco de dados.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={abaNovoFiltro}
                    onChange={(e) => setAbaNovoFiltro(e.target.value as keyof FiltrosCatalogoUI)}
                    className="bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                  >
                    <option value="looks">Moda / Looks</option>
                    <option value="decoracao">Decoração</option>
                    <option value="tecnologia">Tecnologia</option>
                    <option value="ambientes">Ambientes (Casa)</option>
                  </select>
                  <input
                    type="text"
                    value={textoNovoFiltro}
                    onChange={(e) => setTextoNovoFiltro(e.target.value)}
                    placeholder="Nome do novo filtro..."
                    className="border border-slate-300 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-slate-900"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      if (!textoNovoFiltro.trim()) return;
                      await adicionarFiltroPersonalizado(abaNovoFiltro, textoNovoFiltro);
                      setTextoNovoFiltro('');
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-[#EE4D2D] text-white text-xs font-semibold transition-all cursor-pointer shrink-0"
                  >
                    + Adicionar filtro
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {(
                  [
                    { chave: 'looks', titulo: 'Filtros de Moda', lista: filtrosCustom.looks },
                    { chave: 'decoracao', titulo: 'Filtros de Decoração', lista: filtrosCustom.decoracao },
                    { chave: 'tecnologia', titulo: 'Filtros de Tecnologia', lista: filtrosCustom.tecnologia },
                    { chave: 'ambientes', titulo: 'Filtros de Ambiente', lista: filtrosCustom.ambientes },
                  ] as const
                ).map((grupo) => (
                  <div
                    key={grupo.chave}
                    className="bg-slate-50/80 border border-slate-200/80 rounded-lg p-3 space-y-2"
                  >
                    <h3 className="text-xs font-bold text-slate-800">{grupo.titulo}</h3>
                    <div className="flex flex-wrap gap-1.5">
                      {grupo.lista.map((nome) => (
                        <span
                          key={nome}
                          className="inline-flex items-center gap-1 bg-white border border-slate-200 text-slate-700 text-[11px] font-medium px-2 py-0.5 rounded-md"
                        >
                          <span>{nome}</span>
                          <button
                            type="button"
                            onClick={() => removerFiltroPersonalizado(grupo.chave, nome)}
                            className="text-slate-400 hover:text-rose-600 font-bold ml-0.5 cursor-pointer"
                            title={`Remover filtro ${nome}`}
                          >
                            ✕
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Lista Completa para Editar ou Excluir Links (COM SALVAMENTO AUTOMÁTICO INLINE) */}
            <div className="bg-white rounded-xl shadow-xs border border-slate-200/90 p-4 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Gerenciar Todos os Seus Links ({catalogo.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Mude o filtro/categoria de qualquer produto abaixo e ele já salva automaticamente na hora, ou clique em &ldquo;Editar&rdquo; / &ldquo;Excluir&rdquo;.
                  </p>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {(['todos', 'looks', 'decoracao', 'tecnologia'] as const).map((dep) => (
                    <button
                      key={dep}
                      type="button"
                      onClick={() => setFiltroGerenciarDepto(dep)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all duration-150 cursor-pointer ${filtroGerenciarDepto === dep
                          ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                    >
                      {dep === 'todos'
                        ? 'Todos'
                        : dep === 'looks'
                          ? 'Moda'
                          : dep === 'decoracao'
                            ? 'Decoração'
                            : 'Tecnologia'}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={handleRestaurarPadrao}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 cursor-pointer"
                    title="Restaurar os 18 produtos iniciais de demonstração"
                  >
                    Restaurar exemplos
                  </button>

                  {catalogo.length > 0 && (
                    <button
                      type="button"
                      onClick={handleLimparTodos}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                      title="Apagar todos os produtos da vitrine de uma vez"
                    >
                      Limpar tudo
                    </button>
                  )}
                </div>
              </div>

              <div className="divide-y divide-slate-100 mt-2 max-h-[520px] overflow-y-auto">
                {catalogo
                  .filter(
                    (item) =>
                      filtroGerenciarDepto === 'todos' ||
                      item.departamento === filtroGerenciarDepto
                  )
                  .map((item) => {
                    const opcoesCatItem =
                      item.departamento === 'looks'
                        ? CATEGORIAS_LOOKS.filter((c) => c !== 'Todos')
                        : item.departamento === 'decoracao'
                          ? SUBCATEGORIAS_DECORACAO.filter((c) => c !== 'Todas')
                          : SUBCATEGORIAS_TECNOLOGIA.filter((c) => c !== 'Todas');

                    return (
                      <div
                        key={item.id}
                        className="py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={item.imagem}
                            alt={item.titulo}
                            className="w-11 h-14 object-cover rounded-md bg-slate-100 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-bold bg-slate-900 text-white px-1.5 py-0.5 rounded-xs">
                                #{item.codigo}
                              </span>
                              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                                {item.preco}
                              </span>

                              {/* Seletor Rápido de Departamento (Auto-Save ao mudar) */}
                              <select
                                aria-label="Departamento do produto"
                                value={item.departamento}
                                onChange={(e) => {
                                  const novoDep = e.target.value as DepartamentoProduto;
                                  const catPadrao =
                                    novoDep === 'looks'
                                      ? 'Feminino'
                                      : novoDep === 'decoracao'
                                        ? 'Árvores & Guirlandas'
                                        : 'Smartphones & Acessórios';
                                  atualizarCampoRapido(item, {
                                    departamento: novoDep,
                                    categoria: catPadrao,
                                  });
                                }}
                                className="bg-slate-100 hover:bg-slate-200/70 text-[11px] font-semibold text-slate-700 px-2 py-0.5 rounded-md border border-slate-200 cursor-pointer"
                              >
                                <option value="looks">MODA</option>
                                <option value="decoracao">DECORAÇÃO</option>
                                <option value="tecnologia">TECNOLOGIA</option>
                              </select>

                              {/* Seletor Rápido de Filtro / Categoria (Auto-Save ao mudar) */}
                              <select
                                aria-label="Filtro ou categoria do produto"
                                value={item.categoria}
                                onChange={(e) =>
                                  atualizarCampoRapido(item, { categoria: e.target.value })
                                }
                                className="bg-slate-100 hover:bg-slate-200/70 text-[11px] font-semibold text-slate-800 px-2 py-0.5 rounded-md border border-slate-200 cursor-pointer"
                              >
                                {!opcoesCatItem.includes(item.categoria) && (
                                  <option value={item.categoria}>{item.categoria}</option>
                                )}
                                {opcoesCatItem.map((op) => (
                                  <option key={op} value={op}>
                                    {op}
                                  </option>
                                ))}
                              </select>

                              {/* Seletor Rápido de Loja (Auto-Save ao mudar) */}
                              <select
                                aria-label="Loja do produto"
                                value={item.loja}
                                onChange={(e) =>
                                  atualizarCampoRapido(item, {
                                    loja: e.target.value as 'Shopee' | 'Mercado Livre' | 'Outra',
                                  })
                                }
                                className="bg-white text-[11px] font-medium text-slate-600 px-2 py-0.5 rounded-md border border-slate-200 cursor-pointer"
                              >
                                <option value="Mercado Livre">Mercado Livre</option>
                                <option value="Shopee">Shopee</option>
                                <option value="Outra">Outra</option>
                              </select>
                            </div>
                            <p className="text-xs sm:text-sm font-medium text-slate-800 truncate mt-1">
                              {item.titulo}
                            </p>
                            <p className="text-[11px] text-slate-400 truncate">{item.link}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 self-end lg:self-center">
                          <button
                            type="button"
                            onClick={() => copiarMensagemDivulgacao(item)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 active:scale-[0.98] px-2.5 py-1.5 rounded-lg border border-slate-200 transition-all duration-150 cursor-pointer"
                          >
                            {copiadoId === item.id ? 'Copiado!' : 'Copiar'}
                          </button>

                          <button
                            type="button"
                            onClick={(e) => iniciarEdicaoProduto(e, item)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 bg-white hover:bg-slate-900 hover:text-white hover:border-slate-900 active:scale-[0.98] px-2.5 py-1.5 rounded-lg border border-slate-200 transition-all duration-150 cursor-pointer"
                          >
                            Editar
                          </button>

                          <button
                            type="button"
                            onClick={(e) => handleExcluirProduto(e, item.id, item.codigo)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 bg-white hover:bg-rose-50 hover:border-rose-300 active:scale-[0.98] px-2.5 py-1.5 rounded-lg border border-rose-200/80 transition-all duration-150 cursor-pointer"
                          >
                            Excluir
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </section>
        )}

        {/* ========================================================= */}
        {/* ABA: MEUS FAVORITOS / SALVOS                              */}
        {/* ========================================================= */}
        {secaoAtiva === 'favoritos' && (
          <section aria-labelledby="titulo-favoritos">
            <div className="bg-white rounded-xl p-3.5 sm:p-5 shadow-xs border border-slate-200/80 mb-4 flex items-center justify-between">
              <div>
                <h2 id="titulo-favoritos" className="text-base sm:text-xl font-bold text-slate-900">
                  Meus Looks &amp; Achadinhos Salvos
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Itens que você favoritou para conferir ou comprar antes que esgote o estoque.
                </p>
              </div>
              <span className="text-xs font-semibold bg-rose-50 text-rose-600 px-3 py-1 rounded-lg border border-rose-200/80">
                {favoritosFiltrados.length} itens
              </span>
            </div>

            {favoritosFiltrados.length === 0 ? (
              <div className="bg-white rounded-xl p-10 text-center shadow-xs border border-slate-200/80 max-w-md mx-auto">
                <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center mx-auto mb-3">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
                  </svg>
                </div>
                <p className="text-base font-bold text-slate-800">
                  Você ainda não favoritou nenhum item
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Toque no ícone de coração nos produtos para salvá-los aqui.
                </p>
                <button
                  type="button"
                  onClick={() => setSecaoAtiva('tudo')}
                  className="mt-5 px-5 py-2.5 bg-slate-900 hover:bg-[#EE4D2D] active:scale-[0.98] text-white text-xs font-semibold rounded-lg transition-all duration-200 shadow-xs cursor-pointer"
                >
                  Explorar vitrine
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3 lg:gap-3.5">
                {favoritosFiltrados.map((item) => renderCardProduto(item))}
              </div>
            )}
          </section>
        )}

        {/* ========================================================= */}
        {/* SEÇÃO 1: MODA MASCULINO & FEMININO (LOOKS)                */}
        {/* ========================================================= */}
        {(secaoAtiva === 'tudo' || secaoAtiva === 'looks') && (
          <section aria-labelledby="titulo-looks">
            <div className="bg-white rounded-xl p-3.5 sm:p-5 shadow-xs border border-slate-200/80 mb-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-[#EE4D2D] bg-[#EE4D2D]/10 px-2 py-0.5 rounded-xs mb-1">
                    Moda Fim de Ano • Masculino &amp; Feminino
                  </span>
                  <h2 id="titulo-looks" className="text-base sm:text-xl font-bold text-slate-900">
                    Looks de Natal &amp; Ano Novo
                  </h2>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <select
                    aria-label="Faixa de preço de Moda"
                    value={faixaPrecoLook}
                    onChange={(e) => setFaixaPrecoLook(e.target.value as FiltroFaixaPreco)}
                    className="bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer"
                  >
                    <option value="todos">Qualquer preço</option>
                    <option value="ate-50">Até R$ 50</option>
                    <option value="50-a-100">De R$ 50 a R$ 100</option>
                    <option value="acima-100">Acima de R$ 100</option>
                  </select>

                  <span className="text-xs bg-slate-100 text-slate-700 font-semibold px-2.5 py-1 rounded-lg">
                    {looksFiltrados.length} looks
                  </span>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-1.5 overflow-x-auto scrollbar-hide">
                {CATEGORIAS_LOOKS.map((categoria) => {
                  const ativo = categoriaLookAtiva === categoria;
                  return (
                    <button
                      key={categoria}
                      type="button"
                      onClick={() => setCategoriaLookAtiva(categoria)}
                      className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium border transition-all duration-150 active:scale-[0.98] cursor-pointer ${ativo
                          ? 'bg-slate-900 text-white border-slate-900 font-semibold shadow-2xs'
                          : 'text-slate-600 border-slate-200/90 bg-slate-50/80 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                    >
                      {categoria}
                    </button>
                  );
                })}
              </div>
            </div>

            {looksFiltrados.length === 0 ? (
              <div className="bg-white rounded-xl p-8 text-center shadow-xs border border-slate-200/80">
                <p className="text-sm font-semibold text-slate-700">
                  Nenhum look encontrado para este filtro.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3 lg:gap-3.5">
                {looksFiltrados.map((item) => renderCardProduto(item))}
              </div>
            )}
          </section>
        )}

        {/* ========================================================= */}
        {/* SEÇÃO 2: DECORAÇÕES DE NATAL & ANO NOVO                   */}
        {/* ========================================================= */}
        {(secaoAtiva === 'tudo' || secaoAtiva === 'decoracao') && (
          <section aria-labelledby="titulo-decoracoes">
            <div className="bg-white rounded-xl p-3.5 sm:p-5 shadow-xs border border-slate-200/80 mb-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-xs mb-1">
                    Casa, Ceia &amp; Iluminação
                  </span>
                  <h2 id="titulo-decoracoes" className="text-base sm:text-xl font-bold text-slate-900">
                    Decorações de Natal &amp; Ano Novo
                  </h2>
                </div>
                <span className="text-xs bg-slate-100 text-slate-700 font-semibold px-2.5 py-1 rounded-lg self-start sm:self-center">
                  {decoracoesFiltradas.length} itens
                </span>
              </div>

              <div className="mt-3 flex items-center gap-1.5 overflow-x-auto scrollbar-hide">
                {SUBCATEGORIAS_DECORACAO.map((sub) => {
                  const ativo = subcategoriaDeco === sub;
                  return (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => setSubcategoriaDeco(sub)}
                      className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium border transition-all duration-150 active:scale-[0.98] cursor-pointer ${ativo
                          ? 'bg-slate-900 text-white border-slate-900 font-semibold shadow-2xs'
                          : 'text-slate-600 border-slate-200/90 bg-slate-50/80 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                    >
                      {sub}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-4">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Ambiente:
                  </label>
                  <select
                    value={ambienteDeco}
                    onChange={(e) => setAmbienteDeco(e.target.value)}
                    className="w-full bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer"
                  >
                    {AMBIENTES_DECORACAO.map((amb) => (
                      <option key={amb} value={amb}>
                        {amb}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Faixa de Preço:
                  </label>
                  <select
                    value={faixaPrecoDeco}
                    onChange={(e) => setFaixaPrecoDeco(e.target.value as FiltroFaixaPreco)}
                    className="w-full bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer"
                  >
                    <option value="todos">Qualquer preço</option>
                    <option value="ate-50">Até R$ 50</option>
                    <option value="50-a-100">De R$ 50 a R$ 100</option>
                    <option value="acima-100">Acima de R$ 100</option>
                  </select>
                </div>
              </div>
            </div>

            {decoracoesFiltradas.length === 0 ? (
              <div className="bg-white rounded-xl p-8 text-center shadow-xs border border-slate-200/80">
                <p className="text-sm font-semibold text-slate-700">
                  Nenhuma decoração encontrada com esses filtros.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3 lg:gap-3.5">
                {decoracoesFiltradas.map((item) => renderCardProduto(item))}
              </div>
            )}
          </section>
        )}

        {/* ========================================================= */}
        {/* SEÇÃO 3: TECNOLOGIA & PRESENTES DE FIM DE ANO             */}
        {/* ========================================================= */}
        {(secaoAtiva === 'tudo' || secaoAtiva === 'tecnologia') && (
          <section aria-labelledby="titulo-tecnologia">
            <div className="bg-white rounded-xl p-3.5 sm:p-5 shadow-xs border border-slate-200/80 mb-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2 py-0.5 rounded-xs mb-1">
                    Eletrônicos, Áudio &amp; Presentes
                  </span>
                  <h2 id="titulo-tecnologia" className="text-base sm:text-xl font-bold text-slate-900">
                    Tecnologia &amp; Eletrônicos em Oferta
                  </h2>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <select
                    aria-label="Faixa de preço de Tecnologia"
                    value={faixaPrecoTech}
                    onChange={(e) => setFaixaPrecoTech(e.target.value as FiltroFaixaPreco)}
                    className="bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer"
                  >
                    <option value="todos">Qualquer preço</option>
                    <option value="ate-50">Até R$ 50</option>
                    <option value="50-a-100">De R$ 50 a R$ 100</option>
                    <option value="acima-100">Acima de R$ 100</option>
                  </select>

                  <span className="text-xs bg-slate-100 text-slate-700 font-semibold px-2.5 py-1 rounded-lg">
                    {tecnologiaFiltrada.length} itens
                  </span>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-1.5 overflow-x-auto scrollbar-hide">
                {SUBCATEGORIAS_TECNOLOGIA.map((sub) => {
                  const ativo = subcategoriaTech === sub;
                  return (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => setSubcategoriaTech(sub)}
                      className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium border transition-all duration-150 active:scale-[0.98] cursor-pointer ${ativo
                          ? 'bg-slate-900 text-white border-slate-900 font-semibold shadow-2xs'
                          : 'text-slate-600 border-slate-200/90 bg-slate-50/80 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                    >
                      {sub}
                    </button>
                  );
                })}
              </div>
            </div>

            {tecnologiaFiltrada.length === 0 ? (
              <div className="bg-white rounded-xl p-8 text-center shadow-xs border border-slate-200/80">
                <p className="text-sm font-semibold text-slate-700">
                  Nenhum item de tecnologia encontrado para este filtro.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3 lg:gap-3.5">
                {tecnologiaFiltrada.map((item) => renderCardProduto(item))}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Rodapé Responsivo com Aviso Transparente de Afiliado */}
      <footer className="w-full bg-white border-t border-slate-200 mt-10 py-6 text-center sm:text-left text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="font-semibold text-slate-800">
            Achados Mercado (achadosmercado.com) • Moda, Decoração &amp; Tecnologia
          </p>
          <p className="text-slate-500 text-[11px] max-w-2xl sm:text-right">
            Curadoria independente de ofertas (programa de afiliados). Não solicitamos dados pessoais, senhas ou pagamentos — todas as compras são concluídas diretamente nas lojas parceiras.
          </p>
        </div>
      </footer>
    </div>
  );
}
