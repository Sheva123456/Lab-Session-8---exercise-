import { NextRequest } from 'next/server';
import { adminAuth } from './firebase-admin';
import { prisma } from './prisma';

export async function getAuthenticatedUser(req: NextRequest) {
  const token = req.headers.get('Authorization')?.replace('Bearer ', '');
  if (!token) throw new Error('No token provided');

  const decoded = await adminAuth.verifyIdToken(token);
  const user = await prisma.user.findUnique({
    where: { firebaseUid: decoded.uid },
  });

  if (!user) throw new Error('User not found');
  return user;
} 