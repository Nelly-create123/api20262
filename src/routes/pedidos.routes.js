import { Router } from 'express';
import { getPedidos, getPedidoXid, postPedido } from '../controladores/pedidos.controller.js';

const router = Router();

router.get('/pedidos', getPedidos);
router.get('/pedidos/:id', getPedidoXid);
router.post('/pedidos', postPedido);

export default router;
