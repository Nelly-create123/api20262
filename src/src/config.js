import { config } from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

config({ path: path.resolve(__dirname, '../.env') });

export const PORT = process.env.PORT || 3000;
export const BD_HOST = process.env.BD_HOST || 'localhost';
export const BD_USER = process.env.BD_USER || 'root';
export const BD_PASSWORD = process.env.BD_PASSWORD || '';
export const BD_DATABASE = process.env.BD_DATABASE || 'base20262';
export const BD_PORT = process.env.BD_PORT || 3306;
export const JWT_SECRET = process.env.JWT_SECRET || 'MiClaveSecretaSuperSegura2026';