const fs = require('fs');
let c = fs.readFileSync('supabase/migrations/003_rls.sql', 'utf8');

// Replace auth.jwt()->>'org_id' with auth.jwt()->'app_metadata'->>'org_id'
c = c.replace(/auth\.jwt\(\)->>'(org_id|role)'/g, 'auth.jwt()->\'app_metadata\'->>\'$1\'');

// Add DROP POLICY IF EXISTS before CREATE POLICY
c = c.replace(/CREATE POLICY (\w+) ON (\w+) FOR/g, 'DROP POLICY IF EXISTS $1 ON $2;\nCREATE POLICY $1 ON $2 FOR');

fs.writeFileSync('supabase/migrations/003_rls.sql', c);
console.log('Fixed 003_rls.sql');
