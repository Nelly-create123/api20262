import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Carpeta donde se guardan las fotos de los productos
export const CARPETA_UPLOADS = path.resolve(__dirname, '../uploads');
fs.mkdirSync(CARPETA_UPLOADS, { recursive: true });

// En la base de datos los id no son AUTO_INCREMENT,
// así que se calcula el siguiente número (MAX + 1).
export const siguienteId = async (conexion, tabla, columna) => {
    const [rows] = await conexion.query(
        `SELECT IFNULL(MAX(\`${columna}\`), 0) + 1 AS siguiente FROM \`${tabla}\``
    );
    return rows[0].siguiente;
};

// Si la imagen llega como foto (data:image/...;base64,...) se guarda como archivo
// en /uploads y se devuelve la ruta corta (/uploads/archivo.jpg) para la base de datos.
// Si llega una URL normal se deja igual.
export const guardarImagen = (imagen) => {
    if (!imagen || typeof imagen !== 'string') return null;

    const coincide = imagen.match(/^data:image\/(png|jpe?g|webp|gif);base64,(.+)$/);
    if (!coincide) return imagen;

    const extension = coincide[1] === 'jpeg' ? 'jpg' : coincide[1];
    const nombre = `prod_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${extension}`;
    fs.writeFileSync(path.join(CARPETA_UPLOADS, nombre), Buffer.from(coincide[2], 'base64'));
    return `/uploads/${nombre}`;
};
