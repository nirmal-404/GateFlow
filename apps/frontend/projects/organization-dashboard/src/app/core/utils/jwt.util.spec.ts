import { isJwtExpired, decodeJwtPayload } from './jwt.util';

describe('JwtUtil', () => {
  function createTestJwt(payload: object): string {
    const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const body = btoa(JSON.stringify(payload));
    const signature = 'fakesignature';
    return `${header}.${body}.${signature}`;
  }

  it('should decode valid jwt payload', () => {
    const jwt = createTestJwt({ sub: 'user-123', exp: 1999999999 });
    const decoded = decodeJwtPayload(jwt);
    expect(decoded).toBeTruthy();
    expect(decoded?.sub).toBe('user-123');
    expect(decoded?.exp).toBe(1999999999);
  });

  it('should return null for malformed tokens', () => {
    expect(decodeJwtPayload('')).toBeNull();
    expect(decodeJwtPayload('invalid.token')).toBeNull();
    expect(decodeJwtPayload('invalid.token.structure.extra')).toBeNull();
  });

  it('should correctly identify expired tokens', () => {
    const expiredJwt = createTestJwt({ sub: 'user-123', exp: Math.floor(Date.now() / 1000) - 60 });
    expect(isJwtExpired(expiredJwt)).toBeTrue();
  });

  it('should correctly identify non-expired tokens', () => {
    const validJwt = createTestJwt({ sub: 'user-123', exp: Math.floor(Date.now() / 1000) + 3600 });
    expect(isJwtExpired(validJwt)).toBeFalse();
  });

  it('should consider tokens without exp claim as expired', () => {
    const noExpJwt = createTestJwt({ sub: 'user-123' });
    expect(isJwtExpired(noExpJwt)).toBeTrue();
  });
});
