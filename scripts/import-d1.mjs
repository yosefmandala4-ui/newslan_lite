import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const isRemote = process.argv.includes('--remote')
const modeFlag = isRemote ? '--remote' : '--local'
const dbName = 'newslan-db'

function runSqlFile(filePath) {
    const args = ['wrangler', 'd1', 'execute', dbName, modeFlag, `--file=${filePath}`]
    if (isRemote) args.push('--yes')
    execFileSync('npx', args, { stdio: 'inherit', shell: true })
}

console.log(`Importing schema.sql (${modeFlag})...`)
runSqlFile('db/schema.sql')

const seedDir = path.resolve(process.cwd(), 'db/seed')
const files = fs.readdirSync(seedDir).filter((f) => f.endsWith('.sql')).sort()
console.log(`Importing ${files.length} seed chunks (${modeFlag})...`)

for (let i = 0; i < files.length; i++) {
    const f = files[i]
    console.log(`[${i + 1}/${files.length}] ${f}`)
    runSqlFile(`db/seed/${f}`)
}

console.log('Done! Verifying row counts...')
execFileSync(
    'npx',
    [
        'wrangler',
        'd1',
        'execute',
        dbName,
        modeFlag,
        '--command="SELECT (SELECT COUNT(*) FROM articles) AS articles, (SELECT COUNT(*) FROM categories) AS categories, (SELECT COUNT(*) FROM advertisements) AS ads, (SELECT COUNT(*) FROM banners) AS banners, (SELECT COUNT(*) FROM site_settings) AS settings;"',
    ],
    { stdio: 'inherit', shell: true }
)
