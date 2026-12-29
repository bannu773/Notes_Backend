import { RequestHandler } from 'express';
import { createRemoteJWKSet, errors, jwtVerify } from 'jose';

/**
 * Only the people listed in ALLOWED_EMAILS may use the API. The website sends the
 * Auth0 ID token it got at sign-in; it is checked against Auth0's public keys.
 * With any setting missing every request is refused, so a bad deploy cannot open the API.
 */
const domain = (process.env.AUTH0_DOMAIN || '').trim();
const clientId = (process.env.AUTH0_CLIENT_ID || '').trim();
const allowed = new Set(
    (process.env.ALLOWED_EMAILS || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean)
);
const ready = Boolean(domain && clientId && allowed.size);
if (!ready) console.error('AUTH0_DOMAIN, AUTH0_CLIENT_ID and ALLOWED_EMAILS must be set; refusing all API requests');

const keys = ready ? createRemoteJWKSet(new URL(`https://${domain}/.well-known/jwks.json`)) : null;

export const requireLogin: RequestHandler = async (req, res, next) => {
    if (!keys) return void res.status(503).json({ error: 'Sign-in is not set up on the server' });
    const [, token] = /^Bearer (\S+)$/i.exec(req.headers.authorization || '') || [];
    if (!token) return void res.status(401).json({ error: 'Please sign in' });
    try {
        const { payload } = await jwtVerify(token, keys, {
            algorithms: ['RS256'],
            issuer: `https://${domain}/`,
            audience: clientId,
            requiredClaims: ['exp'],
            clockTolerance: 30,
        });
        // Anyone can sign up with someone else's address; only a confirmed one counts.
        const email = String(payload.email || '').toLowerCase();
        if (payload.email_verified !== true || !allowed.has(email)) {
            return void res.status(403).json({ error: 'This account is not on the approved list' });
        }
    } catch (error) {
        // A token that fails its checks is refused; failing to reach Auth0 is a temporary problem.
        const refused = error instanceof errors.JOSEError && !(error instanceof errors.JWKSTimeout)
            && error.code !== 'ERR_JOSE_GENERIC';
        if (refused) return void res.status(401).json({ error: 'Please sign in again' });
        console.error('Could not check a sign-in:', error);
        return void res.status(503).json({ error: 'Could not check the sign-in, try again' });
    }
    next();
};
