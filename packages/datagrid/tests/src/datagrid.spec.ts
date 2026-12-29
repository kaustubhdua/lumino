// Copyright (c) Jupyter Development Team.
// Distributed under the terms of the Modified BSD License.
import { expect } from 'chai';

import {
  CellRenderer,
  DataGrid,
  DataModel,
  GraphicsContext
} from '@lumino/datagrid';

import { MessageLoop } from '@lumino/messaging';

import { Widget } from '@lumino/widgets';

class LargeDataModel extends DataModel {
  rowCount(region: DataModel.RowRegion): number {
    return region === 'body' ? 1_000_000_000_000 : 2;
  }

  columnCount(region: DataModel.ColumnRegion): number {
    return region === 'body' ? 1_000_000_000_000 : 3;
  }

  data(region: DataModel.CellRegion, row: number, column: number): any {
    if (region === 'row-header') {
      return `R: ${row}, ${column}`;
    }
    if (region === 'column-header') {
      return `C: ${row}, ${column}`;
    }
    if (region === 'corner-header') {
      return `N: ${row}, ${column}`;
    }
    return `(${row}, ${column})`;
  }
}

/**
 * Six rows and four columns, with body rows 0 and 3 each merged across all
 * columns, and column headers 1 and 2 merged.
 */
class MergedModel extends DataModel {
  rowCount(region: DataModel.RowRegion): number {
    return region === 'body' ? 6 : 1;
  }
  columnCount(region: DataModel.ColumnRegion): number {
    return region === 'body' ? 4 : 1;
  }
  data(region: DataModel.CellRegion, row: number, column: number): string {
    return `${row},${column}`;
  }
  groupCount(region: DataModel.CellRegion): number {
    return region === 'body' ? 2 : region === 'column-header' ? 1 : 0;
  }
  group(region: DataModel.CellRegion, index: number) {
    if (region === 'column-header') {
      return { r1: 0, r2: 0, c1: 1, c2: 2 };
    }
    const row = index === 0 ? 0 : 3;
    return { r1: row, r2: row, c1: 0, c2: 3 };
  }
  changeCell(
    row: number,
    column: number,
    region: DataModel.CellRegion = 'body'
  ): void {
    this.emitChanged({
      type: 'cells-changed',
      region,
      row,
      column,
      rowSpan: 1,
      columnSpan: 1
    });
  }
}

/**
 * A data grid which records the rectangles that it paints.
 */
class PaintRecordingGrid extends DataGrid {
  painted: Array<[number, number, number, number]> = [];

  protected paintContent(rx: number, ry: number, rw: number, rh: number): void {
    this.painted.push([rx, ry, rw, rh]);
    super.paintContent(rx, ry, rw, rh);
  }
}

/**
 * The rectangle of a cell range on the viewport, with the default sizes: a
 * 64 px row header, a 20 px column header and cells of 64 by 20 px.
 */
function cellRect(
  region: 'body' | 'column-header',
  r1: number,
  c1: number,
  r2: number,
  c2: number
): [number, number, number, number] {
  const top = region === 'body' ? 20 : 0;
  return [64 + 64 * c1, top + 20 * r1, 64 * (c2 - c1 + 1), 20 * (r2 - r1 + 1)];
}

describe('@lumino/datagrid', () => {
  let datagrid: DataGrid;
  let model: LargeDataModel;

  beforeEach(() => {
    datagrid = new DataGrid();
    model = new LargeDataModel();
    datagrid.dataModel = model;
    datagrid.viewport.node.style.height = '500px';
    datagrid.viewport.node.style.width = '500px';
    document.children[0].appendChild(datagrid.node);
  });

  describe('DataGrid', () => {
    describe('currentViewport()', () => {
      it('should return the viewport', () => {
        const viewport = datagrid.currentViewport;

        if (viewport === undefined) {
          throw new Error('viewport is undefined');
        }

        expect(viewport.firstRow).to.be.eq(0);
        expect(viewport.firstColumn).to.be.eq(0);
        expect(viewport.lastRow).to.be.eq(22);
        expect(viewport.lastColumn).to.be.eq(4);
      });
    });
  });

  describe('MergedModel', () => {
    describe('changeCell()', () => {
      let grid: PaintRecordingGrid;
      let merged: MergedModel;

      beforeEach(() => {
        merged = new MergedModel();
        grid = new PaintRecordingGrid();
        grid.dataModel = merged;
        grid.node.style.width = '400px';
        grid.node.style.height = '200px';
        Widget.attach(grid, document.body);
        MessageLoop.flush();
        grid.painted = [];
      });

      afterEach(() => {
        grid.dispose();
      });

      it('should repaint the whole merged cell of a changed cell', () => {
        merged.changeCell(3, 2);
        MessageLoop.flush();
        expect(grid.painted).to.deep.equal([cellRect('body', 3, 0, 3, 3)]);
      });

      it('should repaint the whole merged cell in row 0', () => {
        merged.changeCell(0, 1);
        MessageLoop.flush();
        expect(grid.painted).to.deep.equal([cellRect('body', 0, 0, 0, 3)]);
      });

      it('should repaint the whole merged cell of a changed header cell', () => {
        merged.changeCell(0, 2, 'column-header');
        MessageLoop.flush();
        expect(grid.painted).to.deep.equal([
          cellRect('column-header', 0, 1, 0, 2)
        ]);
      });

      it('should repaint only a changed cell outside merged cells', () => {
        merged.changeCell(1, 1);
        MessageLoop.flush();
        expect(grid.painted).to.deep.equal([cellRect('body', 1, 1, 1, 1)]);
      });
    });
  });
});

/**
 * A renderer which fills more than the width of its cell.
 */
class OverflowingRenderer extends CellRenderer {
  paint(gc: GraphicsContext, config: CellRenderer.CellConfig): void {
    if (config.column === 1) {
      gc.fillStyle = '#FF0000';
      gc.fillRect(config.x - 20, config.y, config.width + 40, config.height);
    }
  }
}

/**
 * A renderer which fills every cell with a solid color.
 */
class SolidRenderer extends CellRenderer {
  paint(gc: GraphicsContext, config: CellRenderer.CellConfig): void {
    gc.fillStyle = '#FF0000';
    gc.fillRect(config.x, config.y, config.width, config.height);
  }
}

/**
 * A renderer which paints nothing.
 */
class EmptyRenderer extends CellRenderer {
  paint(): void {
    /* no-op */
  }
}

describe('DataGrid cell painting', () => {
  let grid: DataGrid;

  function attach(dataModel: DataModel, options: DataGrid.IOptions = {}): void {
    grid = new DataGrid(options);
    grid.dataModel = dataModel;
    grid.node.style.width = '400px';
    grid.node.style.height = '200px';
    Widget.attach(grid, document.body);
    MessageLoop.flush();
  }

  function repaint(renderer: CellRenderer): void {
    grid.cellRenderers.update({ body: renderer });
    MessageLoop.flush();
  }

  /**
   * The color of a grid canvas pixel, given in viewport coordinates.
   */
  function pixel(x: number, y: number): number[] {
    const canvas = grid.viewport.node.querySelector('canvas')!;
    const ratio = canvas.width / canvas.clientWidth;
    const gc = canvas.getContext('2d')!;
    return Array.from(gc.getImageData(x * ratio, y * ratio, 1, 1).data);
  }

  afterEach(() => {
    grid.dispose();
  });

  it('should not copy each cell to the canvas on its own', () => {
    attach(new LargeDataModel());
    const prototype = CanvasRenderingContext2D.prototype;
    const drawImage = prototype.drawImage;
    let calls = 0;
    prototype.drawImage = function (this: any, ...args: any[]): void {
      calls++;
      (drawImage as any).apply(this, args);
    };
    try {
      repaint(new EmptyRenderer());
    } finally {
      prototype.drawImage = drawImage;
    }
    const { firstColumn, lastColumn } = grid.currentViewport!;
    const bodyColumns = lastColumn - firstColumn + 1;
    expect(calls).to.be.at.most(2 * (bodyColumns + 3));
  });

  it('should clip the cells to the width of their column', () => {
    attach(new LargeDataModel());
    repaint(new OverflowingRenderer());
    const { headerWidth, headerHeight } = grid;
    const y = headerHeight + 10;
    expect(pixel(headerWidth + 64 + 10, y)).to.deep.equal([255, 0, 0, 255]);
    expect(pixel(headerWidth + 64 - 10, y)).to.deep.equal([255, 255, 255, 255]);
    expect(pixel(headerWidth + 128 + 10, y)).to.deep.equal([
      255, 255, 255, 255
    ]);
  });

  it('should not show stale content behind a merged cell', () => {
    attach(new MergedModel(), {
      style: { ...DataGrid.defaultStyle, backgroundColor: '', voidColor: '' }
    });
    repaint(new SolidRenderer());
    expect(pixel(64 + 32, 20 + 10)).to.deep.equal([255, 0, 0, 255]);
    repaint(new EmptyRenderer());
    expect(pixel(64 + 32, 20 + 10)[3]).to.equal(0);
  });
});
