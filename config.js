// Configuração do app. Preencha com os dados do seu projeto Supabase:
// Supabase → Project Settings → API  (a chave "anon public" pode ficar no front-end;
// a segurança vem das regras RLS criadas em supabase/schema.sql).
// Enquanto não preencher, o app roda em MODO DEMONSTRAÇÃO (dados só neste navegador).
window.APP_CONFIG = {
  SUPABASE_URL: 'https://vgonhbalgtpswwlduzhq.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZnb25oYmFsZ3Rwc3d3bGR1emhxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc4MDQ0NDAsImV4cCI6MjExMzM4MDQ0MH0.c0jsGV2akfAZf1rwRMtm9BON_qczDKq-8taImeW54EA',
  // true = a pessoa cria a própria conta pelo link de convite (o banco só aceita quem foi convidado).
  PERMITIR_CADASTRO: true,
  // false = o botão "Esqueci a senha" some (precisa de e-mail). A senha é redefinida pelo administrador.
  RECUPERAR_POR_EMAIL: false,
  NOME: 'Nittei',
  SUBTITULO: 'Comunidade'
};
