import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { extrairDadosDoLink } from '@/lib/importar';
import { criarProduto, listarProdutos, validarProduto } from '@/lib/db';
import { DepartamentoProduto, ProdutoAfiliado } from '@/data/produtos';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
};

function proximoCodigoDepto(catalogo: ProdutoAfiliado[], depto: DepartamentoProduto): string {
  const prefixo = depto === 'looks' ? 0 : depto === 'decoracao' ? 100 : 200;
  const codigos = catalogo
    .filter((p) => p.departamento === depto)
    .map((p) => parseInt(p.codigo.replace(/\D/g, ''), 10))
    .filter((n) => !isNaN(n));
  const maior = codigos.length > 0 ? Math.max(...codigos) : prefixo;
  return String(maior + 1).padStart(3, '0');
}

export async function POST(request: Request) {
  if (!(await isAdmin(request))) {
    return NextResponse.json(
      { ok: false, erro: 'Acesso negado. Entre no modo proprietário novamente.' },
      { status: 401, headers: NO_CACHE_HEADERS }
    );
  }

  try {
    const body = await request.json();

    // Modo 1: Importação em massa (vários links / linhas de uma vez)
    if (body && Array.isArray(body.itens)) {
      const itens = (body.itens as Array<{ url?: string; texto?: string }>).slice(0, 25);
      const publicar = body.publicar === true;
      const deptoForcado =
        body.departamentoForcado === 'looks' ||
        body.departamentoForcado === 'decoracao' ||
        body.departamentoForcado === 'tecnologia'
          ? (body.departamentoForcado as DepartamentoProduto)
          : null;
      const categoriaForcada =
        typeof body.categoriaForcada === 'string' && body.categoriaForcada.trim()
          ? body.categoriaForcada.trim()
          : null;

      const catalogoAtual = publicar ? await listarProdutos() : [];
      const linksExistentes = new Set(catalogoAtual.map((p) => p.link.trim().toLowerCase()));

      const resultados: Array<{
        url: string;
        status: 'publicado' | 'extraido' | 'duplicado' | 'erro';
        mensagem: string;
        titulo?: string;
        preco?: string;
        produto?: ProdutoAfiliado;
      }> = [];

      const adicionados: ProdutoAfiliado[] = [];

      for (const item of itens) {
        const url = typeof item?.url === 'string' ? item.url.trim() : '';
        if (!url) continue;

        if (publicar && linksExistentes.has(url.toLowerCase())) {
          resultados.push({
            url,
            status: 'duplicado',
            mensagem: 'Link já existe na vitrine (pulado).',
          });
          continue;
        }

        const dados = await extrairDadosDoLink(url, item.texto);
        if (!dados.ok || !dados.titulo) {
          resultados.push({
            url,
            status: 'erro',
            mensagem: dados.erro || 'Não foi possível ler título/dados deste link.',
          });
          continue;
        }

        const departamento = deptoForcado || dados.departamento;
        const categoria =
          categoriaForcada ||
          (deptoForcado && deptoForcado !== dados.departamento
            ? deptoForcado === 'looks'
              ? 'Feminino'
              : deptoForcado === 'decoracao'
              ? 'Enfeites & Casa'
              : 'Smartphones & Acessórios'
            : dados.categoria);

        if (!publicar) {
          resultados.push({
            url,
            status: 'extraido',
            mensagem: dados.parcial ? 'Extraído parcialmente (revise preço/foto).' : 'Dados prontos!',
            titulo: dados.titulo,
            preco: dados.preco,
          });
          continue;
        }

        const codigo = proximoCodigoDepto([...catalogoAtual, ...adicionados], departamento);
        const candidato = {
          id: `${departamento}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          codigo,
          titulo: dados.titulo,
          preco: dados.preco || 'Confira na loja',
          precoNumerico: dados.precoNumerico || 0,
          precoAntigo: dados.precoAntigo,
          desconto: dados.desconto,
          departamento,
          categoria,
          genero: departamento === 'looks' ? dados.genero || 'Feminino' : undefined,
          ocasiao: dados.ocasiao,
          ambiente: departamento === 'decoracao' ? dados.ambiente || 'Sala' : undefined,
          loja: dados.loja,
          avaliacao: '4.9',
          vendidos: 'Achadinho selecionado 🔥',
          emAlta: true,
          freteGratis: true,
          imagem: dados.imagem,
          link: dados.linkOriginal,
        };

        const validado = validarProduto(candidato);
        if (!validado.ok) {
          resultados.push({
            url,
            status: 'erro',
            mensagem: validado.erro,
          });
          continue;
        }

        const salvo = await criarProduto(validado.produto);
        adicionados.push(salvo);
        linksExistentes.add(salvo.link.trim().toLowerCase());
        resultados.push({
          url,
          status: 'publicado',
          mensagem: `Adicionado (#${salvo.codigo}) em ${departamento.toUpperCase()} • ${salvo.categoria}`,
          titulo: salvo.titulo,
          preco: salvo.preco,
          produto: salvo,
        });
      }

      const catalogoFinal = publicar ? await listarProdutos() : undefined;

      return NextResponse.json(
        {
          ok: true,
          resultados,
          totalAdicionados: adicionados.length,
          produtos: catalogoFinal,
        },
        { headers: NO_CACHE_HEADERS }
      );
    }

    // Modo 2: Extração rápida de 1 link (auto-preenchimento do formulário)
    const url = typeof body?.url === 'string' ? body.url.trim() : '';
    const texto = typeof body?.texto === 'string' ? body.texto : undefined;

    if (!url) {
      return NextResponse.json(
        { ok: false, erro: 'Cole um link para importar os dados.' },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    const dados = await extrairDadosDoLink(url, texto);
    return NextResponse.json(
      { ok: dados.ok, dados, erro: dados.erro },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error('[api/importar]', msg);
    return NextResponse.json({ ok: false, erro: msg }, { status: 500, headers: NO_CACHE_HEADERS });
  }
}
