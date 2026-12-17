# NEON Validade

Sistema web responsivo (PWA) de controle de validade e estoque da NEON Distribuidora.

**Stack:** React + Vite + TypeScript + Tailwind CSS + Lucide Icons + Supabase + html5-qrcode.

## Rodar localmente
```bash
npm install
npm run dev
```

## Publicar na Vercel
1. Suba a pasta para um repositório no GitHub.
2. Na Vercel: *Add New → Project* e importe o repositório.
3. Framework: **Vite** (detectado automaticamente). Build: `npm run build`. Output: `dist`.

## Banco de dados (Supabase)
Tabelas esperadas: `profiles`, `products`, `batches`, `categories` (ver nomes e colunas no código).
- Para o cadastro salvar `full_name` em `profiles`, a sessão precisa existir logo após o `signUp`. Se a confirmação de e-mail estiver ativa, o perfil é criado no primeiro login (o app também lê o nome dos metadados).
- Configure as políticas RLS para que usuários autenticados possam ler e escrever nessas tabelas.
- Para a câmera funcionar no celular, o site precisa estar em **HTTPS** (a Vercel já fornece).

## Observações
- Código da loja para cadastro: `NEON2026` (validado no front-end).
- Prazos de alerta ficam salvos no `localStorage` de cada aparelho (padrão: vermelho 7 dias, amarelo 30 dias).
- Instalação: no Android (Chrome) use "Instalar app"; no iOS (Safari) use "Compartilhar → Adicionar à Tela de Início".
