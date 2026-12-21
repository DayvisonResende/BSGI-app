# Calendário 2027 — transcrição do PDF

Arquivo: `calendario-2027.csv` (147 atividades, 31 períodos, 33 datas anuais, 31 orientações).
Como usar: app → Admin → **Importar** → "Usar o calendário 2027 do projeto". Você vê uma pré-visualização antes de gravar, e o que já existe é pulado (dá para importar de novo sem duplicar).

Conferência feita: 111 dias da semana impressos no PDF foram comparados com o calendário real, sem divergência.

## Regras que usei
- O **título é o do PDF**, com as tags entre colchetes ([CLP], [JS]...). Só corrigi digitação: "Votória", "Multirão", "conjuta", "Eudcação", "o6/06", "á definir".
- Sem horário no PDF: eventos viram **"a definir"**; os "Dia de..." e os fechamentos viram **"dia inteiro"**.
- Atividades que o PDF repete em dias seguidos (CAPRI, Acampamento, Intercâmbio, Academia Índigo, Capri da Sub, Conferência da Paz) viraram **uma atividade de vários dias**.
- **Divisões** só foram inferidas quando a sigla DF, DS, JS ou DFJ aparece na tag. As demais siglas ([CLP], [BSGI], [3D], [DEB], [CEDUC], [CCult]) ficam só no título.
- **Tipos de atividade** são sugestão por palavra-chave (Reunião, Daimoku e Gongyo, Encontro e evento, Capacitação, Dias especiais e visitas). Pode trocar depois.
- Os **feriados** já estão no banco (SQL v2), por isso não estão neste arquivo.
- A marca ✅ verde/cinza e o ♥ das orientações ficam guardados na coluna `marca` (verde, cinza, coracao). O app ainda não usa; falta confirmar o significado.

## Dúvidas para as líderes confirmarem
1. **4 e 10 de agosto:** o PDF tem "19h30" sem nenhuma atividade escrita. **Não foram importados.**
2. **Dezembro:** a faixa diz "13 a 19" e o rodapé diz "14 a 20" para o fechamento de resultados. Importei a semana de organização de base 13–19 e o fechamento 14–20.
3. **Março:** a faixa cinza vai de 21 a 28, mas o texto diz "20 a 31 de março". Importei a semana de organização 21–28 e o fechamento 20–31. Em junho (21 a 27 / 21 a 30) e setembro (20 a 26 / 21 a 30) fiz igual.
4. **Movimento de visitas:** janeiro diz "5Div" e fevereiro/março dizem "3Div". Mantive como está no PDF.
5. **"Daimoku da vitória, toda sexta 18h on-line":** só aparece nas orientações de janeiro e fevereiro. Se vale o ano todo, é melhor cadastrar como atividade repetida toda semana.
6. **Dia 19, Daimoku Nacional:** aparece em todos os meses; cadastrei como uma orientação válida de janeiro a dezembro.
7. **Sábado 10 de julho:** o PDF escreve "CAPRI Gajokai/Sokahan" e domingo 11 o nome completo. Juntei em uma atividade com o nome completo.
8. **Recesso de dezembro:** o PDF diz "final do recesso = 09 de janeiro de 2028"; o período importado vai de 20/12/2027 a 09/01/2028.
9. **"Dia dos Sucessores Ikeda 2030"** em 22/05 (sem horário) e 23/05 (10h, KK Dayo): mantive as duas.
10. Siglas sem significado confirmado: CLP, Sub, RM, 3D, DEB, CEDUC, CCult, DE, DMJ.

## Colunas do CSV
`registro` (atividade, periodo, anual, orientacao), `titulo`, `data`, `data_fim`, `horario` (HH:MM, "dia inteiro" ou "a definir"), `fim`, `tipo`, `divisoes` (ex.: `DF+JS`), `modalidade` (presencial, online, hibrido), `cor` (nome da paleta ou #rrggbb), `observacoes`, `ano`, `mes_ini`, `mes_fim`, `marca`.
O botão "Baixar modelo" na tela de importação gera um arquivo de exemplo.
