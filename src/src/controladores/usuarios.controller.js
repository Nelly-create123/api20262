import { conmysql } from '../bd.js';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';

const JWT_SECRET = process.env.JWT_SECRET || 'MiClaveSecretaSuperSegura2026';

// Cifra una clave con scrypt (viene con Node, no necesita instalar nada)
// Formato guardado: scrypt$<sal>$<hash>
export const cifrarClave = (clave) => {
    const sal = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(clave, sal, 64).toString('hex');
    return `scrypt$${sal}$${hash}`;
};

const claveCorrecta = (clave, guardada) => {
    if (!guardada) return false;
    if (guardada.startsWith('scrypt$')) {
        const [, sal, hash] = guardada.split('$');
        const calculado = crypto.scryptSync(clave, sal, 64);
        const esperado = Buffer.from(hash, 'hex');
        return esperado.length === calculado.length && crypto.timingSafeEqual(esperado, calculado);
    }
    return clave === guardada;
};

// POST /api/login  { usr_usuario, usr_clave }
export const loginUsuario = async (req, res) => {
    try {
        const usuario = (req.body.usr_usuario ?? req.body.usuario ?? '').toString().trim();
        const clave = (req.body.usr_clave ?? req.body.clave ?? req.body.password ?? '').toString();

        if (!usuario || !clave) {
            return res.status(400).json({ ok: false, message: 'Usuario y contraseña son requeridos' });
        }

        const [rows] = await conmysql.query(
            'SELECT * FROM usuarios WHERE usr_usuario = ? AND usr_activo = 1 LIMIT 1',
            [usuario]
        );

        if (rows.length <= 0 || !claveCorrecta(clave, rows[0].usr_clave)) {
            return res.status(401).json({ ok: false, message: 'Usuario o contraseña incorrectos' });
        }

        const { usr_clave, ...datosUsuario } = rows[0];

        const token = jwt.sign(
            { uid: datosUsuario.usr_id, usuario: datosUsuario.usr_usuario, rol: datosUsuario.rol_id },
            JWT_SECRET,
            { expiresIn: '8h' }
        );

        res.json({
            ok: true,
            message: 'Inicio de sesión exitoso',
            usuario: datosUsuario,
            token,
        });
    } catch (error) {
        console.error('ERROR loginUsuario:', error);
        return res.status(500).json({ ok: false, message: 'Algo salió mal', error: error.message });
    }
};
