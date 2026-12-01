import { Router } from 'express';
import {
    getClientes,
    getClienteXid,
    postCliente,
    putCliente,
    patchCliente,
    deleteCliente,
    loginCliente
} from '../controladores/clientes.controller.js';
import { validarJWT } from '../middlewares/validar-jwt.js';

const router = Router();

// Ruta pública para obtener el JWT
router.post('/login', loginCliente);

// Rutas de consulta (públicas)
router.get('/clientes', getClientes);
router.get('/clientes/:id', getClienteXid);

// Rutas protegidas con JWT
router.post('/clientes', validarJWT, postCliente);
router.put('/clientes/:id', validarJWT, putCliente);
router.patch('/clientes/:id', validarJWT, patchCliente);
router.delete('/clientes/:id', validarJWT, deleteCliente);

export default router;