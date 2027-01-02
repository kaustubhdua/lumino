// Copyright (c) Jupyter Development Team.
// Distributed under the terms of the Modified BSD License.
/*-----------------------------------------------------------------------------
| Copyright (c) 2014-2017, PhosphorJS Contributors
|
| Distributed under the terms of the BSD 3-Clause License.
|
| The full license is in the file LICENSE, distributed with this software.
|----------------------------------------------------------------------------*/
import { range } from '@lumino/algorithm';

import { testIterator } from './iter.spec';

describe('@lumino/algorithm', () => {
  describe('range()', () => {
    describe('single argument form', () => {
      testIterator(() => {
        return [range(3), [0, 1, 2]];
      });
    });

    describe('two argument form', () => {
      testIterator(() => {
        return [range(4, 7), [4, 5, 6]];
      });
    });

    describe('three argument form', () => {
      testIterator(() => {
        return [range(4, 11, 3), [4, 7, 10]];
      });
    });

    describe('negative step', () => {
      testIterator(() => {
        return [range(3, 0, -1), [3, 2, 1]];
      });
    });

    describe('exclusive stop with fractional steps', () => {
      testIterator(() => {
        return [range(0.1, 0.4, 0.1), [0.1, 0.2, 0.1 + 2 * 0.1]];
      }, 'values below the stop');

      testIterator(() => {
        return [range(-0.1, -0.4, -0.1), [-0.1, -0.2, -0.1 - 2 * 0.1]];
      }, 'values above a descending stop');

      testIterator(() => {
        return [range(0.03, 0.3, 0.09), [0.03, 0.12, 0.21]];
      }, 'no overshoot');

      testIterator(() => {
        return [range(0, 0.3000000000000001, 0.1), [0, 0.1, 0.2, 3 * 0.1]];
      }, 'a final value just inside the stop');
    });

    describe('zero effective length', () => {
      testIterator(() => {
        return [range(0, 10, -1), []];
      });
    });
  });
});
