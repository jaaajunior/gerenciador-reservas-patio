/* Armazenamento local (localStorage) das reservas. */
(function (global) {
  'use strict';

  var KEY_DATA = 'reservasPatio.registros.v1';
  var KEY_SEQ = 'reservasPatio.sequencia.v1';
  var KEY_CFG = 'reservasPatio.config.v1';

  var MATERIAIS_PADRAO = [
    { id: 'mesas', nome: 'Mesas' },
    { id: 'banners', nome: 'Suportes de banner' },
    { id: 'toalhas', nome: 'Toalhas de mesa' },
    { id: 'tomadas', nome: 'Tomadas e extensões elétricas' },
    { id: 'cadeiras', nome: 'Cadeiras' }
  ];

  var AREAS = [
    { nome: 'Tecnologia e Engenharias', cursos: ['Análise e Desenvolvimento de Sistemas', 'Engenharia da Computação', 'Engenharia de Software'] },
    { nome: 'Gestão e Negócios', cursos: ['Administração', 'Ciências Contábeis', 'Gestão Financeira', 'Logística'] },
    { nome: 'Saúde', cursos: ['Biomedicina', 'Educação Física', 'Enfermagem', 'Farmácia', 'Fisioterapia', 'Fonoaudiologia', 'Medicina', 'Nutrição', 'Psicologia', 'Radiologia', 'Terapia Ocupacional'] },
    { nome: 'Arquitetura e Design', cursos: ['Arquitetura e Urbanismo', 'Design de Interiores'] },
    { nome: 'Ciências Jurídicas', cursos: ['Direito'] }
  ];
  var AREA_ANTIGA = { 'Arquitetura e Interiores': 'Arquitetura e Design' };

  /* Área do registro (registros antigos guardavam só o curso) */
  function areaDe(r) {
    if (r.area) return AREA_ANTIGA[r.area] || r.area;
    var a = AREAS.find(function (x) { return x.cursos.indexOf(r.curso) >= 0; });
    return a ? a.nome : '';
  }

  /* Texto curto de vínculo: curso, ou a área inteira, + modalidade */
  function vinculo(r, comModalidade) {
    var area = areaDe(r);
    var base = r.curso || (area ? 'Área de ' + area : '');
    if (comModalidade !== false && r.modalidade) base += (base ? ' · ' : '') + r.modalidade;
    return base;
  }

  var CONFIG_PADRAO = {
    instituicao: 'Centro Universitário Nobre - UNIFAN',
    setor: 'Coordenação de Infraestrutura e Eventos'
  };

  function readJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function all() {
    var list = readJSON(KEY_DATA, []);
    return Array.isArray(list) ? list : [];
  }

  function saveAll(list) { writeJSON(KEY_DATA, list); }

  /* Protocolo sequencial: o contador nunca retrocede, mesmo após exclusões,
     garantindo que cada número seja único. */
  function nextProtocolo() {
    var list = all();
    var maxSeq = list.reduce(function (m, r) { return Math.max(m, r.seq || 0); }, 0);
    var seq = Math.max(parseInt(localStorage.getItem(KEY_SEQ) || '0', 10) || 0, maxSeq) + 1;
    localStorage.setItem(KEY_SEQ, String(seq));
    var ano = new Date().getFullYear();
    return { seq: seq, protocolo: 'RP-' + String(seq).padStart(4, '0') + '/' + ano };
  }

  function get(id) {
    var r = all().find(function (x) { return x.id === id; });
    return r ? clone(r) : null;
  }

  function create(data) {
    var list = all();
    var p = nextProtocolo();
    var now = new Date().toISOString();
    var rec = Object.assign({}, data, {
      id: uid(), seq: p.seq, protocolo: p.protocolo, criadoEm: now, atualizadoEm: now
    });
    list.push(rec);
    saveAll(list);
    return clone(rec);
  }

  function update(id, data) {
    var list = all();
    var i = list.findIndex(function (x) { return x.id === id; });
    if (i < 0) throw new Error('Registro não encontrado');
    var keep = { id: list[i].id, seq: list[i].seq, protocolo: list[i].protocolo, criadoEm: list[i].criadoEm };
    list[i] = Object.assign({}, data, keep, { atualizadoEm: new Date().toISOString() });
    saveAll(list);
    return clone(list[i]);
  }

  function remove(id) {
    saveAll(all().filter(function (x) { return x.id !== id; }));
  }

  /* Lista de materiais (padrão + personalizados) com quantidade > 0 */
  function materiaisDe(r) {
    var out = [];
    var m = r.materiais || {};
    MATERIAIS_PADRAO.forEach(function (p) {
      var it = m[p.id] || {};
      var q = parseInt(it.qtd, 10) || 0;
      if (q > 0) out.push({ nome: p.nome, qtd: q, obs: it.obs || '' });
    });
    (r.personalizados || []).forEach(function (c) {
      var q = parseInt(c.qtd, 10) || 0;
      if (c.nome && q > 0) out.push({ nome: c.nome, qtd: q, obs: c.obs || '' });
    });
    return out;
  }

  function totalMateriais(r) {
    return materiaisDe(r).reduce(function (s, x) { return s + x.qtd; }, 0);
  }

  function getConfig() {
    return Object.assign({}, CONFIG_PADRAO, readJSON(KEY_CFG, {}));
  }

  function setConfig(cfg) { writeJSON(KEY_CFG, cfg); }

  global.Store = {
    MATERIAIS_PADRAO: MATERIAIS_PADRAO,
    AREAS: AREAS,
    areaDe: areaDe,
    vinculo: vinculo,
    all: function () { return clone(all()); },
    get: get,
    create: create,
    update: update,
    remove: remove,
    materiaisDe: materiaisDe,
    totalMateriais: totalMateriais,
    getConfig: getConfig,
    setConfig: setConfig
  };
})(window);
