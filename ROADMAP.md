# Roadmap & Alterações Futuras — FoodRush

Lista de melhorias planejadas e checklists operacionais para evoluir a plataforma conforme a base de restaurantes e clientes cresce.

---

## 1. Troca para Domínio Próprio (Checklist de Go-Live)

Quando registrar o domínio próprio (ex.: `foodrush.com.br`), atualizar nos seguintes pontos:

1. **Vercel (Frontend)**
   - Adicionar `foodrush.com.br` e `www.foodrush.com.br` em *Settings → Domains*.
   - Configurar DNS (recomendado via **Cloudflare** grátis para ganhar SSL, proteção DDoS e Rate Limit).
2. **Railway (Backend — Variáveis de Ambiente)**
   - Fechar o CORS apenas para o domínio oficial:
     ```env
     CORS_ALLOWED_ORIGIN_PATTERNS=https://foodrush.com.br,https://www.foodrush.com.br
     ```
   - Atualizar URL de retorno do OAuth do Mercado Pago:
     ```env
     MERCADOPAGO_REDIRECT_URI=https://foodrush.com.br/profile
     ```
   - Conferir se os segredos de produção estão preenchidos (nunca usar defaults):
     - `JWT_SECRET` (64+ caracteres aleatórios)
     - `DATA_ENCRYPTION_KEY`
     - `MERCADOPAGO_WEBHOOK_SECRET`
     - `MERCADOPAGO_ALLOW_QUICK_CONNECT=false`
     - `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY`
3. **Painel de Desenvolvedores do Mercado Pago**
   - Atualizar a *Redirect URI* da aplicação para `https://foodrush.com.br/profile`.
   - Confirmar a URL de Webhook (`https://<seu-backend>.up.railway.app/api/v1/payments/webhook`).
4. **Cloudflare (Rate Limiting Grátis)**
   - Criar regra de Rate Limit em `/api/v1/auth/*` (login, forgot-password, reset-password) para bloquear brute-force e spam de OTP.

---

## 2. Múltiplos Endereços por Usuário + Endereço Padrão *(Concluído ✅)*

- [x] Migration `V23__add_user_addresses_table.sql` + endpoints `/users/me/addresses` (`GET`, `POST`, `PATCH /{id}/default`, `DELETE /{id}`).
- [x] Card **Meus Endereços Salvos** em `/profile` + seletor rápido no checkout em `/restaurants/:id`.
- [x] Testes JUnit (`UserAddressServiceTest`), Vitest (`address.service.spec.ts`) e Playwright E2E (`e2e/user-addresses.spec.ts`).

---

## 3. Hardening de Segurança & Escala

- [ ] **Validação de propriedade (IDOR) em todos os endpoints de pedido**:
  - Garantir em `OrderService` que `findById`, `findAllByCustomerId` e `updateStatus` validem explicitamente se o usuário autenticado é o cliente dono do pedido, o proprietário do restaurante, entregador atribuído ou `ADMIN`.
- [ ] **SSE em múltiplas réplicas (Redis Pub/Sub)**:
  - Quando o backend escalar para 2+ instâncias no Railway, distribuir eventos de `NotificationSseService` via Redis Pub/Sub para que notificações SSE cheguem independentemente da réplica conectada.
- [ ] **WhatsApp em alto volume**:
  - Quando o volume diário de mensagens crescer, migrar de `WHATSAPP_PROVIDER=evolution` para `WHATSAPP_PROVIDER=meta` (Meta Cloud API oficial já suportada no backend).

---

## 4. Evoluções de Produto (Pós-Validação com Primeiros Restaurantes)

- [ ] **Link amigável (slug) para restaurantes**: ex.: `foodrush.com.br/burger-rush` em vez de UUID para facilitar divulgação na bio do Instagram.
- [ ] **Cupons de desconto**: cupons percentuais ou fixos por restaurante (ex.: `PRIMEIRACOMPRA10`) com limite de uso e validade.
- [x] **Landing Page `/parceiros`**: calculadora de economia vs. apps tradicionais + destaque dos **30 dias grátis com 0% de comissão**. *(Concluído ✅ em `/` e `/parceiros`)*
- [ ] **Consumo dos endpoints paginados (`/paged`) na UI**: adicionar barra de paginação nas listagens de `/admin`, `/orders` e `/restaurants` quando o volume passar de 50+ registros por lista.
