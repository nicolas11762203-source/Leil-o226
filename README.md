# Leilão de São Sebastião

Página inicial para divulgar e apresentar lotes do leilão comunitário.

## Arquivos
- `index.html`: estrutura da página.
- `style.css`: estilos responsivos.
- `app.js`: lotes demonstrativos e lances locais.
- `supabase-config.js`: campos para configuração futura do Supabase.
- `supabase-schema.sql`: estrutura inicial das tabelas.
- `.github/workflows/pages.yml`: publicação automática via GitHub Pages.

## Como publicar
O workflow publica o conteúdo do repositório no GitHub Pages quando houver um push na branch `main`. Em Settings → Pages, selecione **GitHub Actions** como origem, se ainda não estiver selecionado.

## Importante
Esta versão é uma demonstração. Os lances ficam salvos somente no navegador de cada pessoa e não são lances oficiais. Para um leilão real, configure o Supabase, autenticação e validação segura dos lances no servidor/RPC. Não deixe a chave service_role no front-end.

O botão de WhatsApp é genérico e deve ser substituído pelo contato oficial da organização.
