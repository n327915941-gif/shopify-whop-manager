import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../admin-v27.js',import.meta.url),'utf8');
const start=source.indexOf(' function managementTokenDateStatus(');
const end=source.indexOf(' const tokenDateKey=',start);
assert.ok(start>=0&&end>start,'Token reminder helper missing');
const status=runInNewContext(source.slice(start,end)+'\nmanagementTokenDateStatus');
for(const [date,today,expected] of [
 ['','2026-11-30','尚未记录'],
 ['2027-11-30','2026-11-30','剩余 365 天'],
 ['2026-12-31','2026-11-30','记录的到期日期'],
 ['2026-12-30','2026-11-30','即将到期'],
 ['2026-11-30','2026-11-30','为今天'],
 ['2026-11-29','2026-11-30','已过'],
 ['2026-02-30','2026-11-30','格式无效'],
 ['2028-02-29','2028-02-28','剩余 1 天'],
 ['2027-02-29','2027-02-28','格式无效'],
 ['not-a-date','2026-11-30','格式无效']
])test('expiry: '+(date||'unset')+' relative to '+today,()=>assert.ok(status(date,today).includes(expected)));
