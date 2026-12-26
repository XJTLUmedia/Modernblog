// prisma/seed.ts
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

import { existsSync } from 'node:fs'
import { z } from 'zod'
import { validPassword, passwordRule } from '../src/lib/password'

if (existsSync('.env')) process.loadEnvFile('.env')
const prisma = new PrismaClient()

async function main() {
    const email = process.env.ADMIN_EMAIL?.trim()
    const password = process.env.ADMIN_PASSWORD

    if (!email || !z.email().safeParse(email).success) throw new Error('Configure a valid ADMIN_EMAIL.')
    if (!validPassword(password)) throw new Error('Configure ADMIN_PASSWORD. ' + passwordRule)

    const hashedPassword = await bcrypt.hash(password, 12)

    await prisma.user.upsert({
        where: { email: email.toLowerCase() },
        update: { password: hashedPassword, role: 'admin', resetToken: null, resetTokenExpires: null, sessions: {deleteMany: {}} },
        create: {
            email: email.toLowerCase(),
            name: 'Admin User',
            password: hashedPassword,
            role: 'admin',
        },
    })

    console.log("Administrator account ready.")
}

main()
    .then(async () => await prisma.$disconnect())
    .catch(async (e) => {
        console.error(e)
        await prisma.$disconnect()
        process.exit(1)
    })
