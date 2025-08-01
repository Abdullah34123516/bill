import { DefaultSession, DefaultUser } from "next-auth"
import { UserRole } from "@prisma/client"

declare module "next-auth" {
  interface Session {
    user: {
      id: string
      role: UserRole
      customerId?: string
      username?: string
    } & DefaultSession["user"]
  }

  interface User extends DefaultUser {
    role: UserRole
    customerId?: string
    username?: string
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role: UserRole
    customerId?: string
    username?: string
  }
}