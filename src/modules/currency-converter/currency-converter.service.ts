import { Injectable } from '@nestjs/common';

const RATES_PER_USD: Record<string, number> = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
};

@Injectable()
export class CurrencyConverterService {
  constructor() {}

  convert(from: string, to: string, amount: number) {
    if (from === to) return amount;

    const fromRate = RATES_PER_USD[from];
    const toRate = RATES_PER_USD[to];
    if (fromRate === undefined || toRate === undefined) {
      throw new Error(`Unsupported currency: ${from} -> ${to}`);
    }
    const usd = amount / fromRate;
    const result = usd * toRate;

    return this.round(result);
  }

  round(value: number) {
    return Math.round(value * 100) / 100;
  }
}
