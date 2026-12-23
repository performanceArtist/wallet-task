import { Injectable } from '@nestjs/common';
import { safeParse, z } from 'zod';
import '../env.js';

const configSchema = z.object({
  PORT: z.preprocess(Number, z.number()),
  DATABASE_NAME: z.string(),
  DATABASE_HOST: z.string(),
  DATABASE_USER: z.string(),
  DATABASE_PASSWORD: z.string(),
  DATABASE_PORT: z.preprocess(Number, z.number()),
  DATABASE_URL: z.string(),
});

export type ConfigSchema = z.output<typeof configSchema>;

@Injectable()
export class ConfigService {
  public env: ConfigSchema;

  constructor() {
    const env = safeParse(configSchema, process.env);

    if (env.success) {
      this.env = env.data;
    } else {
      throw new Error(`Error while parsing configuration: ${env.error}`);
    }
  }
}
