import express from 'express';
import cors from 'cors';
import clientesRoutes from './routes/clientes.routes.js';
import productosRoutes from './routes/productos.routes.js';

const app = express();

// Permisos CORS
const allowedOrigins = ['http://localhost:8100', 'http://localhost:8101'];

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('No permitido por CORS'));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  credentials: true,
};

app.use(cors(corsOptions));
app.use(express.json());

// Rutas
app.use('/api', clientesRoutes);
app.use('/api', productosRoutes);

// Ruta 404 para endpoints no encontrados
app.use((req, res) => {
  res.status(404).json({
    ok: false,
    msg: 'Ruta no encontrada',
  });
});

export default app;