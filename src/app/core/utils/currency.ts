const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatBrl(value: number | null | undefined): string {
  return brlFormatter.format(Number(value ?? 0));
}

export function formatTwoDecimalsInput(event: Event): string | null {
  const input = event.target as HTMLInputElement | null;
  if (!input || input.value.trim() === '') return null;
  const parsed = Number(input.value.replace(',', '.'));
  if (Number.isNaN(parsed)) return null;
  const formatted = parsed.toFixed(2);
  input.value = formatted;
  return formatted;
}
