import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Module, Logger } from '@nestjs/common';
import { DatabaseService } from './database.service';

@Module({
    imports: [TypeOrmModule.forRootAsync({
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (config: ConfigService) => {
            const logger = new Logger('DatabaseModule');
            const dbType = config.get('DB_TYPE', 'postgres');
            
            if (dbType === 'sqlite') {
                const dbConfig = {
                    type: 'sqlite' as const,
                    database: config.get('DB_DATABASE', 'cps.db'),
                    autoLoadEntities: true,
                    synchronize: true,
                    logging: false,
                };
                
                logger.log(`Attempting to connect to SQLite database: ${dbConfig.database}`);
                return dbConfig;
            } else {
                const dbConfig = {
                    type: 'postgres' as const,
                    host: config.getOrThrow('DB_HOST'),
                    port: parseInt(config.getOrThrow('DB_PORT'), 10),
                    username: config.getOrThrow('DB_USERNAME'),
                    password: config.getOrThrow('DB_PASSWORD'),
                    database: config.getOrThrow('DB_DATABASE'),
                    autoLoadEntities: true,
                    synchronize: true,
                    logging: false,
                };
                
                logger.log(`Attempting to connect to PostgreSQL: ${dbConfig.host}:${dbConfig.port}/${dbConfig.database}`);
                return dbConfig;
            }
        },
    }),],
    providers: [DatabaseService],
    exports: [TypeOrmModule, DatabaseService],
})
export class DatabaseModule { }