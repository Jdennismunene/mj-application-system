import "dotenv/config";
import { hash } from "bcryptjs";
import { prisma } from "../config/prisma.js";

const users = [
  {
    fullName: "Dennis Munene",
    phone: "+254115942960",
    pin: "8092",
  },
  {
    fullName: "Mary Njambi",
    phone: "+254790664086",
    pin: "1310",
  },
];

async function seedUsers() {
  try {
    for (const user of users) {
      if (!/^\d{4}$/.test(user.pin)) {
        throw new Error(`Invalid PIN format for ${user.phone}`);
      }

      const pinHash = await hash(user.pin, 12);

      await prisma.user.upsert({
        where: {
          phone: user.phone,
        },
        update: {
          fullName: user.fullName,
          pinHash,
          isActive: true,
        },
        create: {
          fullName: user.fullName,
          phone: user.phone,
          pinHash,
          isActive: true,
        },
      });

      console.log(`Account created/updated: ${user.fullName}`);
    }

    console.log("User seeding completed successfully.");
  } catch (error) {
    console.error("User seeding failed:", error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

seedUsers();
