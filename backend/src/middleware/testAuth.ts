import { Request, Response, NextFunction } from 'express';

export function testAuth(req: Request, res: Response, next: NextFunction) {
  console.log('[TESTAUTH] Setting userId to demo user');
  (req as any).userId = '00000000-0000-0000-0000-000000000001';
  console.log('[TESTAUTH] userId is now:', (req as any).userId);
  next();
}
