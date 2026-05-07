import { NextRequest, NextResponse } from 'next/server';
import { adminAuth } from '@/lib/firebase-admin';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    const token = req.headers.get('Authorization')?.replace('Bearer ', '');
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const decoded = await adminAuth.verifyIdToken(token);
    
    await prisma.user.upsert({
      where: { firebaseUid: decoded.uid },
      update: { name: decoded.name, avatar: decoded.picture },
      create: {
        firebaseUid: decoded.uid,
        email: decoded.email!,
        name: decoded.name,
        avatar: decoded.picture,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Auth sync failed' }, { status: 500 });
  }
} 