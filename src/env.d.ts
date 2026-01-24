/// <reference path="../.astro/types.d.ts" />
/// <reference types="@cloudflare/workers-types" />

interface Env {
  netlabel_db: D1Database
  BUCKET: R2Bucket
  ENVIRONMENT: 'development' | 'production'
}

declare global {
  namespace Astro {
    interface Locals {
      db: D1Database
      bucket: R2Bucket
      user: { id: number; email: string; role: string } | null
    }
  }

  namespace App {
    interface Locals extends Astro.Locals {}
  }
}

export {}
