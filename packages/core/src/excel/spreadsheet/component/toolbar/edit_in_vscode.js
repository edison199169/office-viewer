/*
 * x-spreadsheet
 * Copyright (c) 2017 myliang
 * https://github.com/myliang/x-spreadsheet
 *
 * Licensed under the MIT License.
 * Portions of this file were adapted for @ocean-office-viewer/core.
 */
import Item from './item';
import Icon from '../icon';

export default class EditInVSCode extends Item {
  constructor() {
    super('editInVscode');
  }

  element() {
    return super.element()
      .addClass('vscode')
      .child(new Icon('vscode'))
      .on('click', () => {
        this.trackTelemetry();
        this.change('edit-in-vscode');
      });
  }
}
