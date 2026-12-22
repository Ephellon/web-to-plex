/*** /tests/options-s26-terminal.test.mjs
 * S26: options/index.js chose `terminal` at load from the DeveloperMode checkbox, before `restoreOptions` ran. The box is
 * `checked` in the HTML, so the page always logged. The page now starts quiet, and `restoreOptions` sets the logger from
 * the saved value through `SetTerminal`.
 */

import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

const SOURCE = fs.readFileSync('src/options/index.js', 'utf8').replace(/\r\n/g, '\n');

/**
 * Runs `SetTerminal` with stub globals.
 * @param {*} saved - The saved `DeveloperMode`
 * @returns {{ terminal: object, DEVELOPER_MODE: boolean }} The globals afterwards
 */
function run(saved) {
    const start = SOURCE.indexOf('\nfunction SetTerminal(')
        , end = SOURCE.indexOf('\n}\n', start)
        , QUIET_TERMINAL = { quiet: true }
        , console = { loud: true };

    return new Function('QUIET_TERMINAL', 'console', `let terminal = QUIET_TERMINAL, DEVELOPER_MODE;
        ${ SOURCE.slice(start + 1, end + 2) }
        SetTerminal(${ JSON.stringify(saved) });
        return { terminal, DEVELOPER_MODE };`)(QUIET_TERMINAL, console);
}

test('S26: the page starts with the quiet terminal, not the checkbox state', () => {
    assert.match(SOURCE, /\n\tterminal = QUIET_TERMINAL;/);
    assert.doesNotMatch(SOURCE, /terminal = \/\/ See #3\n\t+\(DEVELOPER_MODE = \$\(/);
});

test('S26: restoreOptions sets the terminal from the saved DeveloperMode', () => {
    const start = SOURCE.indexOf('\nfunction restoreOptions(')
        , body = SOURCE.slice(start, SOURCE.indexOf('\n}\n', start));

    assert.match(body, /SetTerminal\(items\.DeveloperMode\);/);
});

test('S26: only a saved true logs to the console', () => {
    assert.deepEqual(run(true), { terminal: { loud: true }, DEVELOPER_MODE: true });

    for(const saved of [false, null, void null, 'true'])
        assert.deepEqual(run(saved), { terminal: { quiet: true }, DEVELOPER_MODE: false }, String(saved));
});
