import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const localesDir = path.join(__dirname, '../src/i18n/locales');

const esPath = path.join(localesDir, 'es.json');
const enPath = path.join(localesDir, 'en.json');

const es = JSON.parse(fs.readFileSync(esPath, 'utf-8'));
let en = {};

try {
    en = JSON.parse(fs.readFileSync(enPath, 'utf-8'));
} catch (e) {
    console.log('en.json not found or invalid, creating new.');
}

function syncKeys(source, target) {
    const result = { ...target };
    let changes = 0;

    for (const key in source) {
        if (typeof source[key] === 'object' && source[key] !== null) {
            // Recursively sync objects
            if (!result[key] || typeof result[key] !== 'object') {
                result[key] = {};
                changes++;
            }
            const { result: subResult, changes: subChanges } = syncKeys(source[key], result[key]);
            result[key] = subResult;
            changes += subChanges;
        } else {
            // Sync values
            if (!result[key]) {
                // Missing key: Fill with source value (prefixed with [MISSING]) or just source value?
                // Let's use source value but maybe log it.
                // For "automatic English generation", ideally we'd translate.
                // For now, we'll copy the Spanish value and prefix it slightly to denote it needs translation, 
                // OR just copy it (as user asked for "automatic generation" they might imply translation, 
                // but without an API key, copy is safest).
                // Let's copy it.
                result[key] = source[key];
                console.log(`Added missing key: ${key}`);
                changes++;
            }
        }
    }
    return { result, changes };
}

console.log('Syncing es.json to en.json...');
const { result: newEn, changes } = syncKeys(es, en);

if (changes > 0) {
    fs.writeFileSync(enPath, JSON.stringify(newEn, null, 2));
    console.log(`Updated en.json with ${changes} new keys.`);
} else {
    console.log('en.json is up to date.');
}
