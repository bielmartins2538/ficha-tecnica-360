# Como ligar as contas e o salvamento na nuvem (Supabase)

Enquanto `assets/js/nuvem-config.js` estiver vazio, o site funciona como antes: sem contas, tudo no navegador.
Leva uns 15 minutos para ligar.

## 1. Criar o projeto
1. Entre em https://supabase.com e crie uma conta grátis (pode usar o login do GitHub).
2. **New project**. Nome: `ficha-tecnica-360`. Crie uma senha forte para o banco e guarde (você não vai precisar dela no site).
3. Region: o projeto atual foi criado nos EUA (Ohio). Plano: **Free**.

## 2. Criar a tabela e as regras de segurança
1. No menu da esquerda, **SQL Editor › New query**.
2. Cole todo o conteúdo de `supabase/esquema.sql` e clique em **Run**. Deve aparecer "Success".

## 3. Endereços do site
**Authentication › URL Configuration**:
- **Site URL:** `https://bielmartins2538.github.io/ficha-tecnica-360/conta.html`
- **Redirect URLs:** adicione `https://bielmartins2538.github.io/ficha-tecnica-360/conta.html` e, para testar no PC, `http://localhost:5360/conta.html`

Em **Authentication › Sign In / Providers › Email**, deixe **Confirm email** ligado.

## 4. Copiar as chaves para o site
**Project Settings › API** (ou **API Keys**):
- **Project URL** → vai em `url`
- chave **anon** / **publishable** → vai em `chave`

Nunca use a chave **service_role** / **secret**: ela abre o banco inteiro.
A chave anon pode ficar pública no site, porque as regras do passo 2 só deixam cada conta ver os próprios dados.

Mande essas duas informações para o Claude, ou edite `assets/js/nuvem-config.js` e publique.

## Limites do plano grátis (confira os valores atuais em supabase.com/pricing)
- O projeto é pausado depois de cerca de uma semana sem nenhum acesso. Para voltar, clique em **Restore** no painel.
- O e-mail de confirmação padrão do Supabase manda poucos e-mails por hora. Para muitos cadastros, configure um SMTP próprio (Resend, Brevo) em **Authentication › Emails › SMTP Settings**.
- Fotos de pratos ficam dentro dos dados da conta. Se muitos clientes subirem muitas fotos, o espaço grátis do banco acaba antes.

## Área do administrador
1. Rode `supabase/admin.sql` no SQL Editor.
2. Para tornar alguém administrador, rode (trocando o e-mail):
   `insert into public.admins (user_id) select id from auth.users where email = 'EMAIL' on conflict do nothing;`
3. Abra `admin.html` e entre com essa conta.

## Segurança do site (CSP e biblioteca fixa)

- Todas as páginas `.html` têm uma regra `Content-Security-Policy`: o navegador só roda scripts do próprio site e do jsDelivr, e só conversa com o seu projeto Supabase. **Se trocar de projeto Supabase, troque o endereço nessa regra em todas as páginas.**
- Não coloque `<script>` com código dentro do HTML nem `onclick="..."`: a regra bloqueia. Use arquivos `.js` e `addEventListener`.
- A biblioteca do Supabase está fixa na versão 2.120.0, com impressão digital (`LIB_SRI` em `assets/js/nuvem.js`). Para atualizar, troque a versão e gere a impressão nova:
  `curl -s https://cdn.jsdelivr.net/npm/@supabase/supabase-js@VERSAO/dist/umd/supabase.js | openssl dgst -sha384 -binary | openssl base64 -A`
