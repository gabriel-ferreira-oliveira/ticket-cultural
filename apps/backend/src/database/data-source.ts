import { DataSource } from 'typeorm';
import { postgresDataSourceOptions } from './postgres-data-source';

export const dataSourceOptions = postgresDataSourceOptions;

export default new DataSource(dataSourceOptions);
