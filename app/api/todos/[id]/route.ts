import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthenticatedUser } from '@/lib/auth-middleware';

// PATCH update
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params; // ← await it
    const user = await getAuthenticatedUser(req);
    const body = await req.json();

    const todo = await prisma.todo.findFirst({
      where: { id, userId: user.id },
    });
    if (!todo) return NextResponse.json({ error: 'Todo not found' }, { status: 404 });

    const updated = await prisma.todo.update({
      where: { id },
      data: { ...body, updatedAt: new Date() },
    });
    return NextResponse.json(updated);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params; // ← await it
    const user = await getAuthenticatedUser(req);

    const todo = await prisma.todo.findFirst({
      where: { id, userId: user.id },
    });
    if (!todo) return NextResponse.json({ error: 'Todo not found' }, { status: 404 });

    await prisma.todo.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}