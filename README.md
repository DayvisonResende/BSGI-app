# Calendário de atividades

App de agenda por distrito e célula. HTML + CSS + JS puro, com Supabase (banco + login + tempo real).

## Arquivos
| Arquivo | Para quê |
|---|---|
| `index.html`, `style.css`, `app.js` | O app |
| `config.js` | URL e chave do Supabase (preencha) |
| `supabase/schema.sql` | **Todo o backend**: tabelas, regras de segurança (RLS), tempo real, dados iniciais. Passo a passo no topo do arquivo |

## Rodar
1. Siga o passo a passo no topo de `supabase/schema.sql`.
2. Preencha `config.js`.
3. Abra com um servidor local (ex.: extensão Live Server do VS Code) ou publique a pasta em Netlify / Vercel / GitHub Pages.

Sem preencher o `config.js`, o app abre em **modo demonstração** (dados só no navegador) para testar.

## Se mudar o banco
Qualquer alteração (nova tabela, coluna, regra) deve ser acrescentada em `supabase/schema.sql`, de forma que rodar o arquivo inteiro num projeto novo recrie o app.
