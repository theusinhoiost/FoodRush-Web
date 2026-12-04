import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { NgIcon } from '@ng-icons/core';

@Component({
  selector: 'app-terms-of-use',
  imports: [RouterLink, HlmCardImports, HlmButtonImports, NgIcon],
  template: `
    <div class="container mx-auto px-4 py-10 max-w-3xl">
      <div class="mb-6 flex items-center justify-between gap-4">
        <a routerLink="/register/client" hlmBtn variant="ghost" size="sm" class="gap-1.5">
          <ng-icon name="lucideArrowLeft" class="text-sm" />
          <span>Voltar ao Cadastro</span>
        </a>
        <a routerLink="/privacy" class="text-xs font-semibold text-primary hover:underline">
          Ver Política de Privacidade
        </a>
      </div>

      <div hlmCard class="rounded-2xl border-border shadow-sm overflow-hidden">
        <div class="bg-linear-to-r from-red-600/10 via-orange-500/10 to-transparent p-6 sm:p-8 border-b border-border">
          <div class="inline-flex items-center gap-2 rounded-full bg-primary/10 text-primary px-3 py-1 text-xs font-bold mb-3">
            <ng-icon name="lucideShieldCheck" class="text-xs" />
            <span>Documento Legal • FoodRush</span>
          </div>
          <h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            Termos de Uso
          </h1>
          <p class="text-xs text-muted-foreground mt-1.5">
            Última atualização: Dezembro de 2026
          </p>
        </div>

        <div class="p-6 sm:p-8 space-y-6 text-sm text-muted-foreground leading-relaxed">
          <section class="space-y-2">
            <h2 class="text-base font-bold text-foreground">1. Aceitação dos Termos</h2>
            <p>
              Ao criar uma conta ou utilizar a plataforma <strong>FoodRush</strong> (seja como Cliente,
              Restaurante Parceiro ou Entregador), você declara ter lido, compreendido e concordado
              integralmente com estes Termos de Uso e com a nossa
              <a routerLink="/privacy" class="text-primary font-semibold hover:underline">Política de Privacidade</a>.
            </p>
          </section>

          <section class="space-y-2">
            <h2 class="text-base font-bold text-foreground">2. Cadastro e Segurança da Conta</h2>
            <ul class="list-disc pl-5 space-y-1">
              <li>Você é responsável pela veracidade das informações fornecidas (nome, e-mail, telefone, CPF/CNPJ e endereço).</li>
              <li>Suas credenciais de acesso são pessoais e intransferíveis. Em caso de uso não autorizado, notifique imediatamente o suporte.</li>
              <li>Contas de <strong>Restaurante</strong> não podem realizar pedidos como cliente e devem manter seus dados comerciais e cardápio atualizados.</li>
            </ul>
          </section>

          <section class="space-y-2">
            <h2 class="text-base font-bold text-foreground">3. Pedidos, Preços e Entregas</h2>
            <ul class="list-disc pl-5 space-y-1">
              <li>Os preços dos pratos, tamanhos, adicionais e disponibilidade de estoque são definidos exclusivamente por cada restaurante parceiro.</li>
              <li>A taxa de entrega é calculada dinamicamente com base na taxa base do restaurante e na distância até o endereço informado.</li>
              <li>O restaurante é integralmente responsável pela qualidade, preparo, embalagem e entrega dos pedidos aceitos.</li>
            </ul>
          </section>

          <section class="space-y-2">
            <h2 class="text-base font-bold text-foreground">4. Pagamentos e Split Automático (Mercado Pago)</h2>
            <ul class="list-disc pl-5 space-y-1">
              <li>Os pagamentos via <strong>Pix</strong> e <strong>Cartão de Crédito</strong> são processados de forma segura pelo <strong>Mercado Pago</strong>.</li>
              <li>Restaurantes parceiros devem conectar sua conta Mercado Pago via OAuth oficial para abrir a loja e receber o repasse automático (split payment), descontada a taxa de intermediação da plataforma FoodRush (padrão de 10%, salvo acordo específico).</li>
              <li>Cancelamentos e estornos seguem as regras do meio de pagamento utilizado e o estágio de preparo do pedido.</li>
            </ul>
          </section>

          <section class="space-y-2">
            <h2 class="text-base font-bold text-foreground">5. Conteúdo e Imagens Enviadas</h2>
            <p>
              Ao enviar fotos de perfil, logos, banners ou imagens de pratos, você garante possuir os
              direitos de uso sobre o material e autoriza sua exibição na plataforma FoodRush. É proibido
              o envio de conteúdo ilícito, ofensivo ou que viole direitos autorais de terceiros.
            </p>
          </section>

          <section class="space-y-2">
            <h2 class="text-base font-bold text-foreground">6. Suspensão e Encerramento</h2>
            <p>
              O FoodRush reserva-se o direito de suspender ou encerrar contas que violem estes Termos,
              pratiquem fraudes ou comprometam a segurança da plataforma e de seus usuários.
            </p>
          </section>

          <section class="space-y-2">
            <h2 class="text-base font-bold text-foreground">7. Alterações e Contato</h2>
            <p>
              Estes Termos podem ser atualizados periodicamente para refletir melhorias operacionais ou
              exigências legais. Em caso de dúvidas, entre em contato pelo e-mail
              <strong class="text-foreground">suporte&#64;foodrush.com.br</strong>.
            </p>
          </section>
        </div>
      </div>
    </div>
  `,
})
export class TermsOfUseComponent {}
