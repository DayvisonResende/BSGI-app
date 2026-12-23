/* Botões ⓘ: textos de ajuda de cada tela e a janelinha que os mostra.
   Para criar uma ajuda nova: acrescente a chave em AJUDA e use inf('chave') no HTML gerado. */

import { $ } from './util.js';

const AJUDA = {
  filtros: ['Como escolher o calendário', 'Escolha de quem é o calendário que você quer ver.\n\n• Cada calendário mostra as atividades dele e também as das unidades acima dele (ex.: o que a coordenação decidiu para todos).\n• "Incluir também as unidades abaixo" mostra ainda as atividades das unidades que estão dentro dele.\n• "Divisões" mostra só o que é de uma divisão (ex.: JS). Atividades sem divisão aparecem sempre.'],
  calendario: ['Como ler o calendário', 'Toque em um dia para ver as atividades dele (e criar uma nova, se você tiver permissão).\n\n• Barra colorida no dia = período (ex.: recesso, semana da juventude) ou feriado.\n• Estrela = data comemorativa daquele dia.\n• Atividades de vários dias aparecem em todos os dias.\n• Use as setas (ou ← →) para trocar de mês.'],
  legenda: ['Cores e símbolos do calendário', 'Cada cor é um tipo de atividade. "Tudo" mostra todos. Toque em um tipo para ver só ele; toque em outros para somar. Toque de novo para tirar. Se não sobrar nenhum, volta para "Tudo".\n\nNo calendário:\n• Toque em um dia para ver as atividades (e criar uma nova, se você tiver permissão).\n• Pontinhos (no celular) ou etiquetas = atividades do dia.\n• Barra colorida = período (ex.: recesso, semana da juventude) ou feriado.\n• Estrela = data comemorativa.\n• Atividades de vários dias aparecem em todos os dias.\n\nO administrador cria e muda os tipos em Admin → Tipos e divisões.'],
  orientacoes: ['Orientações do mês', 'Avisos que valem para o mês inteiro (ex.: "Realizar reunião para convidados").\n\nQuem tem permissão cadastra em Marcos → Orientações do mês.'],
  f_unidade: ['Calendário da atividade', 'Escolha de qual calendário é a atividade.\n\nEla aparece nesse calendário e em todos os que estão abaixo dele (ex.: uma atividade da regional aparece também nos distritos dela).\n\nVocê só vê as unidades que a administração liberou para você.'],
  f_tipo: ['Tipo', 'Define a cor da atividade no calendário (ex.: Celebração, Reunião).'],
  f_divisoes: ['Divisões', 'Marque a quem se destina a atividade (ex.: DF, JS). Pode marcar mais de uma.\n\nSe não marcar nenhuma, vale para todos.'],
  f_data: ['Data', 'Dia em que a atividade começa.'],
  f_termina: ['Termina em', 'Preencha só se a atividade durar mais de um dia (ex.: retiro de sexta a domingo). Ela aparece em todos os dias do período.\n\nDeixe em branco se for de um dia só.'],
  f_horario: ['Horário', '• Com horário: informe o início (e o fim, se quiser).\n• Dia inteiro: sem horário, vale o dia todo (ex.: "Dia dos Grupos Horizontais").\n• Horário a definir: a atividade já existe, mas o horário ainda não foi decidido.'],
  f_modal: ['Modalidade', 'Se a atividade é presencial, online ou nos dois formatos. Aparece junto do local.'],
  f_realiza: ['Quem realiza', 'Use quando a atividade é definida por um nível e cada unidade faz a sua (ex.: "Cada RM, por polo").'],
  f_repetir: ['Repetir', 'Cria várias atividades de uma vez.\n\n• "Toda semana" e "a cada 2 semanas" seguem o intervalo de dias.\n• "Todo mês, no dia 17" segue o número do dia.\n• "Todo mês, na 3ª quarta-feira" segue o dia da semana.\n\nEscolha até quando repetir. Depois, ao editar uma delas, dá para aplicar a mudança nas próximas.'],
  f_serie: ['Aplicar às próximas', 'Aplica horário, local, responsável etc. às próximas atividades desta mesma repetição. A data de cada uma não muda.'],
  m_periodos: ['Períodos e feriados', 'Faixa colorida que cobre vários dias do calendário, como Recesso, Semana da Juventude ou Carnaval. Feriados aparecem em amarelo.\n\nOs que mudam de data a cada ano (Carnaval, Páscoa...) precisam ser cadastrados todo ano aqui.'],
  m_anuais: ['Datas anuais', 'Datas que se repetem todo ano (aniversários, fundações, feriados fixos). Cadastre uma vez só: aparecem em todos os anos, com uma estrela no dia.'],
  m_orient: ['Orientações do mês', 'Textos que aparecem numa caixa no topo do mês (ex.: "Movimento de visitas"). Podem valer de um mês até outro (ex.: de janeiro a março).'],
  m_vale: ['Vale para', 'Escolha para quais calendários o item vale. Ele aparece também nos calendários abaixo.\n\n"Todos os calendários" só o administrador pode escolher.'],
  a_funcoes: ['Funções das pessoas', '• DEV: conta de manutenção do sistema, invisível para os demais.\n• Administrador: faz tudo, cadastra pessoas e cuida da estrutura.\n• Manutenção: edita atividades e marcos só das unidades marcadas para a pessoa e de tudo que está dentro delas.\n\nMarcar uma unidade libera ela e tudo que está dentro dela.'],
  a_convite: ['Como cadastrar uma pessoa', '1) Preencha nome, e-mail e função.\n2) Envie o convite (botões Copiar ou WhatsApp).\n3) A pessoa abre o link, escolhe a própria senha e entra com o mesmo e-mail.\n\nO convite vale 7 dias e só funciona uma vez. Se vencer, gere um novo código.'],
  a_niveis: ['Níveis', 'São os nomes dos degraus da organização (ex.: Sede, Distrito, Bloco). Servem para identificar cada unidade; quem fica dentro de quem é definido em Calendários.'],
  a_unidades: ['Calendários (unidades)', 'Cada item é um calendário da organização.\n\n• "Adicionar dentro" cria uma unidade dentro daquela (ex.: um bloco dentro de um distrito).\n• O lápis edita o nome, o nível ou muda de lugar.\n• Quem está dentro enxerga também as atividades das unidades de cima.\n• Excluir apaga as atividades da unidade, e só é possível se não houver nada dentro dela.'],
  a_tipos: ['Tipos de atividade', 'Categoria da atividade com uma cor (ex.: Celebração, Reunião). Aparece na legenda do calendário.'],
  a_divisoes: ['Divisões', 'Etiquetas de público (ex.: DF, DS, JS). Uma atividade pode ter várias; sem nenhuma, vale para todos. Quem vê o calendário pode filtrar por divisão.'],
  a_importar: ['Importar planilha', 'Cadastra de uma vez um calendário inteiro a partir de um arquivo CSV (Excel ou Planilhas Google "Salvar como CSV").\n\n1) Escolha o calendário de destino.\n2) Escolha o arquivo (ou use o calendário 2027 do projeto).\n3) Confira a pré-visualização: nada é gravado até você clicar em Importar.\n\nO que já existe (mesma data e nome) é pulado, então dá para importar de novo sem duplicar.\n\nO arquivo-modelo mostra as colunas e como preencher.\n\nOs nomes das colunas são flexíveis: "Atividade", "Data", "Início", "Local", "Responsável", "Calendário"... são reconhecidos. Sem a coluna "registro", cada linha é uma atividade. Vale também o arquivo que o botão "Baixar planilha" da Lista gera.'],
  a_backup: ['Cópia de segurança', 'Baixa um arquivo (.json) com todo o conteúdo do calendário: unidades, níveis, tipos, divisões, atividades, períodos, datas anuais e orientações.\n\nNão inclui pessoas, e-mails nem senhas. Guarde o arquivo num lugar seguro.'],
  a_zerar: ['Zona de perigo (somente DEV)', 'Apaga dados do app e NÃO dá para desfazer, a não ser que você tenha a cópia de segurança.\n\n• "Só o conteúdo": apaga atividades, períodos, feriados, datas anuais e orientações. Mantém a estrutura, os tipos e as pessoas.\n• "Tudo": apaga também unidades, níveis, tipos e divisões.\n\nNunca apaga as pessoas cadastradas nem as contas de login. Só a conta DEV consegue, e o banco também confere isso.'],
  a_copiar: ['Copiar um ano para outro', 'Cria o calendário de um ano novo a partir de um ano que já existe.\n\n• Atividades: copia todas, mantendo horário, local, tipo e divisões.\n• Períodos: semanas, recesso etc. Feriados não são copiados (mudam de data); cadastre os do ano novo em Marcos.\n• Orientações: copia os textos para o ano novo.\n\n"Mesmo dia da semana" mantém, por exemplo, a reunião de quarta-feira em uma quarta-feira. O que já existir no ano novo é pulado, então dá para copiar de novo sem duplicar. Depois confira e ajuste o que mudou.'],
  instalar_ios: ['Instalar no iPhone / iPad', 'No Safari:\n\n1) Toque no botão Compartilhar (quadrado com a seta para cima).\n2) Role e toque em "Adicionar à Tela de Início".\n3) Toque em Adicionar.\n\nO Nittei passa a abrir como um aplicativo, com o ícone na tela inicial. Precisa de internet para mostrar o calendário.'],
  a_historico: ['Histórico de alterações', 'Mostra quem criou, alterou ou excluiu atividades, marcos e a estrutura, e quando.\n\nPara alterações, aparece o que mudou (antes → depois). Só administradores veem. Registros com mais de 1 ano são apagados sozinhos.\n\nO que foi feito pela manutenção do sistema aparece como "Manutenção do sistema".'],
  a_folha: ['Folha mensal em PDF', 'Monta sozinha a folha do mês, no mesmo desenho da planilha: uma linha por dia, faixas coloridas para os períodos, feriados em amarelo e, no rodapé, as orientações e as datas especiais.\n\nEscolha o calendário (e se inclui o que está dentro dele), a divisão, o mês ou o ano inteiro. Ela abre numa nova aba: toque em "Imprimir / Salvar como PDF" e escolha "Salvar como PDF" para guardar ou enviar pelo WhatsApp.\n\nSe nada abrir, permita pop-ups para este site.'],
  paleta: ['Paleta de cores', 'Cores padronizadas para o calendário ficar uniforme. A cor escolhida aparece nas faixas de período, nos tipos de atividade e nas etiquetas das divisões.\n\nSe um item antigo tiver uma cor fora da paleta, ela aparece como "Cor atual" até você escolher uma da paleta.'],
  login_convite: ['Código do convite', 'O código veio na mensagem de convite que o administrador enviou. Use o mesmo e-mail que ele cadastrou.\n\nVale 7 dias e só pode ser usado uma vez.']
};

export function abrirAjuda(k) {
  const [t, d] = AJUDA[k] || ['Ajuda', ''];
  $('ajudaT').textContent = t; $('ajudaD').textContent = d;
  if (!$('ajuda').open) $('ajuda').showModal();
  $('ajudaOk').focus();
}

export function bindAjuda() {
  document.addEventListener('click', e => { const b = e.target.closest('.info'); if (!b) return; e.preventDefault(); e.stopPropagation(); abrirAjuda(b.dataset.ajuda); }, true);
  $('ajudaOk').onclick = () => $('ajuda').close();
}
