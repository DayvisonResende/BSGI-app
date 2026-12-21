# Nittei

Agenda de atividades por unidade (sede, distritos, células... em qualquer nível). HTML + CSS + JS puro, com Supabase (banco + login + tempo real).

## Arquivos
| Arquivo | Para quê |
|---|---|
| `index.html`, `style.css`, `app.js` | O app |
| `config.js` | URL e chave do Supabase |
| `manifest.webmanifest`, `sw.js`, `icons/` | Instalar como aplicativo (PWA). O `sw.js` busca sempre a versão nova e só usa a cópia guardada sem internet |
| `supabase/schema.sql` | **Todo o backend**: tabelas, regras de segurança (RLS), tempo real, dados iniciais e contas. Passo a passo no topo do arquivo |
| `ROADMAP.md` | Roteiro de desenvolvimento |
| `dados/` | Calendário 2027 transcrito do PDF (CSV) e notas com as dúvidas a confirmar |

## Rodar
1. Siga o passo a passo no topo de `supabase/schema.sql`.
2. Preencha `config.js`.
3. Abra com um servidor local (ex.: extensão Live Server do VS Code) ou publique a pasta em Netlify / Vercel / GitHub Pages.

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
