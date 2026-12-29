/*
 * Copyright (c) Jupyter Development Team.
 * Distributed under the terms of the Modified BSD License.
 */

'use strict';

const assert = require('assert');
const { Linter } = require('eslint');
const mocha = require('eslint-plugin-mocha');

const linter = new Linter();
linter.defineRule('mocha/no-skipped-tests', mocha.rules['no-skipped-tests']);
linter.defineRule(
  'mocha/no-exclusive-tests',
  mocha.rules['no-exclusive-tests']
);

const config = {
  parserOptions: { ecmaVersion: 2018 },
  env: { mocha: true },
  rules: {
    'mocha/no-skipped-tests': 'error',
    'mocha/no-exclusive-tests': 'error'
  }
};

function verify(source) {
  return linter.verify(source, config, 'sample.spec.js');
}

function assertRule(source, ruleId, message) {
  assert(
    verify(source).some(result => result.ruleId === ruleId),
    message
  );
}

assertRule(
  'describe("suite", () => { it.skip("pending test", () => {}); });',
  'mocha/no-skipped-tests',
  'it.skip should be rejected'
);
assertRule(
  'describe("suite", () => { xit("pending test", () => {}); });',
  'mocha/no-skipped-tests',
  'xit should be rejected'
);
assertRule(
  'describe.skip("suite", () => { it("pending test", () => {}); });',
  'mocha/no-skipped-tests',
  'describe.skip should be rejected'
);
assertRule(
  'describe("suite", () => { it.only("focused test", () => {}); });',
  'mocha/no-exclusive-tests',
  'it.only should be rejected'
);

const runtimeSkip = verify(
  'describe("suite", () => { it("conditional test", function () { this.skip(); }); });'
);
assert(
  !runtimeSkip.some(
    message =>
      message.ruleId === 'mocha/no-skipped-tests' ||
      message.ruleId === 'mocha/no-exclusive-tests'
  ),
  'runtime this.skip() should remain allowed'
);

console.log('Mocha lint rule regression checks passed.');
