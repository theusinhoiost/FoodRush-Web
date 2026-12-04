import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { NgIcon } from '@ng-icons/core';

@Component({
  selector: 'app-privacy-policy',
  imports: [RouterLink, HlmCardImports, HlmButtonImports, NgIcon],
  template: `
    <div class="container mx-auto px-4 py-10 max-w-3xl">
      <div class="mb-6 flex items-center justify-between gap-4">
        <a routerLink="/register/client" hlmBtn variant="ghost" size="sm" class="gap-1.5">
          <ng-icon name="lucideArrowLeft" class="text-sm" />
          <span>Voltar ao Cadastro</span>
        </a>
        <a routerLink="/terms" class="text-xs font-semibold text-primary hover:underline">
          Ver Termos de Uso
        </a>
      </div>

      <div hlmCard class="rounded-2xl border-border shadow-sm overflow-hidden">
        <div class="bg-linear-to-r from-red-600/10 via-orange-500/10 to-transparent p-6 sm:p-8 border-b border-border">
          <div class="inline-flex items-center gap-2 rounded-full bg-primary/10 text-primary px-3 py-1 text-xs font-bold mb-3">
            <ng-icon name="lucideShieldCheck" class="text-xs" />
            <span>LGPD • Lei nº 13.709/2018</span>
          </div>
          <h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            Política de Privacidade
          </h1>
          <p class="text-xs text-muted-foreground mt-1.5">
            Última atualização: Dezembro de 2026
          </p>
        </div>

        <div class="p-6 sm:p-8 space-y-6 text-sm text-muted-foreground leading-relaxed">
          <section class="space-y-2">
            <h2 class="text-base font-bold text-foreground">1. Dados Coletados</h2>
            <p>
              O <strong>FoodRush</strong> coleta apenas os dados estritamente necessários para a
              prestação dos serviços de intermediação de pedidos e entregas:
            </p>
            <ul class="list-disc pl-5 space-y-1">
              <li><strong>Dados cadastrais:</strong> nome completo, e-mail, telefone, CPF (clientes/entregadores) ou CNPJ (restaurantes).</li>
              <li><strong>Dados de localização e entrega:</strong> CEP, endereço completo e coordenadas geográficas para cálculo de frete e entrega.</li>
              <li><strong>Dados de pagamento:</strong> identificadores de transação e status retornados pelo <strong>Mercado Pago</strong>. O FoodRush <strong>não armazena</strong> número completo ou código de segurança (CVV) do seu cartão de crédito.</li>
              <li><strong>Mídias enviadas:</strong> foto de perfil, logo, banner e fotos de pratos (processadas com remoção de metadados EXIF antes do armazenamento).</li>
            </ul>
          </section>

          <section class="space-y-2">
            <h2 class="text-base font-bold text-foreground">2. Finalidade do Tratamento</h2>
            <ul class="list-disc pl-5 space-y-1">
              <li>Autenticar sua conta e garantir a segurança de acesso via tokens JWT.</li>
              <li>Processar pedidos, calcular fretes, intermediar pagamentos (Pix e Cartão) e efetuar o repasse automático aos restaurantes.</li>
              <li>Notificar atualizações de status dos pedidos em tempo real.</li>
              <li>Cumprir obrigações legais, fiscais e regulatórias.</li>
            </ul>
          </section>

          <section class="space-y-2">
            <h2 class="text-base font-bold text-foreground">3. Compartilhamento de Dados</h2>
            <p>Seus dados são compartilhados apenas quando necessário para concluir o pedido:</p>
            <ul class="list-disc pl-5 space-y-1">
              <li><strong>Restaurantes parceiros e entregadores:</strong> recebem nome, endereço de entrega e itens do pedido.</li>
              <li><strong>Mercado Pago:</strong> processador de pagamentos responsável pela validação de Pix, cartões e split de pagamentos.</li>
              <li><strong>Serviços de geocodificação e armazenamento em nuvem:</strong> para resolução de CEP/coordenadas e hospedagem segura das imagens.</li>
            </ul>
          </section>

          <section class="space-y-2">
            <h2 class="text-base font-bold text-foreground">4. Segurança e Armazenamento</h2>
            <p>
              Adotamos práticas modernas de segurança da informação, incluindo senhas protegidas com
              criptografia forte (hash), comunicação via HTTPS, controle de acesso baseado em perfis e
              URLs temporárias assinadas para exibição de mídias.
            </p>
          </section>

          <section class="space-y-2">
            <h2 class="text-base font-bold text-foreground">5. Seus Direitos (LGPD)</h2>
            <p>
              Nos termos da Lei Geral de Proteção de Dados (Lei nº 13.709/2018), você pode solicitar a
              qualquer momento: confirmação da existência de tratamento, acesso aos seus dados, correção
              de dados incompletos ou desatualizados, portabilidade ou exclusão da sua conta (respeitados
              os prazos legais de retenção fiscal).
            </p>
          </section>

          <section class="space-y-2">
            <h2 class="text-base font-bold text-foreground">6. Contato do Encarregado (DPO)</h2>
            <p>
              Para exercer seus direitos ou tirar dúvidas sobre privacidade e proteção de dados, entre em
              contato pelo e-mail <strong class="text-foreground">privacidade&#64;foodrush.com.br</strong>.
            </p>
          </section>
        </div>
      </div>
    </div>
  `,
})
export class PrivacyPolicyComponent {}
