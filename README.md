# Leilão de São Sebastião

Site público do leilão, conectado ao Supabase.

## Páginas
- `index.html`: página pública para consultar lotes e dar lances.
- `admin.html`: painel administrativo para entrar, cadastrar e editar lotes, controlar status e enviar imagens.
- `app.js`: carrega lotes e atualiza os lances em tempo real.
- `admin.js`: funções do painel administrativo.
- `supabase-config.js`: configuração pública do Supabase (chave publishable/anon; nunca coloque a chave `service_role` no navegador).
- `.github/workflows/pages.yml`: publicação automática no GitHub Pages.

## Publicação
O workflow do GitHub Pages executa automaticamente quando há atualização na branch `main`. Em Settings → Pages, a fonte de publicação deve estar como **GitHub Actions**.

## Segurança
Lances são enviados pela função transacional `place_bid`, que valida lote aberto, incremento mínimo e horário de encerramento. O contato dos participantes fica na tabela privada de lances. O painel administrativo exige conta autorizada.

O site não processa pagamentos. A organização deve confirmar as regras, o vencedor e pagamento/retirada diretamente.
