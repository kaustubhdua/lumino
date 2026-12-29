// Copyright (c) Jupyter Development Team.
// Distributed under the terms of the Modified BSD License.
import { expect } from 'chai';

import {
  CellGroup,
  CellRenderer,
  DataGrid,
  DataModel,
  TextRenderer
} from '@lumino/datagrid';

import { MessageLoop } from '@lumino/messaging';

import { Widget } from '@lumino/widgets';

/**
 * Two rows and three columns with metadata for each column. The first row
 * and the column header have the first two columns merged.
 */
class ColumnMetadataModel extends DataModel {
  rowCount(region: DataModel.RowRegion): number {
    return region === 'body' ? 2 : 1;
  }
  columnCount(region: DataModel.ColumnRegion): number {
    return region === 'body' ? 3 : 0;
  }
  data(region: DataModel.CellRegion, row: number, column: number): string {
    return `${row},${column}`;
  }
  metadata(
    region: DataModel.CellRegion,
    row: number,
    column: number
  ): DataModel.Metadata {
    return { column };
  }
  groupCount(region: DataModel.CellRegion): number {
    return region === 'body' || region === 'column-header' ? 1 : 0;
  }
  group(region: DataModel.CellRegion, index: number): CellGroup {
    return { r1: 0, r2: 0, c1: 0, c2: 1 };
  }
}

/**
 * A renderer which records the cells that it paints.
 */
class RecordingRenderer extends TextRenderer {
  readonly configs: CellRenderer.CellConfig[] = [];

  paint(...args: Parameters<TextRenderer['paint']>): void {
    this.configs.push({ ...args[1] });
  }
}

describe('@lumino/datagrid', () => {
  describe('DataGrid with merged cells', () => {
    it('should paint a cell with the metadata of its first cell', () => {
      const renderer = new RecordingRenderer();
      const grid = new DataGrid();
      grid.cellRenderers.update({ body: renderer, 'column-header': renderer });
      grid.dataModel = new ColumnMetadataModel();
      grid.node.style.width = '300px';
      grid.node.style.height = '100px';
      Widget.attach(grid, document.body);
      MessageLoop.flush();
      grid.dispose();

      for (const region of ['body', 'column-header']) {
        const merged = renderer.configs.filter(
          config =>
            config.region === region && config.row === 0 && config.column === 0
        );
        expect(merged).to.not.be.empty;
        for (const config of merged) {
          expect(config.value).to.equal('0,0');
          expect(config.metadata).to.deep.equal({ column: 0 });
        }
      }
    });
  });

  describe('CellGroup', () => {
    describe('joinCellGroups()', () => {
      it('should end at row and column 0', () => {
        expect(
          CellGroup.joinCellGroups([{ r1: 0, r2: 0, c1: 0, c2: 0 }])
        ).to.deep.equal({ r1: 0, r2: 0, c1: 0, c2: 0 });
      });
    });
  });
});
