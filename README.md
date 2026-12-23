# Nittei

Agenda de atividades por unidade (sede, distritos, células... em qualquer nível). HTML + CSS + JS puro, com Supabase (banco + login + tempo real).

## Arquivos
| Arquivo | Para quê |
|---|---|
| `index.html`, `style.css` | A página e o visual (o CSS tem um índice no topo, em 21 seções por assunto; cada uma traz o @media do celular junto) |
| `js/` | O código do app, dividido por assunto (veja "Mapa do código" abaixo). Ponto de entrada: `js/principal.js` |
| `config.js` | URL e chave do Supabase |
| `sw.js`, `manifest.webmanifest`, `icons/` | Instalar como aplicativo (PWA) e funcionar offline. O `sw.js` busca sempre a versão nova e só usa a cópia guardada sem internet |
| `supabase/schema.sql` | **Todo o backend**: tabelas, regras de segurança (RLS), tempo real, dados iniciais e contas. Passo a passo no topo do arquivo |
| `tests/` | Testes automáticos (`npm test`). Veja `tests/LEIA-ME.md` |
| `tools/sincronizar.mjs` | Mantém em dia a lista de arquivos do `index.html` e do `sw.js` e a versão (`npm run versao`) |
| `dados/` | Calendário 2027 transcrito do PDF (CSV) e notas com as dúvidas a confirmar |
| `ROADMAP.md` | Roteiro de desenvolvimento |

## Mapa do código (`js/`)
```
principal.js        entrada: liga as telas e carrega os dados
ambiente.js         config.js lido + modo demonstração ligado/desligado
util.js  ui.js      utilidades (datas, HTML seguro) e peças de tela (avisos, confirmar, WhatsApp, copiar)
ajuda.js            os botões ⓘ e os textos de ajuda
paleta.js           as 16 cores padrão
dominio.js          regras de atividades: ordem, repetição ("toda 3ª quarta"), mudar de ano
credenciais.js      convites e senhas temporárias
estado.js           o estado do app (objeto S) e as preferências do navegador
consultas.js        perguntas sobre o estado: quem pode editar o quê, o que está visível
carga.js  render.js carregar os dados / desenhar a tela
api/                de onde vêm os dados: supabase.js (de verdade) ou demo.js (só no navegador)
telas/              uma tela por arquivo: calendario, lista, proximas, dia, form, marcos, folha, login, navegacao
admin/              Administração: uma aba por arquivo (pessoas, estrutura, tipos, dados, historico) + csv.js
pwa.js  tema.js     instalar como app / tema claro e escuro
```
Cada arquivo tem, no topo, um comentário dizendo para que serve. As funções `bindXxx()` ligam os botões de cada área.

## Rodar
1. Siga o passo a passo no topo de `supabase/schema.sql`.
2. Preencha `config.js`.
3. Abra com um servidor local (ex.: extensão Live Server do VS Code) ou publique a pasta em Netlify / Vercel / GitHub Pages. **Não abra o `index.html` com duplo clique** (`file://`): o navegador bloqueia os módulos `js/`.

Sem preencher o `config.js` (ou abrindo com `?demo` no endereço), o app abre em **modo demonstração** (dados só no navegador) para testar.

## Publicação
O site é estático e roda no **GitHub Pages**. Cada `git push` na branch publicada atualiza o endereço. Domínio próprio: Settings → Pages → Custom domain (sem mudar código).

## Papéis
- **dev**: manutenção, poder total e invisível para os demais.
- **admin**: gerencia pessoas (cria convites e redefine senhas), unidades, níveis, tipos e divisões; edita tudo.
- **editor**: edita só as unidades marcadas para a pessoa e tudo que está abaixo delas.
- **visitante**: só lê, sem senha.

## Se mudar o banco
Qualquer alteração (nova tabela, coluna, regra) deve ser acrescentada em `supabase/schema.sql` como uma nova migração (v4, v5...), de forma que rodar o arquivo inteiro num projeto novo recrie o app.

## Ao mexer no código
- `npm test` — roda os testes (precisa de Node 22+ e do Chrome ou Edge).
- `npm run lint` — acusa nomes usados sem estar definidos/importados e código morto (precisa de internet na primeira vez).
- Criou, renomeou ou apagou um arquivo em `js/`? Rode `npm run sincronizar`.
- Vai publicar? Rode `npm run versao` antes: sobe o `?v=` de tudo, para ninguém ficar com arquivo velho no navegador.
- Usou um ícone novo (`ic('nome')`)? Acrescente o nome em `icon_names` no `index.html`.
