/**
 * Migration Script: Convert R2 public URLs to worker endpoints
 *
 * This script uses the existing API endpoint to migrate URLs.
 * It's safer than direct SQL execution and leverages existing logic.
 *
 * Run with:
 * npx tsx scripts/migrate-urls-to-worker.ts              # Preview (dry run)
 * npx tsx scripts/migrate-urls-to-worker.ts --execute    # Execute migration
 *
 * Environment variables (optional):
 * - BASE_URL: Default is http://localhost:8788
 * - SESSION_COOKIE: Your netlabel_session cookie value
 */

interface MigrationPreview {
  willMigrate: {
    artists: number
    releases: number
    siteSettings: number
  }
  preview: {
    artists: Array<{ id: number; name: string; imageUrl: string }>
    releases: Array<{ id: number; title: string; coverUrl: string }>
    siteSettings: Array<any>
  }
}

interface MigrationResult {
  success: boolean
  message: string
  details: {
    artists: number
    releases: number
    siteSettings: number
    errors: Array<{ table: string; error: string }>
  }
}

function getBaseUrl(): string {
  return process.env.BASE_URL || 'http://localhost:8788'
}

function getSessionCookie(): string {
  const fromEnv = process.env.SESSION_COOKIE
  if (fromEnv) return fromEnv

  // Try to read from a local file (useful for development)
  try {
    const fs = require('fs')
    const path = require('path')
    const sessionFile = path.join(process.cwd(), '.session-cookie')
    if (fs.existsSync(sessionFile)) {
      return fs.readFileSync(sessionFile, 'utf-8').trim()
    }
  } catch {
    // Ignore
  }

  return ''
}

async function apiRequest(endpoint: string, method: string = 'GET'): Promise<Response> {
  const baseUrl = getBaseUrl()
  const sessionCookie = getSessionCookie()

  if (!sessionCookie) {
    throw new Error(
      '❌ No session cookie found.\n' +
        '   Set SESSION_COOKIE environment variable or create .session-cookie file.\n' +
        '   Example: export SESSION_COOKIE="netlabel_session=your_session_token"'
    )
  }

  const url = `${baseUrl}${endpoint}`
  const response = await fetch(url, {
    method,
    headers: {
      'Cookie': sessionCookie,
      'Content-Type': 'application/json',
    },
  })

  if (response.status === 401) {
    throw new Error(
      '❌ Unauthorized. Please check:\n' +
        '   1. Your session cookie is valid\n' +
        '   2. You are logged in as admin\n' +
        '   Tip: Log in at http://localhost:8788/login and copy the netlabel_session cookie'
    )
  }

  return response
}

async function preview(): Promise<void> {
  console.log('🔍 Previewing URL migration...\n')

  try {
    const response = await apiRequest('/api/admin/migrate-urls', 'GET')
    const data = (await response.json()) as MigrationPreview

    console.log('📊 Migration Summary:')
    console.log(`   Artists:   ${data.willMigrate.artists} record(s)`)
    console.log(`   Releases:  ${data.willMigrate.releases} record(s)`)
    console.log(`   Settings:  ${data.willMigrate.siteSettings} record(s)`)
    const total = data.willMigrate.artists + data.willMigrate.releases + data.willMigrate.siteSettings
    console.log(`   Total:     ${total} record(s)\n`)

    if (data.preview.artists.length > 0) {
      console.log('📋 Artists to migrate:')
      data.preview.artists.forEach((a) => {
        console.log(`   - [${a.id}] ${a.name}`)
        console.log(`     ${a.imageUrl}`)
      })
      console.log('')
    }

    if (data.preview.releases.length > 0) {
      console.log('📋 Releases to migrate:')
      data.preview.releases.forEach((r) => {
        console.log(`   - [${r.id}] ${r.title}`)
        console.log(`     ${r.coverUrl}`)
      })
      console.log('')
    }

    if (total === 0) {
      console.log('✅ No records need migration.\n')
    } else {
      console.log('💡 To execute migration:')
      console.log('   npx tsx scripts/migrate-urls-to-worker.ts --execute\n')
    }
  } catch (error: any) {
    console.error(`❌ Error: ${error.message}\n`)
    throw error
  }
}

async function execute(): Promise<void> {
  console.log('🔄 Executing URL migration to worker endpoints...\n')

  // First show preview
  try {
    const previewResponse = await apiRequest('/api/admin/migrate-urls', 'GET')
    const previewData = (await previewResponse.json()) as MigrationPreview
    const total =
      previewData.willMigrate.artists +
      previewData.willMigrate.releases +
      previewData.willMigrate.siteSettings

    if (total === 0) {
      console.log('✅ No records need migration.\n')
      return
    }

    console.log(`📊 About to migrate ${total} record(s). Continue...\n`)
  } catch (error: any) {
    console.error(`⚠️  Could not preview: ${error.message}\n`)
  }

  // Execute migration
  try {
    const response = await apiRequest('/api/admin/migrate-urls', 'POST')
    const data = (await response.json()) as MigrationResult

    if (data.success) {
      console.log(`✅ ${data.message}`)
      console.log('')
      console.log('📊 Details:')
      console.log(`   Artists:   ${data.details.artists} migrated`)
      console.log(`   Releases:  ${data.details.releases} migrated`)
      console.log(`   Settings:  ${data.details.siteSettings} migrated`)

      if (data.details.errors.length > 0) {
        console.log('')
        console.log('⚠️  Errors:')
        data.details.errors.forEach((e) => {
          console.log(`   - ${e.table}: ${e.error}`)
        })
      }

      console.log('')
      console.log('💡 Next steps:')
      console.log('   1. Verify images load correctly')
      console.log('   2. Rebuild project: npm run build')
      console.log('   3. Clear browser cache if needed')
      console.log('')
    } else {
      console.error(`❌ Migration failed: ${data.message}`)
      if (data.details.errors.length > 0) {
        console.error('')
        console.error('Errors:')
        data.details.errors.forEach((e) => {
          console.error(`   - ${e.table}: ${e.error}`)
        })
      }
    }
  } catch (error: any) {
    console.error(`❌ Error: ${error.message}\n`)
    throw error
  }
}

async function main() {
  const args = process.argv.slice(2)
  const isExecute = args.includes('--execute')

  console.log('🚀 URL Migration Script')
  console.log(`   Target: ${getBaseUrl()}\n`)

  if (isExecute) {
    await execute()
  } else {
    await preview()
  }
}

// Execute if run directly
main().catch(console.error)

export { preview, execute }
