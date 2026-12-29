// Copyright (c) Jupyter Development Team.
// Distributed under the terms of the Modified BSD License.
import { expect } from 'chai';

import { DataGrid, DataModel, TextCellEditor } from '@lumino/datagrid';

import { MessageLoop } from '@lumino/messaging';

import { Widget } from '@lumino/widgets';

/**
 * A single cell of text with a format.
 */
class FormatModel extends DataModel {
  constructor(private _format: string) {
    super();
  }

  rowCount(region: DataModel.RowRegion): number {
    return 1;
  }

  columnCount(region: DataModel.ColumnRegion): number {
    return 1;
  }

  data(region: DataModel.CellRegion, row: number, column: number): string {
    return '';
  }

  metadata(): DataModel.Metadata {
    return { type: 'string', format: this._format };
  }
}

/**
 * A text editor which tells whether it accepts a value.
 */
class TestEditor extends TextCellEditor {
  accepts(value: string): boolean {
    return this.validator!.validate(this.cell, value).valid;
  }
}

describe('@lumino/datagrid', () => {
  describe('CellEditor', () => {
    describe('#createValidatorBasedOnType()', () => {
      let grid: DataGrid;
      let editor: TestEditor;

      function edit(format: string): void {
        grid = new DataGrid();
        grid.dataModel = new FormatModel(format);
        Widget.attach(grid, document.body);
        MessageLoop.flush();
        editor = new TestEditor();
        editor.edit({ grid, row: 0, column: 0 });
      }

      afterEach(() => {
        editor.cancel();
        grid.dispose();
      });

      it('should accept email addresses', () => {
        edit('email');
        for (const value of [
          'user@example.com',
          'first.last@mail.example.org',
          'user1@163.com',
          'user@web2.example.com'
        ]) {
          expect(editor.accepts(value), value).to.equal(true);
        }
      });

      it('should reject email addresses without a dot in the domain', () => {
        edit('email');
        for (const value of ['user', 'user@localhost', 'user@example,com']) {
          expect(editor.accepts(value), value).to.equal(false);
        }
      });

      it('should accept only a whole UUID', () => {
        edit('uuid');
        const uuid = '123e4567-E89B-12d3-a456-426614174000';
        expect(editor.accepts(uuid)).to.equal(true);
        expect(editor.accepts(`x${uuid}`)).to.equal(false);
        expect(editor.accepts(`${uuid}0`)).to.equal(false);
      });
    });
  });
});
