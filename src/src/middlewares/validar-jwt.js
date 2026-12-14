import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'MiClaveSecretaSuperSegura2026';

export const validarJWT = (req, res, next) => {
  const authHeader = req.header('Authorization');

  // se acepta "Bearer <token>" y también "JWT <token>"
  if (!authHeader || !(authHeader.startsWith('Bearer ') || authHeader.startsWith('JWT '))) {
    return res.status(401).json({
      ok: false,
      msg: 'No hay token en la petición o el formato es incorrecto'
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.uid = payload.uid;
    req.correo = payload.correo;
    next();
  } catch (error) {
    return res.status(401).json({
      ok: false,
      msg: 'Token no válido o expirado'
    });
  }
};