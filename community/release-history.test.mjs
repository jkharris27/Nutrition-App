import assert from 'node:assert/strict';
import {parseReleases, releaseBody, marker} from './release-history.mjs';
const entries=parseReleases('Release 1.9.11: splash improvements\nTest splash labels\nRelease 1.9.10: update acknowledgment\nRelease 1.9.10: duplicate\nRelease 1.9.9: prevent redundant prompts');
assert.deepEqual(entries,[{version:'1.9.11',summary:'Splash improvements'},{version:'1.9.10',summary:'Update acknowledgment'},{version:'1.9.9',summary:'Prevent redundant prompts'}]);
const body=releaseBody(entries);
assert.ok(body.startsWith(marker+'\n'));
assert.deepEqual(JSON.parse(body.split('\n')[1].match(/^<!-- ff-release-data:(.+) -->$/)[1]),entries);
console.log('PASS: release notes generated from versioned commit messages.');
