import { DepartamentoProduto, GeneroLook, OcasiaoFesta, ProdutoAfiliado } from '@/data/produtos';

export interface DadosImportados {
  ok: boolean;
  erro?: string;
  linkOriginal: string;
  linkFinal?: string;
  titulo: string;
  preco: string;
  precoNumerico: number;
  precoAntigo?: string;
  desconto?: string;
  imagem: string;
  loja: ProdutoAfiliado['loja'];
  departamento: DepartamentoProduto;
  categoria: string;
  genero?: GeneroLook;
  ambiente?: string;
  ocasiao: OcasiaoFesta;
  parcial?: boolean;
}

const IMAGEM_FALLBACK =
  'https://images.unsplash.com/photo-1513297887119-d46091b24bfa?auto=format&fit=crop&w=700&q=80';

function decodificarHtml(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/\s+/g, ' ')
    .trim();
}

function formatarMoedaBR(valor: number): string {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function parsePrecoTexto(texto: string): number {
  const m = texto.match(/R\$\s*([\d.]+(?:,\d{1,2})?)/i);
  if (!m) return 0;
  const limpo = m[1].replace(/\./g, '').replace(',', '.');
  const n = parseFloat(limpo);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function hostEhPrivado(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (
    h === 'localhost' ||
    h === '0.0.0.0' ||
    h === '::1' ||
    h.endsWith('.local') ||
    h.endsWith('.internal')
  ) {
    return true;
  }
  const m = h.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (m) {
    const [a, b] = [Number(m[1]), Number(m[2])];
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
  }
  return false;
}

export function detectarLoja(url: string): ProdutoAfiliado['loja'] {
  const u = url.toLowerCase();
  if (u.includes('mercadolivre') || u.includes('mercadolibre') || u.includes('meli.la') || u.includes('mlstatic')) {
    return 'Mercado Livre';
  }
  if (u.includes('shopee') || u.includes('shope.ee')) {
    return 'Shopee';
  }
  return 'Outra';
}

export function classificarAutomaticamente(titulo: string): {
  departamento: DepartamentoProduto;
  categoria: string;
  genero?: GeneroLook;
  ambiente?: string;
  ocasiao: OcasiaoFesta;
} {
  const t = titulo.toLowerCase();

  let ocasiao: OcasiaoFesta = 'Ambas';
  if (t.includes('natal') || t.includes('noel') || t.includes('árvore') || t.includes('arvore') || t.includes('guirlanda')) {
    ocasiao = 'Natal';
  } else if (t.includes('réveillon') || t.includes('reveillon') || t.includes('ano novo') || t.includes('virada')) {
    ocasiao = 'Réveillon';
  }

  // 1. Moda / Looks
  if (
    t.includes('vestido') ||
    t.includes('camisa') ||
    t.includes('camiseta') ||
    t.includes('conjunto') ||
    t.includes('macacão') ||
    t.includes('macacao') ||
    t.includes('saia') ||
    t.includes('blusa') ||
    t.includes('short') ||
    t.includes('bermuda') ||
    t.includes('calça') ||
    t.includes('calca') ||
    t.includes('legging') ||
    t.includes('cropped') ||
    t.includes('top com bojo') ||
    t.includes('top fitness') ||
    t.includes('biquini') ||
    t.includes('biquíni') ||
    t.includes('tênis') ||
    t.includes('tenis') ||
    t.includes('sandália') ||
    t.includes('sandalia') ||
    t.includes('sapato') ||
    t.includes('bolsa') ||
    t.includes('jaqueta') ||
    t.includes('moletom') ||
    t.includes('terno') ||
    t.includes('polo')
  ) {
    let genero: GeneroLook = 'Feminino';
    if (t.includes('unissex')) genero = 'Unissex';
    else if (t.includes('masculin') || t.includes('homem') || t.includes('bermuda') || t.includes('polo')) {
      genero = 'Masculino';
    }

    let categoria: string = genero;
    if (t.includes('infantil') || t.includes('criança') || t.includes('crianca') || t.includes('bebê') || t.includes('bebe')) {
      categoria = 'Infantil';
    } else if (t.includes('vestido') || t.includes('macacão') || t.includes('macacao')) {
      categoria = 'Vestidos & Macacões';
    } else if (t.includes('tênis') || t.includes('tenis') || t.includes('sandália') || t.includes('sandalia') || t.includes('sapato') || t.includes('bolsa') || t.includes('óculos') || t.includes('oculos')) {
      categoria = 'Calçados & Acessórios';
    } else if (t.includes('camisa') || t.includes('conjunto')) {
      categoria = 'Camisas & Conjuntos';
    }

    return { departamento: 'looks', categoria, genero, ocasiao };
  }

  // 2. Decoração / Casa & Cozinha
  if (
    t.includes('árvore') ||
    t.includes('arvore') ||
    t.includes('guirlanda') ||
    t.includes('pisca') ||
    t.includes('cortina') ||
    t.includes('sousplat') ||
    t.includes('mesa posta') ||
    t.includes('balão') ||
    t.includes('balao') ||
    t.includes('balões') ||
    t.includes('almofada') ||
    t.includes('enfeite') ||
    t.includes('decoração') ||
    t.includes('decoracao') ||
    t.includes('copo térmico') ||
    t.includes('copo termico') ||
    t.includes('garrafa térmica') ||
    t.includes('garrafa termica') ||
    t.includes('panela') ||
    t.includes('pote') ||
    t.includes('organizador') ||
    t.includes('tapete') ||
    t.includes('lençol') ||
    t.includes('lencol') ||
    t.includes('cobertor') ||
    t.includes('toalha') ||
    t.includes('luminária') ||
    t.includes('luminaria')
  ) {
    let categoria = 'Enfeites & Casa';
    let ambiente = 'Sala';
    if (t.includes('árvore') || t.includes('arvore') || t.includes('guirlanda')) {
      categoria = 'Árvores & Guirlandas';
    } else if (t.includes('led') || t.includes('pisca') || t.includes('cortina') || t.includes('luminária') || t.includes('luminaria')) {
      categoria = 'Iluminação LED';
    } else if (t.includes('mesa') || t.includes('sousplat') || t.includes('ceia') || t.includes('taça') || t.includes('taca')) {
      categoria = 'Mesa Posta & Ceia';
      ambiente = 'Mesa de Ceia';
    } else if (t.includes('balão') || t.includes('balao') || t.includes('balões') || t.includes('festa')) {
      categoria = 'Balões & Festas';
      ambiente = 'Festa';
    } else if (t.includes('copo') || t.includes('garrafa') || t.includes('panela') || t.includes('cozinha') || t.includes('pote')) {
      categoria = 'Cozinha & Utilidades';
      ambiente = 'Cozinha';
    } else if (t.includes('lençol') || t.includes('lencol') || t.includes('quarto') || t.includes('travesseiro') || t.includes('almofada')) {
      categoria = 'Quarto & Sala';
      ambiente = 'Quarto';
    }
    return { departamento: 'decoracao', categoria, ambiente, ocasiao };
  }

  // 3. Tecnologia / Eletrônicos / Eletroportáteis / Beleza
  let categoria = 'Smartphones & Acessórios';
  if (
    t.includes('airfryer') ||
    t.includes('air fryer') ||
    t.includes('fritadeira') ||
    t.includes('liquidificador') ||
    t.includes('cafeteira') ||
    t.includes('aspirador') ||
    t.includes('ventilador') ||
    t.includes('ferro de passar') ||
    t.includes('sanduicheira') ||
    t.includes('micro-ondas') ||
    t.includes('chaleira')
  ) {
    categoria = 'Eletroportáteis';
  } else if (
    t.includes('secador') ||
    t.includes('chapinha') ||
    t.includes('escova secadora') ||
    t.includes('barbeador') ||
    t.includes('depilador') ||
    t.includes('perfume') ||
    t.includes('maquiagem') ||
    t.includes('creme') ||
    t.includes('sérum') ||
    t.includes('serum')
  ) {
    categoria = 'Beleza & Cuidados';
  } else if (
    t.includes('caixa de som') ||
    t.includes('som automotivo') ||
    t.includes('módulo') ||
    t.includes('modulo') ||
    t.includes('taramps') ||
    t.includes('pioneer') ||
    t.includes('alto falante') ||
    t.includes('amplificador') ||
    t.includes('cabo rca') ||
    t.includes('microfone') ||
    t.includes('jbl') ||
    t.includes('áudio') ||
    t.includes('audio')
  ) {
    categoria = 'Áudio & Caixas de Som';
  } else if (t.includes('smartwatch') || t.includes('relógio') || t.includes('relogio') || t.includes('pulseira inteligente')) {
    categoria = 'Smartwatches & Presentes';
  } else if (t.includes('gamer') || t.includes('teclado') || t.includes('mouse') || t.includes('notebook') || t.includes('monitor') || t.includes('ssd') || t.includes('headset')) {
    categoria = 'Games & Informática';
  } else if (t.includes('alexa') || t.includes('echo') || t.includes('lâmpada inteligente') || t.includes('fita led') || t.includes('câmera wi-fi') || t.includes('camera wi-fi') || t.includes('projetor')) {
    categoria = 'Casa Inteligente & LED';
  }

  return { departamento: 'tecnologia', categoria, ocasiao };
}

function extrairMetaTag(html: string, chave: string): string | null {
  const escaped = chave.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const r1 = new RegExp(`<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["']`, 'i');
  const r2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["']`, 'i');
  const m = html.match(r1) || html.match(r2);
  return m?.[1] ? decodificarHtml(m[1]) : null;
}

function limparTitulo(bruto: string): string {
  return bruto
    .replace(/\s*\|\s*Mercado Livre.*$/i, '')
    .replace(/\s*\|\s*Shopee.*$/i, '')
    .replace(/\s*-\s*R\$\s*[\d.,]+.*$/i, '')
    .replace(/^Olha o que eu encontrei!\s*/i, '')
    .replace(/\s+no Mercado Livre\.?$/i, '')
    .trim();
}

function extrairTituloDoSlug(url: string): string {
  try {
    const u = new URL(url);
    const partes = u.pathname
      .split('/')
      .filter((p) => p.length > 8 && !/^MLB-?\d+$/i.test(p) && !/^i\.\d+\.\d+$/.test(p) && p !== 'social');
    if (partes.length === 0) return '';
    const melhor = partes.sort((a, b) => b.length - a.length)[0];
    return decodeURIComponent(melhor)
      .replace(/-i\.\d+\.\d+.*$/i, '')
      .replace(/-_JM$/i, '')
      .replace(/^MLB-?\d+-/i, '')
      .replace(/[-_]+/g, ' ')
      .replace(/\b\w/g, (l) => l.toUpperCase())
      .trim();
  } catch {
    return '';
  }
}

export async function extrairDadosDoLink(
  urlBruta: string,
  textoContexto?: string
): Promise<DadosImportados> {
  let linkLimpo = urlBruta.trim();
  if (!/^https?:\/\//i.test(linkLimpo)) {
    linkLimpo = `https://${linkLimpo}`;
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(linkLimpo);
  } catch {
    return {
      ok: false,
      erro: 'Link inválido. Cole uma URL completa (ex: https://meli.la/...).',
      linkOriginal: urlBruta,
      titulo: '',
      preco: '',
      precoNumerico: 0,
      imagem: IMAGEM_FALLBACK,
      loja: 'Outra',
      departamento: 'tecnologia',
      categoria: 'Smartphones & Acessórios',
      ocasiao: 'Ambas',
    };
  }

  if ((parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') || hostEhPrivado(parsedUrl.hostname)) {
    return {
      ok: false,
      erro: 'URL não permitida.',
      linkOriginal: urlBruta,
      titulo: '',
      preco: '',
      precoNumerico: 0,
      imagem: IMAGEM_FALLBACK,
      loja: 'Outra',
      departamento: 'tecnologia',
      categoria: 'Smartphones & Acessórios',
      ocasiao: 'Ambas',
    };
  }

  let html = '';
  let linkFinal = parsedUrl.toString();

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetch(parsedUrl.toString(), {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8',
      },
    });
    linkFinal = res.url || linkFinal;
    if (res.ok) {
      html = await res.text();
    }
  } catch {
    // Fallback para dados do slug / texto compartilhado
  } finally {
    clearTimeout(timeout);
  }

  const loja = detectarLoja(`${linkLimpo} ${linkFinal}`);

  let titulo = '';
  let imagem = '';
  let precoNumerico = 0;
  let precoAntigoNumerico = 0;

  if (html) {
    const metaTitle = extrairMetaTag(html, 'title');
    const ogTitle = extrairMetaTag(html, 'og:title');
    const ogDesc = extrairMetaTag(html, 'og:description');
    const ogImg = extrairMetaTag(html, 'og:image') || extrairMetaTag(html, 'image');
    const tagTitle = html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1];

    // 1. Título
    const candidatoTitulo = metaTitle || ogTitle || (tagTitle ? decodificarHtml(tagTitle) : '');
    if (candidatoTitulo) {
      titulo = limparTitulo(candidatoTitulo);
    }

    // 2. Imagem
    if (ogImg && /^https?:\/\//i.test(ogImg)) {
      imagem = ogImg;
    }

    // 3. Preço via og:title / og:description (muito confiável em links meli.la!)
    if (ogTitle) {
      precoNumerico = parsePrecoTexto(ogTitle);
    }
    if (!precoNumerico && ogDesc) {
      precoNumerico = parsePrecoTexto(ogDesc);
    }

    // 4. JSON-LD (Schema.org Product) — funciona em muitas lojas e páginas diretas
    const ldBlocks = html.match(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi) || [];
    for (const block of ldBlocks) {
      try {
        const jsonText = block.replace(/<\/?script[^>]*>/gi, '').trim();
        const parsed = JSON.parse(jsonText);
        const lista = Array.isArray(parsed) ? parsed : [parsed];
        for (const item of lista) {
          if (item && (item['@type'] === 'Product' || item.offers)) {
            if (!titulo && typeof item.name === 'string') {
              titulo = limparTitulo(decodificarHtml(item.name));
            }
            if (!imagem) {
              const imgCand = Array.isArray(item.image) ? item.image[0] : item.image;
              if (typeof imgCand === 'string' && /^https?:\/\//i.test(imgCand)) {
                imagem = imgCand;
              }
            }
            const offer = Array.isArray(item.offers) ? item.offers[0] : item.offers;
            const p = Number(offer?.price ?? offer?.lowPrice);
            if (!precoNumerico && Number.isFinite(p) && p > 0) {
              precoNumerico = p;
            }
          }
        }
      } catch {
        // ignora JSON-LD inválido
      }
    }

    // 5. Estado JSON embutido do Mercado Livre (current_price e previous_price exatos)
    const matchCurrent = html.match(/"current_price"\s*:\s*\{\s*"value"\s*:\s*([0-9]+(?:\.[0-9]+)?)/);
    const matchPrevious = html.match(/"previous_price"\s*:\s*\{\s*"value"\s*:\s*([0-9]+(?:\.[0-9]+)?)/);

    if (matchCurrent) {
      const valCurr = parseFloat(matchCurrent[1]);
      if (Number.isFinite(valCurr) && valCurr > 0) {
        // Prefere o valor com centavos exatos se for próximo do ogTitle (ou se ogTitle não tinha preço)
        if (!precoNumerico || Math.abs(valCurr - precoNumerico) < 2) {
          precoNumerico = valCurr;
        }
      }
    }
    if (matchPrevious) {
      const valPrev = parseFloat(matchPrevious[1]);
      if (
        Number.isFinite(valPrev) &&
        precoNumerico > 0 &&
        valPrev > precoNumerico &&
        valPrev <= precoNumerico * 5
      ) {
        precoAntigoNumerico = valPrev;
      }
    }

    // 6. Meta tag product:price:amount
    if (!precoNumerico) {
      const metaPrice = extrairMetaTag(html, 'product:price:amount');
      if (metaPrice) {
        const p = parseFloat(metaPrice.replace(',', '.'));
        if (Number.isFinite(p) && p > 0) precoNumerico = p;
      }
    }
  }

  // Fallback com texto compartilhado do app (se colou junto com o link)
  if (textoContexto) {
    if (!precoNumerico) {
      precoNumerico = parsePrecoTexto(textoContexto);
    }
    if (!titulo) {
      const semUrl = textoContexto
        .replace(/https?:\/\/\S+/gi, '')
        .replace(/R\$\s*[\d.,]+/gi, '')
        .replace(/por apenas|olha esse|olha o que eu encontrei!?|confira|no mercado livre|na shopee/gi, '')
        .replace(/[-•|]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (semUrl.length >= 4) {
        titulo = semUrl.slice(0, 140);
      }
    }
  }

  // Fallback final pelo slug da URL
  if (!titulo) {
    titulo = extrairTituloDoSlug(linkFinal) || extrairTituloDoSlug(linkLimpo);
  }

  const classificacao = classificarAutomaticamente(titulo || '');
  const preco = precoNumerico > 0 ? formatarMoedaBR(precoNumerico) : '';
  const precoAntigo =
    precoAntigoNumerico > precoNumerico && precoNumerico > 0
      ? formatarMoedaBR(precoAntigoNumerico)
      : undefined;
  const desconto =
    precoAntigoNumerico > precoNumerico && precoNumerico > 0
      ? `${Math.round(((precoAntigoNumerico - precoNumerico) / precoAntigoNumerico) * 100)}% OFF`
      : undefined;

  const parcial = !titulo || precoNumerico <= 0 || !imagem;

  return {
    ok: Boolean(titulo || precoNumerico > 0 || imagem),
    erro:
      !titulo && !imagem && precoNumerico <= 0
        ? 'A loja não liberou os dados automáticos deste link (comum em alguns links da Shopee). Preencha título/preço manualmente ou cole o texto compartilhado do app.'
        : undefined,
    linkOriginal: linkLimpo,
    linkFinal,
    titulo,
    preco,
    precoNumerico,
    precoAntigo,
    desconto,
    imagem: imagem || IMAGEM_FALLBACK,
    loja,
    departamento: classificacao.departamento,
    categoria: classificacao.categoria,
    genero: classificacao.genero,
    ambiente: classificacao.ambiente,
    ocasiao: classificacao.ocasiao,
    parcial,
  };
}
