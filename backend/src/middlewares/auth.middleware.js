import { fromNodeHeaders } from 'better-auth/node';
import { auth } from '../config/auth.js';

// Verifies the Better Auth session cookie and attaches req.user & req.session
export const requireAuth = async (req, res, next) => {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session) {
      return res.status(401).json({ message: 'Unauthorized. Please log in.' });
    }

    req.user = session.user;
    req.session = session.session;
    next();
  } catch (error) {
    next(error);
  }
};
