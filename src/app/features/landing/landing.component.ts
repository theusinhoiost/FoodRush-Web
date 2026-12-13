import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { AuthService } from '../../core/services/auth.service';

export const FOODRUSH_DEFAULT_COMMISSION_PERCENT = 10;
export const FOODRUSH_MONTHLY_SUBSCRIPTION_BRL = 99.9;
export const FOODRUSH_TRIAL_DAYS = 30;

@Component({
  selector: 'app-landing',
  imports: [
    RouterLink,
    FormsModule,
    CurrencyPipe,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmBadgeImports,
    HlmInputImports,
  ],
  templateUrl: './landing.component.html',
})
export class LandingComponent {
  protected readonly authService = inject(AuthService);

  protected readonly trialDays = FOODRUSH_TRIAL_DAYS;
  protected readonly defaultCommissionPercent = FOODRUSH_DEFAULT_COMMISSION_PERCENT;
  protected readonly monthlyPlanCost = FOODRUSH_MONTHLY_SUBSCRIPTION_BRL;

  // Interactive calculator signals
  protected readonly monthlyRevenue = signal(15000);
  protected readonly traditionalRatePercent = signal(27);

  protected readonly traditionalMonthlyFee = computed(() => {
    const rev = Math.max(0, Number(this.monthlyRevenue()) || 0);
    const rate = Math.min(100, Math.max(0, Number(this.traditionalRatePercent()) || 0));
    return (rev * rate) / 100;
  });

  protected readonly foodrushCommissionFee = computed(() => {
    const rev = Math.max(0, Number(this.monthlyRevenue()) || 0);
    return (rev * FOODRUSH_DEFAULT_COMMISSION_PERCENT) / 100;
  });

  protected readonly monthlySavingsVsMonthlyPlan = computed(() => {
    return Math.max(0, this.traditionalMonthlyFee() - FOODRUSH_MONTHLY_SUBSCRIPTION_BRL);
  });

  protected readonly annualSavingsVsMonthlyPlan = computed(() => {
    return this.monthlySavingsVsMonthlyPlan() * 12;
  });

  // RBAC: hide partner onboarding CTAs when user is already a RESTAURANT owner
  protected readonly canSeePartnerCta = computed(() => {
    return this.authService.currentUser()?.role !== 'RESTAURANT';
  });

  protected readonly partnerTargetRoute = computed(() => {
    return this.authService.isAuthenticated() ? '/register/restaurant' : '/register/client';
  });

  protected readonly partnerQueryParams = computed(() => {
    return this.authService.isAuthenticated() ? null : { role: 'RESTAURANT' };
  });

  onRevenueChange(value: number | string): void {
    const parsed = Number(value);
    this.monthlyRevenue.set(Number.isFinite(parsed) && parsed >= 0 ? parsed : 0);
  }

  onTraditionalRateChange(value: number | string): void {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) {
      this.traditionalRatePercent.set(0);
      return;
    }
    this.traditionalRatePercent.set(Math.min(50, Math.max(0, parsed)));
  }
}
