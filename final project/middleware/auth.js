import { verifyToken } from '../lib/auth';

export function requireAuth(handler) {
  return async (req, res) => {
    try {
      const token = req.headers.authorization?.replace('Bearer ', '');
      
      if (!token) {
        return res.status(401).json({ message: 'No token provided' });
      }

      const user = await verifyToken(token);
      if (!user) {
        return res.status(401).json({ message: 'Invalid token' });
      }

      // Add user to request object
      req.user = user;
      return handler(req, res);
    } catch (error) {
      console.error('Auth middleware error:', error);
      return res.status(401).json({ message: 'Authentication failed' });
    }
  };
}