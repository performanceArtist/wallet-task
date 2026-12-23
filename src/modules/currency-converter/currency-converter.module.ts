import { Module } from '@nestjs/common';
import { CurrencyConverterService } from './currency-converter.service.js';

@Module({
  imports: [],
  providers: [CurrencyConverterService],
  exports: [CurrencyConverterService],
})
export class CurrencyConverterModule {}
