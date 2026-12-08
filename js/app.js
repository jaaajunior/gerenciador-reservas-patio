/* Interface do Gerenciador de Reservas – Exposições no Pátio */
(function () {
  'use strict';

  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  var VIEWS = {
    dashboard: { t: 'Painel', s: 'Visão geral das reservas e próximas exposições' },
    reservas: { t: 'Reservas', s: 'Gerencie as solicitações cadastradas' },
    form: { t: 'Nova reserva', s: 'Preencha os dados da solicitação' },
    relatorio: { t: 'Relatório PDF', s: 'Exportação consolidada das reservas' }
  };
  var STATUS_CLASS = { 'Pendente': 's-pendente', 'Aprovada': 's-aprovada', 'Concluída': 's-concluida', 'Cancelada': 's-cancelada' };
  var ICON = {
    eye: '<svg viewBox="0 0 24 24"><path d="M12 5C6.5 5 2.7 9.3 1.5 12c1.2 2.7 5 7 10.5 7s9.3-4.3 10.5-7C21.3 9.3 17.5 5 12 5zm0 11.5a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9zm0-2.3a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4z"/></svg>',
    edit: '<svg viewBox="0 0 24 24"><path d="M4 17.3V20h2.7l8-8-2.7-2.7zM19.7 7a1 1 0 0 0 0-1.4l-1.3-1.3a1 1 0 0 0-1.4 0l-1.6 1.6 2.7 2.7z"/></svg>',
    del: '<svg viewBox="0 0 24 24"><path d="M7 6h10l-1 14H8zm2-3h6l1 2h4v2H4V5h4z"/></svg>',
    pdf: '<svg viewBox="0 0 24 24"><path d="M6 2h9l5 5v15H6zm8 1.5V8h4.5M8.5 17.5h7M12 10.5v5m0 0-2.3-2.3M12 15.5l2.3-2.3" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    ok: '<svg viewBox="0 0 24 24"><path d="m9.5 16.2-4.2-4.2-1.4 1.4 5.6 5.6 12-12-1.4-1.4z" fill="#7fd3ae"/></svg>',
    err: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-2h2zm0-4h-2V7h2z" fill="#F09A9A"/></svg>'
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function hoje() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function ordenar(lista) {
    return lista.sort(function (a, b) {
      return (a.data + (a.horaInicio || '')).localeCompare(b.data + (b.horaInicio || '')) || a.seq - b.seq;
    });
  }
  function horario(r) { return (r.horaInicio || '—') + ' – ' + (r.horaFim || '—'); }
  function badge(st) { return '<span class="badge ' + (STATUS_CLASS[st] || '') + '">' + esc(st) + '</span>'; }

  /* ---------- Toast ---------- */
  function toast(msg, tipo) {
    var el = document.createElement('div');
    el.className = 'toast' + (tipo === 'error' ? ' error' : '');
    el.innerHTML = (tipo === 'error' ? ICON.err : ICON.ok) + '<span>' + esc(msg) + '</span>';
    $('#toasts').appendChild(el);
    setTimeout(function () { el.classList.add('out'); setTimeout(function () { el.remove(); }, 300); }, 3200);
  }

  /* ---------- Navegação ---------- */
  var viewAtual = 'dashboard';
  function go(view, opts) {
    if (view === 'form' && !(opts && opts.keep)) resetForm();
    viewAtual = view;
    $$('.view').forEach(function (v) { v.classList.toggle('active', v.id === 'view-' + view); });
    $$('.nav-item').forEach(function (n) { n.classList.toggle('active', n.dataset.view === view); });
    var info = VIEWS[view];
    var editando = view === 'form' && $('#editId').value ? Store.get($('#editId').value) : null;
    $('#pageTitle').textContent = editando ? 'Editar reserva' : info.t;
    $('#pageSub').textContent = editando ? 'Alterando o protocolo ' + editando.protocolo : info.s;
    closeMenu();
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openMenu() { $('#sidebar').classList.add('open'); $('#backdrop').classList.add('show'); }
  function closeMenu() { $('#sidebar').classList.remove('open'); $('#backdrop').classList.remove('show'); }

  /* ---------- Painel ---------- */
  function proximas(lista) {
    var h = hoje();
    return ordenar(lista.filter(function (r) {
      return r.data >= h && (r.status === 'Pendente' || r.status === 'Aprovada');
    }));
  }

  function renderDashboard() {
    var lista = Store.all();
    var prox = proximas(lista);
    $('#kpiTotal').textContent = lista.length;
    $('#kpiPend').textContent = lista.filter(function (r) { return r.status === 'Pendente'; }).length;
    $('#kpiAprov').textContent = lista.filter(function (r) { return r.status === 'Aprovada'; }).length;
    $('#kpiProx').textContent = prox.length;
    var box = $('#proximasList');
    if (!prox.length) {
      box.innerHTML = '<div class="empty"><p>Nenhuma exposição programada.</p><button class="btn btn-primary btn-sm" data-goto="form">Cadastrar reserva</button></div>';
      return;
    }
    box.innerHTML = prox.slice(0, 8).map(function (r) {
      var p = r.data.split('-');
      var mes = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][+p[1] - 1];
      return '<div class="up-item" data-ver="' + r.id + '" tabindex="0" role="button">' +
        '<div class="up-date"><b>' + p[2] + '</b><span>' + mes + '</span></div>' +
        '<div class="up-info"><strong>' + esc(r.atividade) + '</strong><span>' + esc(r.nome) + ' · ' + esc(Store.vinculo(r)) +
        ' · ' + horario(r) + ' · ' + Store.totalMateriais(r) + ' itens</span></div>' + badge(r.status) + '</div>';
    }).join('');
  }

  /* ---------- Listagem ---------- */
  function filtrados() {
    var q = $('#fBusca').value.trim().toLowerCase();
    var de = $('#fDe').value, ate = $('#fAte').value, st = $('#fStatus').value;
    return ordenar(Store.all().filter(function (r) {
      if (st && r.status !== st) return false;
      if (de && r.data < de) return false;
      if (ate && r.data > ate) return false;
      if (q) {
        var alvo = [r.nome, r.responsavel, r.atividade, r.protocolo, r.curso, Store.areaDe(r), r.modalidade].join(' ').toLowerCase();
        if (alvo.indexOf(q) < 0) return false;
      }
      return true;
    }));
  }

  function renderLista() {
    var lista = filtrados();
    $('#tbody').innerHTML = lista.map(function (r) {
      return '<tr>' +
        '<td data-label="Protocolo"><span class="proto">' + esc(r.protocolo) + '</span></td>' +
        '<td data-label="Solicitante"><div><span class="strong">' + esc(r.nome) + '</span><span class="sub">' + esc(Store.vinculo(r)) + '</span></div></td>' +
        '<td data-label="Atividade">' + esc(r.atividade) + '</td>' +
        '<td data-label="Data" class="nowrap">' + PDF.fmtData(r.data) + '</td>' +
        '<td data-label="Horário" class="nowrap">' + horario(r) + '</td>' +
        '<td data-label="Materiais" class="num">' + Store.totalMateriais(r) + '</td>' +
        '<td data-label="Situação">' + badge(r.status) + '</td>' +
        '<td class="actions-cell"><div class="row-actions">' +
          '<button class="icon-btn" title="Visualizar" aria-label="Visualizar" data-ver="' + r.id + '">' + ICON.eye + '</button>' +
          '<button class="icon-btn" title="Editar" aria-label="Editar" data-editar="' + r.id + '">' + ICON.edit + '</button>' +
          '<button class="icon-btn pdf" title="Gerar PDF" aria-label="Gerar PDF" data-pdf="' + r.id + '">' + ICON.pdf + '</button>' +
          '<button class="icon-btn del" title="Excluir" aria-label="Excluir" data-excluir="' + r.id + '">' + ICON.del + '</button>' +
        '</div></td></tr>';
    }).join('');
    var vazio = !lista.length;
    $('#tabela').classList.toggle('hidden', vazio);
    $('#emptyList').classList.toggle('hidden', !vazio);
    $('#emptyList p').textContent = Store.all().length ? 'Nenhuma reserva corresponde aos filtros.' : 'Nenhuma reserva cadastrada ainda.';
  }

  /* ---------- Formulário ---------- */
  function linhaMaterialFixo(m) {
    return '<div class="mat-row" data-mat="' + m.id + '">' +
      '<span class="mat-name">' + esc(m.nome) + '</span>' +
      qtyHTML('q-' + m.id, m.nome) +
      '<input class="mat-obs" placeholder="Observação (opcional)" maxlength="120" aria-label="Observação ' + esc(m.nome) + '">' +
      '<span></span></div>';
  }
  function qtyHTML(id, nome) {
    return '<div class="qty"><button type="button" data-step="-1" aria-label="Diminuir">−</button>' +
      '<input type="number" min="0" max="999" step="1" value="0" class="mat-qtd" id="' + id + '" aria-label="Quantidade ' + esc(nome) + '">' +
      '<button type="button" data-step="1" aria-label="Aumentar">+</button></div>';
  }
  var customSeq = 0;
  function addCustom(item) {
    customSeq++;
    var div = document.createElement('div');
    div.className = 'mat-row custom';
    div.innerHTML = '<input class="mat-nome" placeholder="Nome do material" maxlength="80" aria-label="Nome do material">' +
      qtyHTML('qc-' + customSeq, 'material personalizado') +
      '<input class="mat-obs" placeholder="Observação (opcional)" maxlength="120" aria-label="Observação">' +
      '<button type="button" class="icon-btn del" data-remover aria-label="Remover material" title="Remover">' + ICON.del + '</button>';
    $('#materiaisCustom').appendChild(div);
    if (item) {
      $('.mat-nome', div).value = item.nome || '';
      $('.mat-qtd', div).value = item.qtd || 0;
      $('.mat-obs', div).value = item.obs || '';
    } else {
      $('.mat-qtd', div).value = 1;
      $('.mat-nome', div).focus();
    }
    marcarQtd(div);
    atualizarHint();
  }
  function atualizarHint() { $('#customHint').classList.toggle('hidden', $$('#materiaisCustom .mat-row').length > 0); }
  function marcarQtd(row) { row.classList.toggle('has-qty', (parseInt($('.mat-qtd', row).value, 10) || 0) > 0); }

  var CAMPOS = ['nome', 'modalidade', 'contato', 'responsavel', 'atividade', 'descricao', 'data', 'horaInicio', 'horaFim', 'horaMontagem', 'horaDesmontagem', 'observacoes'];

  function preencherCursos(sel) {
    var area = Store.AREAS.find(function (a) { return a.nome === $('#area').value; });
    var c = $('#curso');
    if (!area) {
      c.innerHTML = '<option value="">Selecione a área primeiro</option>';
      c.disabled = true;
      return;
    }
    c.disabled = false;
    c.innerHTML = '<option value="">Toda a área (sem curso específico)</option>' +
      area.cursos.map(function (n) { return '<option>' + esc(n) + '</option>'; }).join('');
    if (sel && area.cursos.indexOf(sel) < 0) c.insertAdjacentHTML('beforeend', '<option>' + esc(sel) + '</option>');
    c.value = sel || '';
  }

  function resetForm() {
    $('#form').reset();
    preencherCursos('');
    $('#editId').value = '';
    $('#materiaisCustom').innerHTML = '';
    $$('#materiaisFixos .mat-row').forEach(marcarQtd);
    $$('.invalid').forEach(function (e) { e.classList.remove('invalid'); });
    $('#btnSalvar').textContent = 'Salvar reserva';
    atualizarHint();
  }

  function preencher(r) {
    resetForm();
    $('#editId').value = r.id;
    CAMPOS.forEach(function (c) { $('#' + c).value = r[c] || ''; });
    $('#area').value = Store.areaDe(r);
    preencherCursos(r.curso || '');
    Store.MATERIAIS_PADRAO.forEach(function (m) {
      var it = (r.materiais || {})[m.id] || {};
      var row = $('[data-mat="' + m.id + '"]');
      $('.mat-qtd', row).value = it.qtd || 0;
      $('.mat-obs', row).value = it.obs || '';
      marcarQtd(row);
    });
    (r.personalizados || []).forEach(addCustom);
    var radio = $('input[name="status"][value="' + r.status + '"]');
    if (radio) radio.checked = true;
    $('#btnSalvar').textContent = 'Salvar alterações';
  }

  function coletar() {
    var d = {};
    CAMPOS.forEach(function (c) { d[c] = $('#' + c).value.trim(); });
    d.area = $('#area').value;
    d.curso = $('#curso').value;
    d.materiais = {};
    Store.MATERIAIS_PADRAO.forEach(function (m) {
      var row = $('[data-mat="' + m.id + '"]');
      d.materiais[m.id] = { qtd: Math.max(0, parseInt($('.mat-qtd', row).value, 10) || 0), obs: $('.mat-obs', row).value.trim() };
    });
    d.personalizados = $$('#materiaisCustom .mat-row').map(function (row) {
      return { nome: $('.mat-nome', row).value.trim(), qtd: Math.max(0, parseInt($('.mat-qtd', row).value, 10) || 0), obs: $('.mat-obs', row).value.trim() };
    }).filter(function (x) { return x.nome; });
    d.status = $('input[name="status"]:checked').value;
    return d;
  }

  function validar() {
    $$('.invalid').forEach(function (e) { e.classList.remove('invalid'); });
    var erros = [];
    ['nome', 'area', 'responsavel', 'atividade', 'data', 'horaInicio', 'horaFim'].forEach(function (c) {
      if (!$('#' + c).value.trim()) { $('#' + c).classList.add('invalid'); erros.push(c); }
    });
    var hi = $('#horaInicio').value, hf = $('#horaFim').value;
    if (hi && hf && hf <= hi) { $('#horaFim').classList.add('invalid'); erros.push('horaFim'); toast('O horário final deve ser posterior ao inicial.', 'error'); return false; }
    $$('#materiaisCustom .mat-row').forEach(function (row) {
      var n = $('.mat-nome', row), q = parseInt($('.mat-qtd', row).value, 10) || 0;
      if (!n.value.trim() && q > 0) { n.classList.add('invalid'); erros.push('custom'); }
    });
    if (erros.length) {
      toast('Preencha os campos obrigatórios destacados.', 'error');
      var first = $('.invalid'); if (first) first.focus();
      return false;
    }
    return true;
  }

  function salvar(e) {
    e.preventDefault();
    if (!validar()) return;
    var d = coletar();
    var id = $('#editId').value;
    try {
      var r;
      if (id) { r = Store.update(id, d); toast('Reserva ' + r.protocolo + ' atualizada.'); }
      else { r = Store.create(d); toast('Reserva registrada: protocolo ' + r.protocolo + '.'); }
      resetForm();
      go('reservas');
    } catch (err) {
      toast('Não foi possível salvar: ' + err.message, 'error');
    }
  }

  /* ---------- Modal ---------- */
  var ultimoFoco = null;
  function abrirModal(titulo, corpo, botoes, pequeno) {
    ultimoFoco = document.activeElement;
    $('#modalTitle').textContent = titulo;
    $('#modalBody').innerHTML = corpo;
    $('#modalFoot').innerHTML = '';
    (botoes || []).forEach(function (b) {
      var el = document.createElement('button');
      el.type = 'button'; el.className = 'btn ' + b.cls; el.innerHTML = b.html;
      el.addEventListener('click', b.fn);
      $('#modalFoot').appendChild(el);
    });
    $('.modal-box').classList.toggle('sm', !!pequeno);
    $('#modal').hidden = false;
    document.body.style.overflow = 'hidden';
    var f = $('#modalFoot .btn:last-child') || $('#modal [data-close]'); f.focus();
  }
  function fecharModal() {
    $('#modal').hidden = true;
    document.body.style.overflow = '';
    if (ultimoFoco && ultimoFoco.focus) ultimoFoco.focus();
  }

  function ver(id) {
    var r = Store.get(id);
    if (!r) return;
    var mats = Store.materiaisDe(r);
    function campo(l, v, full) { return '<div' + (full ? ' class="full"' : '') + '><span>' + l + '</span><p>' + (v ? esc(v) : '—') + '</p></div>'; }
    var corpo =
      '<div class="detail-top"><div><small>Protocolo</small><span class="proto">' + esc(r.protocolo) + '</span></div>' + badge(r.status) + '</div>' +
      '<div class="dsec"><h4>Solicitante</h4><div class="dgrid">' +
        campo('Nome completo', r.nome) + campo('Área', Store.areaDe(r)) +
        campo('Curso', r.curso || 'Toda a área') + campo('Modalidade', r.modalidade) +
        campo('Contato', r.contato) + campo('Responsável pela solicitação', r.responsavel) + '</div></div>' +
      '<div class="dsec"><h4>Atividade</h4><div class="dgrid">' +
        campo('Nome ou título', r.atividade, true) + campo('Descrição / finalidade', r.descricao, true) +
        campo('Data', PDF.fmtData(r.data) + ' (' + PDF.diaSemana(r.data) + ')') + campo('Realização', horario(r)) +
        campo('Montagem', r.horaMontagem) + campo('Desmontagem', r.horaDesmontagem) +
        campo('Observações adicionais', r.observacoes, true) + '</div></div>' +
      '<div class="dsec"><h4>Materiais</h4>' + (mats.length
        ? '<table class="mini-table"><thead><tr><th>Material</th><th class="num">Qtd.</th><th>Observações</th></tr></thead><tbody>' +
          mats.map(function (m) { return '<tr><td>' + esc(m.nome) + '</td><td class="num"><b>' + m.qtd + '</b></td><td>' + (esc(m.obs) || '—') + '</td></tr>'; }).join('') +
          '</tbody></table>'
        : '<p class="muted">Nenhum material solicitado.</p>') + '</div>';
    abrirModal('Detalhes da reserva', corpo, [
      { cls: 'btn-ghost', html: ICON.del + 'Excluir', fn: function () { excluir(id); } },
      { cls: 'btn-ghost', html: ICON.edit + 'Editar', fn: function () { fecharModal(); editar(id); } },
      { cls: 'btn-primary', html: ICON.pdf + 'Gerar PDF', fn: function () { gerarPDF(id); } }
    ]);
  }

  function editar(id) {
    var r = Store.get(id);
    if (!r) return;
    preencher(r);
    go('form', { keep: true });
  }

  function excluir(id) {
    var r = Store.get(id);
    if (!r) return;
    abrirModal('Excluir reserva',
      '<p>Deseja realmente excluir a reserva <b>' + esc(r.protocolo) + '</b> – “' + esc(r.atividade) + '”?</p>' +
      '<p class="muted small">Esta ação não pode ser desfeita. O número de protocolo não será reutilizado.</p>',
      [
        { cls: 'btn-ghost', html: 'Cancelar', fn: fecharModal },
        { cls: 'btn-danger', html: ICON.del + 'Excluir', fn: function () {
          Store.remove(id); fecharModal(); render(); toast('Reserva ' + r.protocolo + ' excluída.');
        } }
      ], true);
  }

  function gerarPDF(id) {
    var r = Store.get(id);
    if (!r) return;
    try {
      PDF.gerarReserva(r);
      toast('PDF da reserva ' + r.protocolo + ' gerado (2 vias).');
    } catch (err) {
      console.error(err);
      toast('Falha ao gerar o PDF: ' + err.message, 'error');
    }
  }

  /* ---------- Relatório ---------- */
  function selecaoRelatorio() {
    var porPeriodo = $('input[name="periodo"]:checked').value === 'periodo';
    var de = porPeriodo ? $('#rDe').value : '', ate = porPeriodo ? $('#rAte').value : '';
    var incCanc = $('#rCanceladas').checked;
    var lista = Store.all().filter(function (r) {
      if (!incCanc && r.status === 'Cancelada') return false;
      if (de && r.data < de) return false;
      if (ate && r.data > ate) return false;
      return true;
    });
    return { lista: lista, de: de, ate: ate, porPeriodo: porPeriodo };
  }
  function renderRelatorio() {
    var porPeriodo = $('input[name="periodo"]:checked').value === 'periodo';
    $('#rDe').disabled = $('#rAte').disabled = !porPeriodo;
    var n = selecaoRelatorio().lista.length;
    $('#rCount').textContent = n + (n === 1 ? ' reserva será incluída' : ' reservas serão incluídas');
  }
  function gerarRelatorio() {
    var s = selecaoRelatorio();
    if (s.porPeriodo && !s.de && !s.ate) { toast('Informe ao menos uma data do período.', 'error'); return; }
    if (s.de && s.ate && s.ate < s.de) { toast('A data final deve ser posterior à inicial.', 'error'); return; }
    if (!s.lista.length) { toast('Não há reservas para o período selecionado.', 'error'); return; }
    try {
      PDF.gerarRelatorio(s.lista, { de: s.de, ate: s.ate });
      toast('Relatório gerado com ' + s.lista.length + ' reserva(s).');
    } catch (err) {
      console.error(err);
      toast('Falha ao gerar o relatório: ' + err.message, 'error');
    }
  }

  /* ---------- Configuração institucional ---------- */
  function config() {
    var c = Store.getConfig();
    abrirModal('Identificação institucional',
      '<p class="muted small" style="margin-top:0">Exibida no cabeçalho dos documentos PDF.</p>' +
      '<div class="grid" style="grid-template-columns:1fr">' +
      '<label class="field"><span>Nome da instituição</span><input id="cfgInst" maxlength="90" value="' + esc(c.instituicao) + '"></label>' +
      '<label class="field"><span>Setor responsável</span><input id="cfgSetor" maxlength="90" value="' + esc(c.setor) + '"></label></div>',
      [
        { cls: 'btn-ghost', html: 'Cancelar', fn: fecharModal },
        { cls: 'btn-primary', html: 'Salvar', fn: function () {
          var inst = $('#cfgInst').value.trim(), setor = $('#cfgSetor').value.trim();
          if (!inst) { $('#cfgInst').classList.add('invalid'); return; }
          Store.setConfig({ instituicao: inst, setor: setor });
          fecharModal(); toast('Identificação institucional atualizada.');
        } }
      ], true);
  }

  /* ---------- Render geral ---------- */
  function render() {
    if (viewAtual === 'dashboard') renderDashboard();
    if (viewAtual === 'reservas') renderLista();
    if (viewAtual === 'relatorio') renderRelatorio();
  }

  /* ---------- Eventos ---------- */
  function init() {
    if (!window.localStorage) { toast('Este navegador não permite armazenamento local.', 'error'); }
    $('#materiaisFixos').innerHTML = Store.MATERIAIS_PADRAO.map(linhaMaterialFixo).join('');
    $('#area').insertAdjacentHTML('beforeend', Store.AREAS.map(function (a) { return '<option>' + esc(a.nome) + '</option>'; }).join(''));
    $('#area').addEventListener('change', function () { preencherCursos(''); });

    document.addEventListener('click', function (e) {
      var t = e.target.closest('button, [data-ver]');
      if (!t) return;
      if (t.dataset.view) return go(t.dataset.view);
      if (t.dataset.goto) return go(t.dataset.goto);
      if (t.dataset.ver) { if ($('#modal').hidden === false) fecharModal(); return ver(t.dataset.ver); }
      if (t.dataset.editar) return editar(t.dataset.editar);
      if (t.dataset.pdf) return gerarPDF(t.dataset.pdf);
      if (t.dataset.excluir) return excluir(t.dataset.excluir);
      if (t.hasAttribute('data-close')) return fecharModal();
      if (t.hasAttribute('data-remover')) { t.closest('.mat-row').remove(); atualizarHint(); return; }
      if (t.dataset.step) {
        var inp = $('.mat-qtd', t.parentNode);
        inp.value = Math.min(999, Math.max(0, (parseInt(inp.value, 10) || 0) + parseInt(t.dataset.step, 10)));
        marcarQtd(t.closest('.mat-row'));
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !$('#modal').hidden) fecharModal();
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.up-item')) { e.preventDefault(); ver(e.target.dataset.ver); }
    });
    $('#modal').addEventListener('click', function (e) { if (e.target === this) fecharModal(); });
    document.addEventListener('input', function (e) {
      if (e.target.classList.contains('mat-qtd')) marcarQtd(e.target.closest('.mat-row'));
      if (e.target.classList.contains('invalid') && e.target.value.trim()) e.target.classList.remove('invalid');
    });
    document.addEventListener('change', function (e) {
      if (e.target.classList.contains('invalid') && e.target.value.trim()) e.target.classList.remove('invalid');
    });

    $('#form').addEventListener('submit', salvar);
    $('#btnCancelar').addEventListener('click', function () { var ed = $('#editId').value; resetForm(); go(ed ? 'reservas' : 'dashboard'); });
    $('#addMaterial').addEventListener('click', function () { addCustom(); });
    $('#menuBtn').addEventListener('click', openMenu);
    $('#backdrop').addEventListener('click', closeMenu);
    $('#btnConfig').addEventListener('click', function () { closeMenu(); config(); });
    ['#fBusca', '#fDe', '#fAte', '#fStatus'].forEach(function (s) { $(s).addEventListener('input', renderLista); });
    $('#fLimpar').addEventListener('click', function () { ['#fBusca', '#fDe', '#fAte', '#fStatus'].forEach(function (s) { $(s).value = ''; }); renderLista(); });
    $$('input[name="periodo"], #rDe, #rAte, #rCanceladas').forEach(function (el) { el.addEventListener('change', renderRelatorio); });
    $('#btnRelatorio').addEventListener('click', gerarRelatorio);

    // Sincroniza entre abas abertas
    window.addEventListener('storage', render);
    render();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
