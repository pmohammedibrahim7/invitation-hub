import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
const source=fs.readFileSync('resources/js/invitations/templates/palace-shared-v2/scratch-logic.ts','utf8');
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const{markCoverage,countdownParts}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
const now=Date.parse('2026-11-19T00:00:00Z');
assert.deepEqual(countdownParts('2026-11-26T02:03:04Z',now).parts,[7,2,3,4]);
assert.deepEqual(countdownParts('2026-11-18T00:00:00Z',now),{expired:true,parts:[0,0,0,0]});
assert.deepEqual(countdownParts(undefined,now),{expired:false,parts:[0,0,0,0]});
for(const width of[300,620]){const grid=new Set();markCoverage(grid,{x:.5,y:.5},{x:.5,y:.5},width,230);assert.ok(grid.size>0&&grid.size/420<.1,'A click must not falsely reveal the card');const once=grid.size;for(let i=0;i<20;i++)markCoverage(grid,{x:.5,y:.5},{x:.5,y:.5},width,230);assert.equal(grid.size,once,'Repeated scratching in one spot must not inflate progress');markCoverage(grid,{x:0,y:.1},{x:1,y:.1},width,230);assert.ok(grid.size/420<.42,'One quick swipe must not reveal the whole card');for(let row=0;row<=10;row++)markCoverage(grid,{x:0,y:row/10},{x:1,y:row/10},width,230);assert.ok(grid.size/420>.9,'Sweeping the whole surface must reveal the card');}
console.log('Palace interactions verified: countdown dates, expiry, invalid dates, scratch coverage, quick swipes and phone/desktop sizes.');
