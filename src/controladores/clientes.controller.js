import jwt from 'jsonwebtoken';
import { conmysql } from '../bd.js';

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
        const [rows] = await conmysql.query('SELECT * FROM clientes WHERE id = ?', [req.params.id]);
        if (rows.length <= 0) return res.status(404).json({ message: 'Cliente no encontrado' });
        res.json(rows[0]);
    } catch (error) {
        console.error('ERROR getClienteXid:', error);
        return res.status(500).json({ message: 'Algo salió mal', error: error.message });
    }
};

// 3. Insertar un cliente (POST)
export const postCliente = async (req, res) => {
    try {
        const { nombre, apellido, correo, telefono } = req.body;
        const [rows] = await conmysql.query(
            'INSERT INTO clientes (nombre, apellido, correo, telefono) VALUES (?, ?, ?, ?)',
            [nombre, apellido, correo, telefono]
        );
        res.send({
            id: rows.insertId,
            nombre,
            apellido,
            correo,
            telefono,
        });
    } catch (error) {
        console.error('ERROR postCliente:', error);
        return res.status(500).json({ message: 'Algo salió mal', error: error.message });
    }
};

// 4. Modificar un cliente completo (PUT)
export const putCliente = async (req, res) => {
    try {
        const { id } = req.params;
        const { nombre, apellido, correo, telefono } = req.body;
        const [result] = await conmysql.query(
            'UPDATE clientes SET nombre = ?, apellido = ?, correo = ?, telefono = ? WHERE id = ?',
            [nombre, apellido, correo, telefono, id]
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
        const { nombre, apellido, correo, telefono } = req.body;
        const [result] = await conmysql.query(
            'UPDATE clientes SET nombre = IFNULL(?, nombre), apellido = IFNULL(?, apellido), correo = IFNULL(?, correo), telefono = IFNULL(?, telefono) WHERE id = ?',
            [nombre, apellido, correo, telefono, id]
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
        const [result] = await conmysql.query('DELETE FROM clientes WHERE id = ?', [req.params.id]);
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