import { prisma } from "./prisma.js";

export async function notifyAdmins(title: string, body: string) {
  const admins = await prisma.user.findMany({
    where: { status: "ACTIVE", roles: { some: { role: { name: "SUPER_ADMIN" } } } },
    select: { id: true },
  });
  if (!admins.length) return;
  await prisma.notification.createMany({
    data: admins.map((admin) => ({ userId: admin.id, title, body })),
  });
}
