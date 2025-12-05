import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

@Injectable()
export class DatabaseService implements OnModuleInit {
  private readonly logger = new Logger(DatabaseService.name);

  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async onModuleInit() {
    try {
      if (this.dataSource.isInitialized) {
        const options = this.dataSource.options as any;
        this.logger.log('✅ Database connection established successfully');
        this.logger.log(`📊 Database: ${options.database || 'N/A'}`);
        this.logger.log(`🏠 Host: ${options.host || 'N/A'}:${options.port || 'N/A'}`);
        this.logger.log(`👤 User: ${options.username || 'N/A'}`);
      } else {
        this.logger.warn('⚠️ Database connection not initialized');
      }
    } catch (error) {
      this.logger.error('❌ Database connection failed', error);
      throw error;
    }
  }

  async checkConnection(): Promise<boolean> {
    try {
      await this.dataSource.query('SELECT 1');
      this.logger.log('🔍 Database health check: OK');
      return true;
    } catch (error) {
      this.logger.error('🔍 Database health check: FAILED', error);
      return false;
    }
  }
}