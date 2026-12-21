# Nittei — roteiro de desenvolvimento

**Contexto:** começa com a cidade de **Tapiraí** e deve poder crescer para outras cidades depois. Quem lança as atividades são **as líderes**. A folha em PDF continua sendo enviada, mas o app passa a ser **o lugar central das informações, atualizado em tempo real**. A referência é o *Calendário de Atividades 2027* (PDF de 12 páginas).

Legenda: ✅ feito · 🔜 próximo · ⏳ aguardando informação · 💡 ideia para depois

---

## Fase 0 — Base do app ✅ (falta validar)
O que já existe:
- Calendário mensal, lista e "Próximas", filtro por calendário e por tipo, busca.
- Login real (Supabase), permissões por unidade, administração de pessoas, calendários e tipos.
- Criar, editar e excluir atividades, com repetição semanal ou mensal.
- Tempo real, compartilhar no WhatsApp, adicionar ao calendário do celular, CSV, impressão simples.
- Layout adaptado ao celular, ícones Google, tema claro/escuro.

**Pendente para fechar a fase:**
- [ ] Testar o fluxo completo com o Supabase real: criar a conta de administradora, criar unidades, cadastrar uma líder, a líder entrar e lançar uma atividade.
- [ ] Configurar Site URL / Redirect URLs no Supabase.
- [ ] Corrigir a linha quebrada no fim do `README.md`.

---

## Fase 1 — Modelo de dados igual à realidade da planilha ✅ (código pronto; falta rodar o SQL v2 e cadastrar os nomes)
Objetivo: o app conseguir representar tudo o que aparece na folha.

| Item | Por quê (exemplo da planilha) |
|---|---|
| **Atividade sem horário (dia inteiro)** | "[CLP] Dia dos Grupos Horizontais" |
| **Horário "a definir"** | "á definir — Gongyokai da JS" |
| **Data de fim (vários dias)** | "[BSGI/DS] Intercâmbio… 20 a 22 de agosto", "CAPRI 19 a 21 de março" |
| **Modalidade:** presencial / online / virtual | "Reunião Idioma japonês — On Line" |
| **Quem organiza** (nível: BSGI, CLP, Sub, RM, Distrito…) | as tags `[BSGI]`, `[CLP]`, `[3D]` |
| **Divisões** (várias por atividade: DF, DS, JS, DFJ, DMJ, DE, Todos) | `[JS]`, `[DF e DFJ]`, "(DF + JS + Convidadas)" |
| **Onde se realiza** (cada RM / distrito / polo) | "Realizar na RM", "por polos", "por distrito" |
| **Hierarquia flexível** (quantos níveis forem precisos, com nome do nível) | BSGI → CLP → Sub → Regional → RM → Distrito → Bloco |
| **Herança para baixo** | quem escolhe "Distrito X" vê também RM, Sub, CLP e BSGI |
| **Filtro por divisão** | "mostrar só JS" |

Entrega técnica: novas colunas/tabelas em `supabase/schema.sql` (sem apagar dados existentes), formulário e filtros atualizados.

**Feito:** tudo da tabela acima, de forma genérica. As siglas e os nomes das unidades entram depois pela tela Administração, sem mexer em código.

**Ainda depende de (⏳):**
- Significado confirmado das siglas: CLP, Sub, RM, Regional, 3D, DEB, CEDUC, CCult e as divisões.
- Estrutura de Tapiraí: a quais níveis pertence e quais distritos / blocos existem lá.

---

## Fase 2 — Períodos, feriados, orientações e datas comemorativas ✅ (código pronto; orientações como texto, ✅ aguarda confirmação)
| Item | Como aparece no app |
|---|---|
| **Períodos** (Recesso, Semana da Juventude Soka, Semana da organização de base, Período de fechamento, Carnaval) | Faixa colorida de fundo nos dias, com o nome do período |
| **Feriados / Dia da Família** | Dia destacado em amarelo, como na folha |
| **Orientações do mês** (o rodapé com ✅) | Caixa "Orientações de [mês]" no topo do mês; podem valer para vários meses ("Jan/Fev/Mar") |
| **Datas comemorativas** (Fundação da SGI, aniversários…) | Cadastradas uma vez, repetem todo ano, aparecem discretas no dia |
| **Repetição "Nª semana do mês"** | "toda 3ª quarta-feira" |

**Depende de (⏳):** o que significam ✅ verde e ✅ cinza. Se for "feito / pendente", as orientações viram uma **lista de tarefas marcável por distrito**.

---

## Fase 3 — Carga do ano 2027 ✅ (transcrito e importador pronto; falta importar no Supabase real e confirmar as dúvidas)
- Transcrever o PDF de 2027 para o banco, já no modelo das fases 1 e 2.
- Corrigir na entrada o que a folha tem de inconsistente: dia da semana faltando ou errado, "13 a 19" contra "14 a 20 de dezembro", horários sem atividade (4 e 10 de agosto), erros de digitação.
- Lista de dúvidas encontradas na transcrição para as líderes confirmarem.
- ✅ **Importar planilha** (CSV): Admin → Importar, com pré-visualização e sem duplicar. Transcrição em `dados/calendario-2027.csv`; dúvidas em `dados/LEIA-ME-2027.md`.
- ✅ **Copiar um ano para outro** (Admin → Importar e dados): atividades, períodos e orientações, mantendo o dia da semana ou a data.
- ✅ O importador aceita cabeçalhos flexíveis e o arquivo que a Lista exporta.

**Depende de (⏳):** fases 1 e 2 e a confirmação dos dados.

---

## Fase 4 — Folha impressa / PDF no formato atual ✅ (botão "Folha em PDF" na Lista; falta só validar com as líderes o que querem diferente)
Objetivo: as líderes geram a folha do mês **direto do app**, sem refazer a planilha.
- Todos os dias do mês, inclusive os vazios, com dia da semana.
- Domingos em vermelho, faixas de período, feriados em amarelo.
- Rodapé com as orientações e as datas comemorativas.
- Escolher o mês (ou o ano inteiro) e o nível ("Calendário de Tapiraí").
- Botão "Salvar PDF" e "Compartilhar no WhatsApp".

---

## Fase 5 — Uso diário pelas líderes
✅ Já feito: **histórico de alterações** (Admin → Histórico), **instalar no celular (PWA)**, **resumo da semana para o WhatsApp** (tela Próximas), convites para criar contas, papéis (DEV / Administrador / Manutenção), "Minha conta", **redefinição de senha pelo administrador** (senha temporária; o app exige trocar no próximo acesso).
- **Primeiro acesso guiado:** convite com link, tela explicando como entrar e lançar.
- **Permissões por nível:** cada líder edita o próprio nível e os de baixo.
- **Histórico de alterações:** quem criou/alterou/excluiu e quando. É importante com várias pessoas editando.
- **Instalar no celular (PWA):** ícone na tela inicial, abre como aplicativo.
- 💡 Resumo da semana pronto para colar no WhatsApp.
- 💡 Lembretes (e-mail ou notificação) na véspera.

---

## Fase 6 — Publicação e manutenção
✅ Site publicado no **GitHub Pages** (sem domínio próprio ainda; para ter um, é só configurar em Settings → Pages do repositório, sem mudar código).
- Publicar o site (GitHub Pages, Netlify ou Vercel), de graça.
- Ajustar Site URL / Redirect URLs do Supabase para o endereço publicado.
- **Atenção ao plano gratuito do Supabase:** o projeto é **pausado após 7 dias sem uso** e **não tem backup automático**. Prever:
  - um backup periódico (exportar as tabelas);
  - uma forma de manter ativo, ou avaliar o plano pago se o app virar oficial.
- Guia curto de uso para as líderes (1 página).

---

## Fase 7 — Expansão para outras cidades 💡
- Novas cidades entram como novas unidades na hierarquia. Não é preciso outro app.
- Administradora local por cidade, que só gerencia a própria cidade.
- Calendário de cada cidade herda as atividades dos níveis de cima.

---

## 💤 Ideia em espera — Fotos estilo Instagram (NÃO iniciada)
Pedido: pessoas com conta tiram/postam fotos para mostrar como foi a atividade; foto comprimida ao máximo; apagadas sozinhas após 2 meses.

Decisões pendentes (retomar quando o projeto voltar):
- **Quem pode VER as fotos?** Recomendado: só quem tem conta (são fotos de pessoas, possivelmente jovens; LGPD). Define se o bucket é privado ou público.
- **"Excluir a original grande":** um site não apaga a foto da galeria do celular. O que dá para garantir é que a original **nunca é enviada**: só a versão comprimida sobe, e o servidor recusa arquivos grandes.

O que já foi levantado:
- Compressão no próprio celular (redimensionar ~1280 px, WebP com queda de qualidade até o alvo de tamanho; JPEG se o aparelho não gerar WebP). Re-codificar também remove EXIF/GPS.
- O Supabase **não deixa apagar arquivos do Storage por SQL** (deixa arquivo órfão); a limpeza precisa passar pela API do Storage. Caminho: `pg_cron` + `pg_net` chamando uma Edge Function que apaga o que passou de 2 meses. Além disso, o feed sempre filtra `expira_em > agora`, para valer mesmo se a limpeza atrasar.
- Bucket criado por SQL, com limite de tamanho e tipos permitidos (é o que força "só comprimida").
- Cada pessoa só envia para a própria pasta; autor ou administrador pode apagar.
- Navegação: a barra de baixo do celular já tem 5 itens para administradores; "Fotos" exigiria um menu "Mais".
- Conferir no site do Supabase os limites atuais de armazenamento e de tráfego do plano gratuito antes de fixar o tamanho-alvo.

## Informações que estão faltando
| # | O quê | Usado na fase |
|---|---|---|
| 1 | Significado das siglas (CLP, Sub, RM, Regional, 3D, DEB, CEDUC, CCult, DF, DS, JS, DFJ, DMJ, DE) | 1 |
| 2 | Estrutura de Tapiraí: níveis acima e unidades abaixo (distritos, blocos) | 1 |
| 3 | Significado de ✅ verde e ✅ cinza nas orientações | 2 |
| 4 | Dados de 2027 confirmados | 3 |
| 5 | Nomes e e-mails das líderes que vão lançar atividades | 5 |
| 6 | Onde o site será publicado (endereço) | 6 |
