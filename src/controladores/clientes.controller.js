import jwt from 'jsonwebtoken';
import { conmysql } from '../bd.js';
import { siguienteId } from '../utilidades.js';

const JWT_SECRET = process.env.JWT_SECRET || 'MiClaveSecretaSuperSegura2026';

let cachedLoginColumns = null;

async function getLoginColumns() {
    if (cachedLoginColumns) return cachedLoginColumns;

    const [cols] = await conmysql.query('SHOW COLUMNS FROM clientes');
    const fields = cols.map((c) => c.Field);

    const emailCandidates = ['correo', 'email', 'cli_correo', 'cli_email', 'correo_electronico'];
    const phoneCandidates = ['telefono', 'teléfono', 'celular', 'cli_telefono', 'cli_celular', 'movil', 'móvil'];

    const emailCol =
        emailCandidates.find((name) => fields.includes(name)) ||
        fields.find((f) => f.toLowerCase().includes('correo') || f.toLowerCase().includes('email'));

    const phoneCol =
        phoneCandidates.find((name) => fields.includes(name)) ||
        fields.find(
            (f) =>
                f.toLowerCase().includes('tel') ||
                f.toLowerCase().includes('cel') ||
                f.toLowerCase().includes('movil')
        );

    cachedLoginColumns = { emailCol, phoneCol, fields };
    return cachedLoginColumns;
}

// 1. Obtener todos los clientes (GET)
export const getClientes = async (req, res) => {
    try {
        const [rows] = await conmysql.query('SELECT * FROM clientes');
        res.json(rows);
    } catch (error) {
        console.error('ERROR getClientes:', error);
        return res.status(500).json({ message: 'Algo salió mal', error: error.message });
    }
};

// 2. Obtener un cliente por ID (GET)
export const getClienteXid = async (req, res) => {
    try {
        const [rows] = await conmysql.query('SELECT * FROM clientes WHERE cli_id = ?', [req.params.id]);
        if (rows.length <= 0) return res.status(404).json({ message: 'Cliente no encontrado' });
        res.json(rows[0]);
    } catch (error) {
        console.error('ERROR getClienteXid:', error);
        return res.status(500).json({ message: 'Algo salió mal', error: error.message });
    }
};

// 3. Insertar un cliente (POST)
// campos de la tabla clientes
const datosCliente = (body) => [
    body.cli_identificacion ?? null,
    body.cli_nombre ?? body.nombre ?? null,
    body.cli_telefono ?? body.telefono ?? null,
    body.cli_correo ?? body.correo ?? null,
    body.cli_direccion ?? null,
    body.cli_pais ?? null,
    body.cli_ciudad ?? null,
];

export const postCliente = async (req, res) => {
    try {
        // el id no es AUTO_INCREMENT en la base, se calcula el siguiente
        const cli_id = await siguienteId(conmysql, 'clientes', 'cli_id');
        await conmysql.query(
            `INSERT INTO clientes (cli_id, cli_identificacion, cli_nombre, cli_telefono, cli_correo,
                                   cli_direccion, cli_pais, cli_ciudad, cli_activo)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
            [cli_id, ...datosCliente(req.body)]
        );
        res.status(201).json({ ok: true, cli_id, id: cli_id, message: 'Cliente registrado' });
    } catch (error) {
        console.error('ERROR postCliente:', error);
        return res.status(500).json({ message: 'Algo salió mal', error: error.message });
    }
};

// 4. Modificar un cliente completo (PUT)
export const putCliente = async (req, res) => {
    try {
        const { id } = req.params;
        const [result] = await conmysql.query(
            `UPDATE clientes SET cli_identificacion = ?, cli_nombre = ?, cli_telefono = ?, cli_correo = ?,
                                 cli_direccion = ?, cli_pais = ?, cli_ciudad = ?
             WHERE cli_id = ?`,
            [...datosCliente(req.body), id]
        );
        if (result.affectedRows === 0) return res.status(404).json({ message: 'Cliente no encontrado' });
        res.json({ message: 'Cliente actualizado correctamente' });
    } catch (error) {
        console.error('ERROR putCliente:', error);
        return res.status(500).json({ message: 'Algo salió mal', error: error.message });
    }
};

// 5. Modificar un cliente parcialmente (PATCH)
export const patchCliente = async (req, res) => {
    try {
        const { id } = req.params;
        const b = req.body;
        const [result] = await conmysql.query(
            'UPDATE clientes SET cli_nombre = IFNULL(?, cli_nombre), cli_identificacion = IFNULL(?, cli_identificacion), cli_correo = IFNULL(?, cli_correo), cli_telefono = IFNULL(?, cli_telefono) WHERE cli_id = ?',
            [b.cli_nombre ?? b.nombre ?? null, b.cli_identificacion ?? null, b.cli_correo ?? b.correo ?? null, b.cli_telefono ?? b.telefono ?? null, id]
        );
        if (result.affectedRows === 0) return res.status(404).json({ message: 'Cliente no encontrado' });
        res.json({ message: 'Cliente actualizado parcialmente' });
    } catch (error) {
        console.error('ERROR patchCliente:', error);
        return res.status(500).json({ message: 'Algo salió mal', error: error.message });
    }
};

// 6. Eliminar un cliente (DELETE)
export const deleteCliente = async (req, res) => {
    try {
        const [result] = await conmysql.query('DELETE FROM clientes WHERE cli_id = ?', [req.params.id]);
        if (result.affectedRows === 0) return res.status(404).json({ message: 'Cliente no encontrado' });
        res.sendStatus(204);
    } catch (error) {
        console.error('ERROR deleteCliente:', error);
        return res.status(500).json({ message: 'Algo salió mal', error: error.message });
    }
};

// 7. Login de cliente y generación de JWT (POST)
export const loginCliente = async (req, res) => {
    try {
        const correoInput = (req.body.correo ?? req.body.email ?? '').toString().trim();
        const telefonoInput = (req.body.telefono ?? req.body.celular ?? '').toString().trim();

        if (!correoInput || !telefonoInput) {
            return res.status(400).json({ message: 'Correo y teléfono son requeridos' });
        }

        const { emailCol, phoneCol, fields } = await getLoginColumns();

        if (!emailCol || !phoneCol) {
            return res.status(500).json({
                message: 'No se encontraron columnas de correo y teléfono en clientes',
                columnasDisponibles: fields,
            });
        }

        const sql = `SELECT * FROM clientes WHERE \`${emailCol}\` = ? AND \`${phoneCol}\` = ? LIMIT 1`;
        const [rows] = await conmysql.query(sql, [correoInput, telefonoInput]);

        if (rows.length <= 0) {
            return res.status(401).json({ message: 'Credenciales incorrectas' });
        }

        const cliente = rows[0];
        const uid = cliente.id ?? cliente.cli_id ?? cliente.ID ?? null;
        const correoValor = cliente[emailCol] ?? correoInput;

        const token = jwt.sign(
            { uid, correo: correoValor },
            JWT_SECRET,
            { expiresIn: '8h' }
        );

        res.json({
            ok: true,
            message: 'Inicio de sesión exitoso',
            cliente,
            token,
        });
    } catch (error) {
        console.error('ERROR loginCliente:', error);
        return res.status(500).json({ message: 'Algo salió mal', error: error.message });
    }
};