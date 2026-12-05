# Leilão de São Sebastião

Frontend conectado ao projeto Supabase `leilao-sao-sebastiao`.

## Funcionamento
- `index.html` e `style.css`: página pública.
- `app.js`: carrega os lotes do banco, atualiza os valores em tempo real e envia lances pela função RPC `place_bid`.
- `supabase-config.js`: URL e chave pública do Supabase. A chave é publishable/anon e é destinada ao navegador; não coloque service_role aqui.
- `supabase-schema.sql`: estrutura do banco e função transacional para lances.
- `.github/workflows/pages.yml`: publicação automática no GitHub Pages.

## Adicionar lotes
No Supabase Dashboard, abra Table Editor → `lots` → Insert row. Preencha:
- `title`: nome do lote
- `description`: descrição
- `starting_price`: lance inicial
- `current_price`: igual ao lance inicial
- `min_increment`: incremento mínimo (ex.: 5)
- `status`: `open`
- `icon`: um símbolo opcional
- `close_at`: horário de encerramento opcional em formato ISO/timestamp

Os lances são aceitos pela função `place_bid`, que bloqueia a linha do lote, confere o valor mínimo, verifica se está aberto e atualiza o preço dentro da mesma transação. O nome e telefone de contato são guardados na tabela privada `bids`; não há política pública de leitura dessa tabela.

## Antes de divulgar
- Configure GitHub Pages em Settings → Pages → Source: GitHub Actions, se ainda não estiver habilitado.
- Substitua o link genérico do WhatsApp em `index.html` pelo contato oficial.
- Teste com um lote real e confirme as regras do leilão, horário e como o vencedor fará o pagamento com a organização.

## Segurança e limitações
Esta versão não processa pagamentos. A organização deve confirmar os lances e combinar pagamento/retirada fora do site. O endpoint público aceita lances sem login, como um leilão aberto; para reduzir spam, adicione CAPTCHA/rate limiting antes de ampla divulgação. O telefone é dado pessoal e deve ser acessado apenas pela organização autorizada. O sistema atual não tem painel administrativo de login; lotes são cadastrados pelo Supabase Dashboard.


Deployment check: latest commit triggers GitHub Pages workflow. Set repository Settings → Pages → Source to GitHub Actions to publish.
