/* Funções injetadas na página durante os testes (não fazem parte do app). */
window.__t = {
  pausa: ms => new Promise(r => setTimeout(r, ms)),
  async entrar(email) {
    document.getElementById('entrar').click(); await __t.pausa(150);
    document.querySelector(`[data-demo="${email}"]`).click(); await __t.pausa(500);
  },
  async sair() { document.getElementById('conta').click(); await __t.pausa(150); document.getElementById('sair').click(); await __t.pausa(400); },
  async ir(v) { document.querySelector(`[data-v=${v}]`).click(); await __t.pausa(450); },
  async aba(a) { document.querySelector(`[data-tab=${a}]`).click(); await __t.pausa(500); },
  async mesAte(ano, mes0) { // navega o calendário até o mês/ano pedido
    const nomes = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
    for (let i = 0; i < 60; i++) {
      const [m, a] = document.getElementById('mes').textContent.toLowerCase().split(' de ');
      const atual = (+a) * 12 + nomes.indexOf(m), alvo = ano * 12 + mes0;
      if (atual === alvo) return true;
      document.getElementById(atual < alvo ? 'next' : 'prev').click(); await __t.pausa(220);
    }
    return false;
  },
  async importar2027() {
    await __t.ir('perm'); await __t.aba('importar');
    document.querySelector('[data-imp=exemplo]').click(); await __t.pausa(1200);
    document.querySelector('[data-imp=go]').click(); await __t.pausa(2600);
    return document.querySelector('#impPrev .ok-msg')?.innerText.replace(/\s+/g, ' ') || '';
  },
  dataIso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); },
};
