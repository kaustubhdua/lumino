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
}

/**
 * One hundred rows and columns without merged cells.
 */
class PlainModel extends DataModel {
  rowCount(region: DataModel.RowRegion): number {
    return region === 'body' ? 100 : 1;
  }
  columnCount(region: DataModel.ColumnRegion): number {
    return region === 'body' ? 100 : 1;
  }
  data(region: DataModel.CellRegion, row: number, column: number): string {
    return `${row},${column}`;
  }
}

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
    attach(new PlainModel());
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
    expect(calls).to.be.at.most(2 * (bodyColumns + 1));
  });

  it('should clip the cells to the width of their column', () => {
    attach(new PlainModel());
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
