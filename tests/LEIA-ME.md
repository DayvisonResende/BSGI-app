# Testes automáticos do Nittei

Rodar: `npm test` (ou `node tests/e2e.mjs`).

São testes de navegador de verdade: abrem o Chrome (ou Edge) de verdade, em modo invisível,
servindo os arquivos do projeto como estão no disco, em **modo demonstração** (sem precisar de
internet nem do Supabase — exceto o teste "ícones", que precisa baixar a fonte do Google e se
pula sozinho sem conexão).

**Cada teste roda num processo novo do Chrome**, começando do zero (sem dados salvos). Isso evita
que um teste deixe lixo para o próximo. Não altera nada no seu Supabase real: é tudo local.

## Rodar só um teste
`node tests/e2e.mjs "pedaço do nome"` roda só os testes cujo nome contém esse texto, por exemplo:
```
node tests/e2e.mjs "folha"
```

## O que está coberto
- Calendário, lista, próximas, visitante x administrador x editor.
- Criar, editar, excluir e repetir atividades (incluindo "toda 3ª quarta-feira do mês").
- Permissões por unidade, conta DEV invisível, zona de perigo (zerar dados).
- Convites de pessoas.
- Importar planilha (o modelo do projeto e o formato que a tela Lista exporta) sem duplicar.
- Copiar um ano para outro sem duplicar, mantendo o dia da semana.
- Folha mensal em PDF (conteúdo do HTML gerado).
- Resumo da semana para o WhatsApp.
- Histórico de alterações (quem criou, alterou e excluiu).
- Contraste do botão principal no modo escuro.
- Layout do celular (sem rolagem horizontal) e os ícones (a fonte reduzida cobre tudo que o app usa).
- O manifesto do PWA e os tamanhos dos ícones batendo com o que ele declara.
- Tema claro/escuro (e a escolha lembrada), janelinhas que fecham ao clicar no fundo (menos a da senha
  temporária, de propósito), botões ⓘ de ajuda.
- Compartilhar no WhatsApp e copiar (convite, senha temporária, detalhe da atividade), inclusive o aviso quando
  o navegador não deixa copiar.
- Botão de instalar o app (PWA).
- Que todos os arquivos de `js/` carregam uma vez só, com a mesma versão, e que o `index.html` e o `sw.js` estão
  em dia com eles (se falhar: `npm run sincronizar`).

## O que NÃO está coberto (fica para quando for preciso)
- Nada do Supabase real: login por e-mail/senha, convite validado pelo banco, RLS, as funções SQL
  (`redefinir_senha`, `zerar_dados`, `validar_convite`...). Isso só se testa de verdade rodando
  `supabase/schema.sql` num projeto e testando manualmente, como já foi combinado antes.
- O arquivo `.ics` ("adicionar ao meu calendário") e o WhatsApp de verdade (os testes só conferem o texto e o
  endereço que seriam abertos, não o aplicativo externo).

## Ao mexer no código
Rode `npm test` antes de publicar. Se adicionar um ícone novo (`ic('nome')` em qualquer arquivo de `js/`), lembre
de acrescentá-lo em `icon_names` no `index.html` — o teste "ícones" avisa se esquecer (precisa de
internet para rodar essa checagem).
