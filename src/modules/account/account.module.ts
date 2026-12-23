import { Module } from '@nestjs/common';
import { AccountService } from './account.service.js';
import { UserResolver } from './user.resolver.js';
import { CurrencyConverterModule } from '../currency-converter/currency-converter.module.js';

@Module({
  imports: [CurrencyConverterModule],
  providers: [AccountService, UserResolver],
})
export class AccountModule {}
