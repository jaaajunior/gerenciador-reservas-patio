/* Geração de documentos PDF (jsPDF + jsPDF-AutoTable).
   Somente leitura: nenhuma função deste arquivo altera os registros. */
(function (global) {
  'use strict';

  var C = {
    navy: [18, 52, 90],      // #12345A
    blue: [36, 107, 154],    // #246B9A
    green: [33, 150, 107],   // #21966B
    greenLight: [232, 245, 238], // #E8F5EE
    gray: [243, 245, 247],   // #F3F5F7
    white: [255, 255, 255],
    ink: [30, 42, 56],
    soft: [107, 122, 137],
    line: [220, 227, 234],
    headSoft: [196, 213, 229]
  };

  var STATUS_COR = {
    'Pendente': [176, 116, 0],
    'Aprovada': C.green,
    'Concluída': C.blue,
    'Cancelada': [178, 52, 52]
  };

  var TERMO = 'Declaro, para os devidos fins, que recebi os materiais relacionados neste documento em ' +
    'perfeitas condições de uso e assumo inteira responsabilidade por sua utilização adequada, guarda e ' +
    'conservação durante todo o período da atividade. Comprometo-me a devolvê-los nas mesmas condições, ' +
    'na data e no horário acordados, ao setor responsável, ciente de que eventuais danos, extravios ou ' +
    'perdas deverão ser comunicados imediatamente e poderão ser objeto de ressarcimento, conforme as ' +
    'normas da instituição.';

  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto',
    'setembro', 'outubro', 'novembro', 'dezembro'];
  var DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

  /* ---------- utilidades ---------- */
  function fmtData(iso) {
    if (!iso) return '—';
    var p = iso.split('-');
    return p[2] + '/' + p[1] + '/' + p[0];
  }
  function diaSemana(iso) {
    var p = iso.split('-');
    return DIAS[new Date(+p[0], +p[1] - 1, +p[2]).getDay()];
  }
  function agora() {
    var d = new Date();
    function z(n) { return String(n).padStart(2, '0'); }
    return z(d.getDate()) + '/' + z(d.getMonth() + 1) + '/' + d.getFullYear() + ' às ' + z(d.getHours()) + ':' + z(d.getMinutes());
  }
  function hora(h) { return h ? h : '—'; }
  function intervalo(a, b) { return (a || '—') + ' às ' + (b || '—'); }
  function txt(v) { return (v === undefined || v === null || String(v).trim() === '') ? '—' : String(v).trim(); }
  function slug(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40);
  }
  function fill(doc, c) { doc.setFillColor(c[0], c[1], c[2]); }
  function stroke(doc, c) { doc.setDrawColor(c[0], c[1], c[2]); }
  function color(doc, c) { doc.setTextColor(c[0], c[1], c[2]); }
  function font(doc, style, size) { doc.setFont('helvetica', style); doc.setFontSize(size); }

  function newDoc(orientation) {
    var jsPDF = global.jspdf && global.jspdf.jsPDF;
    if (!jsPDF) throw new Error('Biblioteca de PDF não carregada.');
    var doc = new jsPDF({ orientation: orientation || 'portrait', unit: 'mm', format: 'a4', compress: true });
    doc.setLineHeightFactor(1.3);
    return doc;
  }

  /* Pequeno emblema (mesa de exposição) */
  function emblema(doc, x, y, s) {
    fill(doc, C.blue);
    doc.roundedRect(x, y, s, s, 2, 2, 'F');
    var k = s / 32;
    stroke(doc, C.greenLight);
    doc.setLineWidth(0.75 * (s / 10));
    doc.setLineCap('round');
    doc.line(x + 8 * k, y + 21 * k, x + 24 * k, y + 21 * k);
    doc.line(x + 10 * k, y + 21 * k, x + 10 * k, y + 15 * k);
    doc.line(x + 10 * k, y + 15 * k, x + 22 * k, y + 15 * k);
    doc.line(x + 22 * k, y + 15 * k, x + 22 * k, y + 21 * k);
    doc.line(x + 12 * k, y + 15 * k, x + 12 * k, y + 12 * k);
    doc.line(x + 12 * k, y + 12 * k, x + 20 * k, y + 12 * k);
    doc.line(x + 20 * k, y + 12 * k, x + 20 * k, y + 15 * k);
    doc.setLineCap('butt');
  }

  /* ======================================================================
     DOCUMENTO INDIVIDUAL – DUAS VIAS
     ====================================================================== */
  var PW = 210, PH = 297, M = 15, CW = PW - 2 * M;
  var LIMITE = PH - 14.8; // área útil até o rodapé

  function cabecalhoVia(doc, cfg, r, via) {
    fill(doc, C.navy);
    doc.rect(0, 0, PW, 30, 'F');
    fill(doc, C.green);
    doc.rect(0, 30, PW, 1.2, 'F');

    emblema(doc, M, 5.5, 10);
    color(doc, C.white);
    font(doc, 'bold', 9.5);
    doc.text(doc.splitTextToSize(cfg.instituicao, 105)[0], M + 13, 9.6);
    color(doc, C.headSoft);
    font(doc, 'normal', 7.8);
    doc.text(doc.splitTextToSize(cfg.setor, 105)[0], M + 13, 14);

    color(doc, C.white);
    font(doc, 'bold', 13.5);
    doc.setCharSpace(0.15);
    doc.text('SOLICITAÇÃO DE RESERVA – EXPOSIÇÃO NO PÁTIO', M, 24.5);
    doc.setCharSpace(0);

    // selo da via
    font(doc, 'bold', 7.6);
    var w = doc.getTextWidth(via) + via.length * 0.4 + 9.6;
    fill(doc, C.green);
    doc.roundedRect(PW - M - w, 5.5, w, 7, 3.5, 3.5, 'F');
    color(doc, C.white);
    doc.setCharSpace(0.4);
    doc.text(via, PW - M - w + 5, 10.1);
    doc.setCharSpace(0);

    color(doc, C.headSoft);
    font(doc, 'normal', 7.5);
    doc.text('PROTOCOLO', PW - M, 18, { align: 'right' });
    color(doc, C.white);
    font(doc, 'bold', 11);
    doc.text(r.protocolo, PW - M, 24.5, { align: 'right' });
  }

  function cabecalhoContinuacao(doc, cfg, r, via) {
    fill(doc, C.navy);
    doc.rect(0, 0, PW, 16, 'F');
    fill(doc, C.green);
    doc.rect(0, 16, PW, 0.9, 'F');
    color(doc, C.white);
    font(doc, 'bold', 8.5);
    doc.text('SOLICITAÇÃO DE RESERVA – EXPOSIÇÃO NO PÁTIO  (continuação)', M, 9.8);
    font(doc, 'normal', 8);
    color(doc, C.headSoft);
    doc.text(r.protocolo + '  •  ' + via, PW - M, 9.8, { align: 'right' });
  }

  function faixaResumo(doc, r, emissao, y) {
    var h = 11;
    fill(doc, C.gray);
    doc.roundedRect(M, y, CW, h, 2, 2, 'F');
    var cols = [
      { l: 'Protocolo', v: r.protocolo },
      { l: 'Data de emissão', v: emissao },
      { l: 'Data da atividade', v: fmtData(r.data) + ' (' + diaSemana(r.data) + ')' },
      { l: 'Situação', v: r.status, cor: STATUS_COR[r.status] || C.navy }
    ];
    var cw = CW / cols.length;
    cols.forEach(function (c, i) {
      var x = M + i * cw + 5;
      if (i > 0) { stroke(doc, C.line); doc.setLineWidth(0.3); doc.line(M + i * cw, y + 2.5, M + i * cw, y + h - 2.5); }
      color(doc, C.soft); font(doc, 'normal', 6.6);
      doc.text(c.l.toUpperCase(), x, y + 4.3);
      color(doc, c.cor || C.navy); font(doc, 'bold', 9.4);
      doc.text(c.v, x, y + 8.6);
    });
    return y + h;
  }

  function tituloSecao(doc, titulo, y) {
    fill(doc, C.green);
    doc.rect(M, y - 3.1, 1.3, 3.9, 'F');
    color(doc, C.navy);
    font(doc, 'bold', 9.2);
    doc.setCharSpace(0.35);
    doc.text(titulo.toUpperCase(), M + 3.6, y);
    var w = doc.getTextWidth(titulo.toUpperCase()) + titulo.length * 0.35;
    doc.setCharSpace(0);
    stroke(doc, C.line);
    doc.setLineWidth(0.3);
    doc.line(M + 6 + w, y - 1.1, PW - M, y - 1.1);
    return y + 3.2;
  }

  /* Bloco de campos: linhas com células (label/valor) e fundo cinza-claro */
  function blocoCampos(doc, linhas, y) {
    var padX = 4, rowsInfo = [];
    linhas.forEach(function (cels) {
      var totalPeso = cels.reduce(function (s, c) { return s + (c.p || 1); }, 0);
      var x = M, maxL = 1, info = [];
      font(doc, 'normal', 9.4);
      cels.forEach(function (c) {
        var w = CW * (c.p || 1) / totalPeso;
        var lines = doc.splitTextToSize(txt(c.v), w - 2 * padX);
        maxL = Math.max(maxL, lines.length);
        info.push({ x: x, w: w, l: c.l, lines: lines });
        x += w;
      });
      rowsInfo.push({ cels: info, h: 5.9 + maxL * 4.05 + 1.0 });
    });
    var total = rowsInfo.reduce(function (s, r) { return s + r.h; }, 0);
    fill(doc, C.gray);
    doc.roundedRect(M, y, CW, total, 2, 2, 'F');
    var cy = y;
    rowsInfo.forEach(function (row, ri) {
      if (ri > 0) { stroke(doc, C.white); doc.setLineWidth(0.7); doc.line(M, cy, M + CW, cy); }
      row.cels.forEach(function (c, ci) {
        if (ci > 0) { stroke(doc, C.white); doc.setLineWidth(0.7); doc.line(c.x, cy, c.x, cy + row.h); }
        color(doc, C.soft); font(doc, 'normal', 6.6);
        doc.text(c.l.toUpperCase(), c.x + padX, cy + 3.9);
        color(doc, C.ink); font(doc, 'normal', 9.4);
        doc.text(c.lines, c.x + padX, cy + 7.9, { lineHeightFactor: 1.23 });
      });
      cy += row.h;
    });
    return y + total;
  }

  function alturaBloco(doc, linhas) {
    var h = 0;
    font(doc, 'normal', 9.4);
    linhas.forEach(function (cels) {
      var tp = cels.reduce(function (s, c) { return s + (c.p || 1); }, 0), maxL = 1;
      cels.forEach(function (c) {
        maxL = Math.max(maxL, doc.splitTextToSize(txt(c.v), CW * (c.p || 1) / tp - 8).length);
      });
      h += 5.9 + maxL * 4.05 + 1.0;
    });
    return h;
  }

  function desenharVia(doc, cfg, r, via, emissao, paginas) {
    var inicio = doc.getNumberOfPages();
    paginas[inicio] = { via: via, continua: false };

    function garantir(y, h) {
      if (y + h <= LIMITE) return y;
      doc.addPage();
      paginas[doc.getNumberOfPages()] = { via: via, continua: true };
      return 27;
    }

    cabecalhoVia(doc, cfg, r, via);
    var y = faixaResumo(doc, r, emissao, 35.5) + 6.2;

    // Solicitante
    var solic = [
      [{ l: 'Nome completo', v: r.nome, p: 1.3 }, { l: 'Responsável pela solicitação', v: r.responsavel, p: 1 }],
      [
        { l: 'Área', v: global.Store.areaDe(r), p: 1.1 },
        { l: 'Curso', v: r.curso || 'Toda a área', p: 1.35 },
        { l: 'Modalidade', v: r.modalidade, p: 0.75 },
        { l: 'Contato', v: r.contato, p: 0.9 }
      ]
    ];
    y = tituloSecao(doc, 'Identificação do solicitante', y);
    y = blocoCampos(doc, solic, y) + 5.2;

    // Atividade
    var ativ = [
      [{ l: 'Nome da exposição / atividade', v: r.atividade }],
      [{ l: 'Descrição / finalidade', v: r.descricao }],
      [
        { l: 'Data', v: fmtData(r.data) },
        { l: 'Realização', v: intervalo(r.horaInicio, r.horaFim), p: 1.2 },
        { l: 'Montagem', v: hora(r.horaMontagem) },
        { l: 'Desmontagem', v: hora(r.horaDesmontagem) }
      ]
    ];
    if (r.observacoes && r.observacoes.trim()) ativ.push([{ l: 'Observações adicionais', v: r.observacoes }]);
    y = garantir(y, alturaBloco(doc, ativ) + 4);
    y = tituloSecao(doc, 'Informações da atividade', y);
    y = blocoCampos(doc, ativ, y) + 5.2;

    // Materiais
    var mats = global.Store.materiaisDe(r);
    y = garantir(y, 24);
    y = tituloSecao(doc, 'Relação dos materiais', y);
    var body = mats.length
      ? mats.map(function (m, i) { return [String(i + 1).padStart(2, '0'), m.nome, String(m.qtd), m.obs || '—']; })
      : [[{ content: 'Nenhum material solicitado.', colSpan: 4, styles: { halign: 'center', textColor: C.soft, fontStyle: 'italic' } }]];
    var total = mats.reduce(function (s, m) { return s + m.qtd; }, 0);

    doc.autoTable({
      startY: y,
      margin: { left: M, right: M, top: 27, bottom: PH - LIMITE },
      head: [['Nº', 'Material', 'Quantidade', 'Observações']],
      body: body,
      foot: mats.length ? [['', 'Total de itens solicitados', String(total), '']] : undefined,
      showFoot: 'lastPage',
      theme: 'plain',
      styles: { font: 'helvetica', fontSize: 8.8, textColor: C.ink, cellPadding: { top: 1.25, bottom: 1.25, left: 3, right: 3 }, valign: 'middle', overflow: 'linebreak' },
      headStyles: { fillColor: C.blue, textColor: C.white, fontStyle: 'bold', fontSize: 7.8 },
      footStyles: { fillColor: C.greenLight, textColor: C.green, fontStyle: 'bold', fontSize: 9 },
      alternateRowStyles: { fillColor: C.gray },
      columnStyles: {
        0: { cellWidth: 13, halign: 'center', textColor: C.soft },
        1: { cellWidth: 70, fontStyle: 'bold', textColor: C.navy },
        2: { cellWidth: 25, halign: 'center', fontStyle: 'bold' },
        3: { cellWidth: 'auto' }
      },
      didParseCell: function (d) {
        if (d.section === 'head' && (d.column.index === 0 || d.column.index === 2)) d.cell.styles.halign = 'center';
        if (d.section === 'foot' && d.column.index === 2) d.cell.styles.halign = 'center';
      },
      willDrawCell: function () {},
      didDrawPage: function (d) {
        var n = doc.getNumberOfPages();
        if (!paginas[n]) paginas[n] = { via: via, continua: true };
      }
    });
    y = doc.lastAutoTable.finalY + 5.2;

    // Termo
    font(doc, 'normal', 8.2);
    var termoLinhas = doc.splitTextToSize(TERMO, CW - 9);
    var hTermo = termoLinhas.length * 3.75 + 4.4;
    y = garantir(y, hTermo + 5);
    y = tituloSecao(doc, 'Termo de responsabilidade', y);
    fill(doc, C.greenLight);
    doc.rect(M, y, CW, hTermo, 'F');
    fill(doc, C.green);
    doc.rect(M, y, 1.2, hTermo, 'F');
    color(doc, C.ink);
    font(doc, 'normal', 8.2);
    doc.text(TERMO, M + 5, y + 4.6, { maxWidth: CW - 9, align: 'justify', lineHeightFactor: 1.3 });
    y += hTermo + 5.2;

    // Assinaturas
    var hAss = 45.5;
    y = garantir(y, hAss);
    y = tituloSecao(doc, 'Assinaturas e controle de materiais', y);
    var gap = 12, sw = (CW - gap) / 2, ly = y + 10.5;
    stroke(doc, C.navy);
    doc.setLineWidth(0.35);
    doc.line(M, ly, M + sw, ly);
    doc.line(M + sw + gap, ly, PW - M, ly);
    color(doc, C.navy); font(doc, 'bold', 8.4);
    doc.text('Assinatura do solicitante', M + sw / 2, ly + 4, { align: 'center' });
    doc.text('Responsável pela entrega dos materiais', M + sw + gap + sw / 2, ly + 4, { align: 'center' });
    color(doc, C.soft); font(doc, 'normal', 7.6);
    doc.text(doc.splitTextToSize(txt(r.nome), sw)[0], M + sw / 2, ly + 7.8, { align: 'center' });
    doc.text('Nome legível e matrícula', M + sw + gap + sw / 2, ly + 7.8, { align: 'center' });

    // datas
    var dy = ly + 9.5, dh = 10;
    [{ l: 'Data de retirada', x: M }, { l: 'Data de devolução', x: M + sw + gap }].forEach(function (b) {
      stroke(doc, C.line); doc.setLineWidth(0.3);
      fill(doc, C.white);
      doc.roundedRect(b.x, dy, sw, dh, 1.6, 1.6, 'FD');
      color(doc, C.soft); font(doc, 'normal', 6.6);
      doc.text(b.l.toUpperCase(), b.x + 4, dy + 4);
      color(doc, C.navy); font(doc, 'normal', 9.2);
      doc.text('____ / ____ / ________      às  ____ : ____', b.x + 4, dy + 8.2);
    });

    // observações
    var oy = dy + dh + 2.2, oh = 10;
    stroke(doc, C.line);
    doc.roundedRect(M, oy, CW, oh, 1.6, 1.6, 'S');
    color(doc, C.soft); font(doc, 'normal', 6.6);
    doc.text('OBSERVAÇÕES (CONDIÇÕES NA ENTREGA E NA DEVOLUÇÃO)', M + 4, oy + 4);
    stroke(doc, C.line); doc.setLineWidth(0.2);
    doc.line(M + 4, oy + 7.8, PW - M - 4, oy + 7.8);
  }

  function rodapes(doc, cfg, r, paginas, emissao) {
    var n = doc.getNumberOfPages();
    var ultimaVia = null;
    for (var i = 1; i <= n; i++) {
      doc.setPage(i);
      var info = paginas[i] || { via: ultimaVia || '', continua: true };
      ultimaVia = info.via;
      if (info.continua) cabecalhoContinuacao(doc, cfg, r, info.via);
      stroke(doc, C.line);
      doc.setLineWidth(0.3);
      doc.line(M, PH - 13, PW - M, PH - 13);
      fill(doc, C.green);
      doc.rect(M, PH - 13.4, 18, 0.8, 'F');
      font(doc, 'bold', 7.4); color(doc, C.navy);
      doc.text('Protocolo ' + r.protocolo, M, PH - 8.2);
      var w = doc.getTextWidth('Protocolo ' + r.protocolo + '   ');
      color(doc, C.green);
      doc.text(info.via, M + w, PH - 8.2);
      font(doc, 'normal', 7.2); color(doc, C.soft);
      doc.text('Emitido em ' + emissao, PW / 2 + 22, PH - 8.2, { align: 'center' });
      doc.text('Página ' + i + ' de ' + n, PW - M, PH - 8.2, { align: 'right' });
    }
  }

  function gerarReserva(registro) {
    var r = JSON.parse(JSON.stringify(registro)); // cópia: o registro nunca é alterado
    var cfg = global.Store.getConfig();
    var doc = newDoc('portrait');
    var emissao = agora();
    var paginas = {};
    doc.setProperties({
      title: 'Solicitação de Reserva ' + r.protocolo,
      subject: 'Solicitação de reserva – exposição no pátio',
      author: cfg.instituicao,
      creator: 'Gerenciador de Reservas – Exposições no Pátio'
    });
    desenharVia(doc, cfg, r, 'VIA DO SOLICITANTE', emissao, paginas);
    doc.addPage();
    desenharVia(doc, cfg, r, 'VIA DA ADMINISTRAÇÃO', emissao, paginas);
    rodapes(doc, cfg, r, paginas, emissao);
    var nome = 'Reserva_' + r.protocolo.replace('/', '-') + '_' + slug(r.nome) + '.pdf';
    doc.save(nome);
    return nome;
  }

  /* ======================================================================
     RELATÓRIO CONSOLIDADO (A4 paisagem)
     ====================================================================== */
  function gerarRelatorio(registros, opcoes) {
    opcoes = opcoes || {};
    var lista = JSON.parse(JSON.stringify(registros)).sort(function (a, b) {
      return (a.data + (a.horaInicio || '') + String(a.seq).padStart(6, '0'))
        .localeCompare(b.data + (b.horaInicio || '') + String(b.seq).padStart(6, '0'));
    });
    var cfg = global.Store.getConfig();
    var doc = newDoc('landscape');
    var W = 297, H = 210, m = 14;
    var emissao = agora();
    var periodo = opcoes.de || opcoes.ate
      ? 'Período: ' + (opcoes.de ? fmtData(opcoes.de) : 'início') + ' a ' + (opcoes.ate ? fmtData(opcoes.ate) : 'atual')
      : 'Período: todas as reservas';

    doc.setProperties({
      title: 'Relatório Consolidado de Reservas',
      subject: 'Exposições no pátio', author: cfg.instituicao,
      creator: 'Gerenciador de Reservas – Exposições no Pátio'
    });

    function header(primeira) {
      var h = primeira ? 28 : 15;
      fill(doc, C.navy); doc.rect(0, 0, W, h, 'F');
      fill(doc, C.green); doc.rect(0, h, W, 1.1, 'F');
      if (primeira) {
        emblema(doc, m, 6, 9);
        color(doc, C.white); font(doc, 'bold', 9);
        doc.text(doc.splitTextToSize(cfg.instituicao, 150)[0], m + 12, 9.8);
        color(doc, C.headSoft); font(doc, 'normal', 7.6);
        doc.text(doc.splitTextToSize(cfg.setor, 150)[0], m + 12, 13.8);
        color(doc, C.white); font(doc, 'bold', 13.5);
        doc.setCharSpace(0.15);
        doc.text('RELATÓRIO CONSOLIDADO DE RESERVAS – EXPOSIÇÕES NO PÁTIO', m, 23);
        doc.setCharSpace(0);
        font(doc, 'normal', 8); color(doc, C.headSoft);
        doc.text(periodo, W - m, 10, { align: 'right' });
        doc.text('Emitido em ' + emissao, W - m, 14.5, { align: 'right' });
      } else {
        color(doc, C.white); font(doc, 'bold', 8.5);
        doc.text('RELATÓRIO CONSOLIDADO DE RESERVAS – EXPOSIÇÕES NO PÁTIO', m, 9.4);
        font(doc, 'normal', 8); color(doc, C.headSoft);
        doc.text(periodo, W - m, 9.4, { align: 'right' });
      }
    }

    header(true);

    // Indicadores
    var cont = { Pendente: 0, Aprovada: 0, 'Concluída': 0, Cancelada: 0 };
    var itens = 0;
    lista.forEach(function (r) { cont[r.status] = (cont[r.status] || 0) + 1; itens += global.Store.totalMateriais(r); });
    var cards = [
      { l: 'Reservas', v: lista.length, c: C.navy },
      { l: 'Pendentes', v: cont.Pendente, c: STATUS_COR.Pendente },
      { l: 'Aprovadas', v: cont.Aprovada, c: STATUS_COR.Aprovada },
      { l: 'Concluídas', v: cont['Concluída'], c: STATUS_COR['Concluída'] },
      { l: 'Canceladas', v: cont.Cancelada, c: STATUS_COR.Cancelada },
      { l: 'Itens solicitados', v: itens, c: C.green }
    ];
    var gap = 4, cw = (W - 2 * m - gap * (cards.length - 1)) / cards.length, cy = 34;
    cards.forEach(function (k, i) {
      var x = m + i * (cw + gap);
      fill(doc, C.gray); doc.roundedRect(x, cy, cw, 14, 1.8, 1.8, 'F');
      fill(doc, k.c); doc.rect(x, cy + 2.5, 1.1, 9, 'F');
      color(doc, C.soft); font(doc, 'normal', 6.8);
      doc.text(k.l.toUpperCase(), x + 4.5, cy + 5.2);
      color(doc, k.c); font(doc, 'bold', 13);
      doc.text(String(k.v), x + 4.5, cy + 11.4);
    });

    // Tabelas agrupadas por mês (ordem cronológica)
    var grupos = [];
    lista.forEach(function (r) {
      var p = r.data.split('-');
      var mes = MESES[+p[1] - 1] + ' de ' + p[0];
      if (!grupos.length || grupos[grupos.length - 1].mes !== mes) grupos.push({ mes: mes, rows: [] });
      var mats = global.Store.materiaisDe(r);
      var matsTxt = mats.length
        ? mats.map(function (x) { return x.qtd + ' × ' + x.nome + (x.obs ? ' (' + x.obs + ')' : ''); }).join('\n')
        : 'Nenhum material';
      var desc = (r.descricao || '').trim();
      if (desc.length > 180) desc = desc.slice(0, 177).trim() + '…';
      grupos[grupos.length - 1].rows.push([
        r.protocolo,
        fmtData(r.data) + ' (' + diaSemana(r.data) + ')\nRealização: ' + intervalo(r.horaInicio, r.horaFim) +
          '\nMontagem: ' + hora(r.horaMontagem) + '\nDesmontagem: ' + hora(r.horaDesmontagem),
        txt(r.nome) + '\n' + txt(global.Store.vinculo(r)) + (r.contato ? '\n' + r.contato : '') + '\nResp.: ' + txt(r.responsavel),
        txt(r.atividade) + (desc ? '\n' + desc : ''),
        matsTxt,
        r.status
      ]);
    });
    if (!grupos.length) grupos.push({ mes: '', rows: [[{ content: 'Nenhuma reserva no período selecionado.', colSpan: 6, styles: { halign: 'center', textColor: C.soft } }]] });

    var yTab = 56, limite = H - 16;
    grupos.forEach(function (g, gi) {
      if (gi > 0) yTab = doc.lastAutoTable.finalY + 7;
      if (yTab + 32 > limite) { doc.addPage(); header(false); yTab = 24; }
      if (g.mes) {
        fill(doc, C.green); doc.rect(m, yTab - 3, 1.2, 3.8, 'F');
        color(doc, C.green); font(doc, 'bold', 8.6);
        doc.setCharSpace(0.4);
        doc.text(g.mes.toUpperCase(), m + 3.4, yTab);
        doc.setCharSpace(0);
        color(doc, C.soft); font(doc, 'normal', 7.6);
        doc.text(g.rows.length + (g.rows.length === 1 ? ' reserva' : ' reservas'), W - m, yTab, { align: 'right' });
        yTab += 3;
      }
      tabela(g.rows, yTab);
    });

    function tabela(body, startY) {
    doc.autoTable({
      startY: startY,
      margin: { left: m, right: m, top: 22, bottom: 16 },
      head: [['Protocolo', 'Data e horários', 'Solicitante', 'Atividade', 'Materiais solicitados', 'Situação']],
      body: body,
      theme: 'plain',
      rowPageBreak: 'avoid',
      styles: { font: 'helvetica', fontSize: 8, textColor: C.ink, cellPadding: { top: 2.4, bottom: 2.4, left: 3, right: 3 }, valign: 'top', overflow: 'linebreak', lineColor: C.line },
      headStyles: { fillColor: C.blue, textColor: C.white, fontStyle: 'bold', fontSize: 7.8, valign: 'middle' },
      alternateRowStyles: { fillColor: C.gray },
      columnStyles: {
        0: { cellWidth: 27, fontStyle: 'bold', textColor: C.navy },
        1: { cellWidth: 44 },
        2: { cellWidth: 54 },
        3: { cellWidth: 'auto' },
        4: { cellWidth: 58 },
        5: { cellWidth: 24, fontStyle: 'bold' }
      },
      didParseCell: function (d) {
        if (d.section === 'body' && d.column.index === 5 && STATUS_COR[d.cell.raw]) {
          d.cell.styles.textColor = STATUS_COR[d.cell.raw];
        }
        if (d.section === 'body' && d.row.raw.length > 1) {
          d.cell.styles.lineWidth = { bottom: 0.2 };
        }
      },
      didDrawCell: function (d) {
        // destaca a primeira linha (nome / título) das colunas Solicitante e Atividade
        if (d.section === 'body' && (d.column.index === 2 || d.column.index === 3) && d.row.raw.length > 1) {
          var first = d.cell.text[0];
          if (!first) return;
          var fs = d.cell.styles.fontSize;
          var bg = d.cell.styles.fillColor;
          var x = d.cell.x + d.cell.padding('left');
          var y = d.cell.y + d.cell.padding('top');
          var lh = fs * 1.15 / doc.internal.scaleFactor;
          if (bg && bg !== false) { fill(doc, bg); } else { fill(doc, C.white); }
          doc.rect(x - 0.2, y - 0.2, d.cell.width - d.cell.padding('horizontal') + 0.4, lh + 0.6, 'F');
          font(doc, 'bold', fs); color(doc, C.navy);
          doc.text(first, x, y + lh * 0.8);
        }
      },
      didDrawPage: function () {
        if (doc.getNumberOfPages() > 1 && doc.getCurrentPageInfo().pageNumber > 1) header(false);
      }
    });
    }

    var n = doc.getNumberOfPages();
    for (var i = 1; i <= n; i++) {
      doc.setPage(i);
      stroke(doc, C.line); doc.setLineWidth(0.3);
      doc.line(m, H - 10.5, W - m, H - 10.5);
      fill(doc, C.green); doc.rect(m, H - 10.9, 18, 0.8, 'F');
      font(doc, 'normal', 7.2); color(doc, C.soft);
      doc.text(cfg.instituicao + '  •  Relatório consolidado de reservas  •  ' + lista.length + ' registro(s)', m, H - 6);
      doc.text('Página ' + i + ' de ' + n, W - m, H - 6, { align: 'right' });
    }

    var sufixo = opcoes.de || opcoes.ate ? (opcoes.de || 'inicio') + '_a_' + (opcoes.ate || 'atual') : 'todas';
    var nome = 'Relatorio_Reservas_' + sufixo + '.pdf';
    doc.save(nome);
    return nome;
  }

  global.PDF = { gerarReserva: gerarReserva, gerarRelatorio: gerarRelatorio, fmtData: fmtData, diaSemana: diaSemana };
})(window);
