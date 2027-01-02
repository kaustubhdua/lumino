// Copyright (c) Jupyter Development Team.
// Distributed under the terms of the Modified BSD License.
/*-----------------------------------------------------------------------------
| Copyright (c) 2014-2017, PhosphorJS Contributors
|
| Distributed under the terms of the BSD 3-Clause License.
|
| The full license is in the file LICENSE, distributed with this software.
|----------------------------------------------------------------------------*/
import { expect } from 'chai';

import { reduce } from '@lumino/algorithm';

describe('@lumino/algorithm', () => {
  describe('reduce()', () => {
    it('should reduce items in an iterable into an accumulated value', () => {
      let sum = reduce([1, 2, 3, 4, 5], (a, x) => a + x, 0);
      expect(sum).to.equal(15);
    });

    it('should throw if iterable is empty and no initial value is supplied', () => {
      let data: Array<number> = [];
      let reduced = () => reduce(data, (a, x) => a + x);
      expect(reduced).to.throw(TypeError);
    });

    it('should return the initial value if the iterable is empty', () => {
      let data: Array<number> = [];
      let result = reduce(data, (a, x) => a + x, 0);
      expect(result).to.equal(0);
    });

    it('should return an explicit undefined initial value for an empty iterable', () => {
      expect(reduce([], () => undefined, undefined)).to.be.undefined;
    });

    it('should reduce every item with an explicit undefined initial value', () => {
      for (const values of [[3], [3, 5]]) {
        const seen: number[] = [];
        const result = reduce<number, number | undefined>(
          values,
          (acc, value, index) => {
            seen.push(index);
            return (acc ?? 10) + value;
          },
          undefined
        );
        expect(result).to.equal(10 + (values.length === 1 ? 3 : 8));
        expect(seen).to.deep.equal(values.length === 1 ? [0] : [0, 1]);
      }
    });

    it('should return the first item if the iterable has just one item with no initial value', () => {
      let data = [9];
      let result = reduce(data, (a, x) => a + x);
      expect(result).to.equal(9);
    });

    it('should invoke the reducer if the iterable has just one item with an initial value', () => {
      let data = [9];
      let result = reduce(data, (a, x) => a + x, 1);
      expect(result).to.equal(10);
    });

    it('should invoke the reducer if the iterable has just two items with no initial value', () => {
      let data = [1, 2];
      let result = reduce(data, (a, x) => a + x);
      expect(result).to.equal(3);
    });
  });
});
