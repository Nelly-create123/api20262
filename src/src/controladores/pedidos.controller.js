import jwt from 'jsonwebtoken';
import { conmysql } from '../bd.js';
import { siguienteId } from '../utilidades.js';

const JWT_SECRET = process.env.JWT_SECRET || 'MiClaveSecretaSuperSegura2026';

// Saca el usuario que hizo el pedido desde el token (si inició sesión con usuario y contraseña)
const usuarioDelToken = (req) => {
    const authHeader = req.header('Authorization') || '';
    const token = authHeader.split(' ')[1];
    if (!token) return null;
    try {
        const payload = jwt.verify(token, JWT_SECRET);
        return payload.usuario ? payload.uid : null;
    } catch {
        return null;
    }
};

// GET /api/pedidos  -> lista de pedidos con el cliente y el total
export const getPedidos = async (req, res) => {
    try {
        const [rows] = await conmysql.query(`
            SELECT p.ped_id, p.ped_numero, p.ped_fecha, p.ped_estado, p.ped_observacion,
                   p.cli_id, c.cli_nombre, p.usr_id,
                   IFNULL(SUM(d.det_cantidad * d.det_precio), 0) AS ped_total
            FROM pedidos p
            LEFT JOIN clientes c ON c.cli_id = p.cli_id
            LEFT JOIN pedidos_detalle d ON d.ped_id = p.ped_id
            GROUP BY p.ped_id, p.ped_numero, p.ped_fecha, p.ped_estado, p.ped_observacion,
                     p.cli_id, c.cli_nombre, p.usr_id
            ORDER BY p.ped_id DESC`);
        res.json(rows);
    } catch (error) {
        console.error('ERROR getPedidos:', error);
        return res.status(500).json({ message: 'Algo salió mal', error: error.message });
    }
};

// GET /api/pedidos/:id  -> un pedido con su detalle
export const getPedidoXid = async (req, res) => {
    try {
        const [pedidos] = await conmysql.query('SELECT * FROM pedidos WHERE ped_id = ?', [req.params.id]);
        if (pedidos.length <= 0) return res.status(404).json({ message: 'Pedido no encontrado' });

        const [detalle] = await conmysql.query(`
            SELECT d.det_id, d.prod_id, pr.prod_nombre, d.det_cantidad, d.det_precio,
                   d.det_cantidad * d.det_precio AS det_subtotal
            FROM pedidos_detalle d
            LEFT JOIN productos pr ON pr.prod_id = d.prod_id
            WHERE d.ped_id = ?`, [req.params.id]);

        res.json({ ...pedidos[0], detalle });
    } catch (error) {
        console.error('ERROR getPedidoXid:', error);
        return res.status(500).json({ message: 'Algo salió mal', error: error.message });
    }
};

// POST /api/pedidos
// { cli_id, ped_observacion, detalle: [ { prod_id, cantidad, precio } ] }
export const postPedido = async (req, res) => {
    const { cli_id, ped_observacion = null } = req.body;
    const detalle = req.body.detalle || req.body.items || [];

    if (!cli_id) return res.status(400).json({ ok: false, message: 'Elija el cliente del pedido' });
    if (!Array.isArray(detalle) || detalle.length === 0) {
        return res.status(400).json({ ok: false, message: 'El pedido no tiene productos' });
    }

    const usr_id = req.body.usr_id || usuarioDelToken(req) || 1;
    const conexion = await conmysql.getConnection();

    try {
        await conexion.beginTransaction();

        // Revisar stock de cada producto
        for (const item of detalle) {
            const prodId = item.prod_id ?? item.id;
            const cantidad = Number(item.cantidad ?? item.det_cantidad ?? 0);
            const [prod] = await conexion.query(
                'SELECT prod_nombre, prod_stock FROM productos WHERE prod_id = ? FOR UPDATE', [prodId]
            );
            if (prod.length <= 0) throw new Error(`El producto ${prodId} no existe`);
            if (cantidad <= 0) throw new Error(`Cantidad no válida para ${prod[0].prod_nombre}`);
            if (prod[0].prod_stock < cantidad) {
                throw new Error(`No hay stock suficiente de ${prod[0].prod_nombre} (quedan ${prod[0].prod_stock})`);
            }
        }

        // Cabecera del pedido
        const ped_id = await siguienteId(conexion, 'pedidos', 'ped_id');
        const ped_numero = `PED-${new Date().getFullYear()}-${String(ped_id).padStart(4, '0')}`;
        await conexion.query(
            `INSERT INTO pedidos (ped_id, ped_numero, cli_id, usr_id, ped_estado, ped_observacion)
             VALUES (?, ?, ?, ?, 'PENDIENTE', ?)`,
            [ped_id, ped_numero, cli_id, usr_id, ped_observacion]
        );

        // Detalle y descuento de stock
        let total = 0;
        for (const item of detalle) {
            const prodId = item.prod_id ?? item.id;
            const cantidad = Number(item.cantidad ?? item.det_cantidad);
            const precio = Number(item.precio ?? item.det_precio);
            const det_id = await siguienteId(conexion, 'pedidos_detalle', 'det_id');
            await conexion.query(
                'INSERT INTO pedidos_detalle (det_id, ped_id, prod_id, det_cantidad, det_precio) VALUES (?, ?, ?, ?, ?)',
                [det_id, ped_id, prodId, cantidad, precio]
            );
            await conexion.query(
                'UPDATE productos SET prod_stock = prod_stock - ? WHERE prod_id = ?', [cantidad, prodId]
            );
            total += cantidad * precio;
        }

        await conexion.commit();
        res.status(201).json({
            ok: true,
            message: 'Pedido registrado',
            ped_id,
            ped_numero,
            total: Number(total.toFixed(2)),
        });
    } catch (error) {
        await conexion.rollback();
        console.error('ERROR postPedido:', error);
        return res.status(400).json({ ok: false, message: error.message });
    } finally {
        conexion.release();
    }
};
